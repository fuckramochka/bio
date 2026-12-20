/* Реальна 3D-модель Samsung Galaxy A71 на WebGL (Three.js) */
(function () {
    'use strict';

    window.initPhone3D = function (container) {
        if (!window.THREE || !container) return false;

        let renderer;
        try {
            renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
        } catch (err) {
            return false;
        }
        if (!renderer.getContext || !renderer.getContext()) return false;

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(0x000000, 0);
        if (THREE.sRGBEncoding) renderer.outputEncoding = THREE.sRGBEncoding;
        container.appendChild(renderer.domElement);

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
        camera.position.set(0, 0, 8.2);

        // Реальні пропорції A71: 163.6 × 76.0 × 7.7 мм
        const W = 2;
        const H = W * (163.6 / 76);
        const D = W * (7.7 / 76);

        const phone = new THREE.Group();
        scene.add(phone);

        /* --- Корпус зі скругленими краями --- */
        const r = 0.16;
        const shape = new THREE.Shape();
        shape.moveTo(-W / 2 + r, -H / 2);
        shape.lineTo(W / 2 - r, -H / 2);
        shape.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + r);
        shape.lineTo(W / 2, H / 2 - r);
        shape.quadraticCurveTo(W / 2, H / 2, W / 2 - r, H / 2);
        shape.lineTo(-W / 2 + r, H / 2);
        shape.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - r);
        shape.lineTo(-W / 2, -H / 2 + r);
        shape.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + r, -H / 2);

        const bodyGeo = new THREE.ExtrudeGeometry(shape, {
            depth: D, bevelEnabled: true, bevelSegments: 5, steps: 1,
            bevelSize: 0.018, bevelThickness: 0.018, curveSegments: 18
        });
        bodyGeo.center();
        const body = new THREE.Mesh(bodyGeo, new THREE.MeshPhysicalMaterial({
            color: 0x222634, metalness: 0.62, roughness: 0.32,
            clearcoat: 0.55, clearcoatRoughness: 0.22
        }));
        phone.add(body);

        /* --- Офіційні текстури екрана і задньої панелі --- */
        const loader = new THREE.TextureLoader();
        function loadTexture(path) {
            const tex = loader.load(path);
            if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
            tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
            return tex;
        }
        const tex = window.PHONE_TEXTURES || {};
        const frontTex = loadTexture(tex.front || 'phones/samsung_a71_front.png');
        const backTex = loadTexture(tex.back || 'phones/samsung_a71_back.png');

        const panelGeo = new THREE.PlaneGeometry(W * 0.994, H * 0.997);
        const front = new THREE.Mesh(panelGeo, new THREE.MeshPhysicalMaterial({
            map: frontTex, transparent: true, roughness: 0.1, metalness: 0.04,
            clearcoat: 0.9, clearcoatRoughness: 0.08
        }));
        front.position.z = D / 2 + 0.02;
        phone.add(front);

        const back = new THREE.Mesh(panelGeo, new THREE.MeshPhysicalMaterial({
            map: backTex, transparent: true, roughness: 0.24, metalness: 0.15,
            clearcoat: 0.65, clearcoatRoughness: 0.24
        }));
        back.position.z = -(D / 2 + 0.02);
        back.rotation.y = Math.PI;
        phone.add(back);

        /* --- Виступаючий майданчик камери (над текстурою) --- */
        const bw = 0.53, bh = 0.85, br = 0.09;
        const bumpShape = new THREE.Shape();
        bumpShape.moveTo(-bw / 2 + br, -bh / 2);
        bumpShape.lineTo(bw / 2 - br, -bh / 2);
        bumpShape.quadraticCurveTo(bw / 2, -bh / 2, bw / 2, -bh / 2 + br);
        bumpShape.lineTo(bw / 2, bh / 2 - br);
        bumpShape.quadraticCurveTo(bw / 2, bh / 2, bw / 2 - br, bh / 2);
        bumpShape.lineTo(-bw / 2 + br, bh / 2);
        bumpShape.quadraticCurveTo(-bw / 2, bh / 2, -bw / 2, bh / 2 - br);
        bumpShape.lineTo(-bw / 2, -bh / 2 + br);
        bumpShape.quadraticCurveTo(-bw / 2, -bh / 2, -bw / 2 + br, -bh / 2);
        const bumpGeo = new THREE.ExtrudeGeometry(bumpShape, {
            depth: 0.03, bevelEnabled: true, bevelSegments: 3, steps: 1,
            bevelSize: 0.01, bevelThickness: 0.008, curveSegments: 12
        });
        bumpGeo.center();
        const bump = new THREE.Mesh(bumpGeo, new THREE.MeshPhysicalMaterial({
            color: 0x14161e, transparent: true, opacity: 0.3,
            metalness: 0.35, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12
        }));
        bump.position.set(0.51, 1.525, -(D / 2 + 0.052));
        phone.add(bump);

        /* --- Скляний відблиск на екрані --- */
        function sheenTexture() {
            const c = document.createElement('canvas');
            c.width = 512; c.height = 1024;
            const ctx = c.getContext('2d');
            const g = ctx.createLinearGradient(0, 0, 512, 1024);
            g.addColorStop(0, 'rgba(255,255,255,0.32)');
            g.addColorStop(0.2, 'rgba(255,255,255,0.06)');
            g.addColorStop(0.42, 'rgba(255,255,255,0)');
            g.addColorStop(0.76, 'rgba(255,255,255,0.04)');
            g.addColorStop(1, 'rgba(255,255,255,0.2)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 512, 1024);
            return new THREE.CanvasTexture(c);
        }
        const sheen = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.985, H * 0.99), new THREE.MeshBasicMaterial({
            map: sheenTexture(), transparent: true, opacity: 0.24,
            blending: THREE.AdditiveBlending, depthWrite: false
        }));
        sheen.position.z = D / 2 + 0.023;
        phone.add(sheen);

        /* --- Бокові кнопки, порти й роз'єми --- */
        const metal = new THREE.MeshStandardMaterial({ color: 0x525866, metalness: 0.85, roughness: 0.28 });
        const dark = new THREE.MeshStandardMaterial({ color: 0x050408, metalness: 0.25, roughness: 0.65 });

        [[0.95, 0.26], [0.34, 0.44]].forEach(function (cfg) {
            const btn = new THREE.Mesh(new THREE.BoxGeometry(0.045, cfg[1], 0.08), metal);
            btn.position.set(W / 2 + 0.012, cfg[0], 0);
            phone.add(btn);
        });

        const usb = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.03, 0.07), dark);
        usb.position.set(0, -H / 2 - 0.004, 0);
        phone.add(usb);

        const speaker = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.018, 0.05), dark);
        speaker.position.set(-0.33, -H / 2 - 0.003, 0);
        phone.add(speaker);

        const jack = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.06, 18), dark);
        jack.rotation.x = Math.PI / 2;
        jack.position.set(-0.34, H / 2 + 0.003, 0);
        phone.add(jack);

        /* --- М'яка тінь позаду пристрою --- */
        function shadowTexture() {
            const c = document.createElement('canvas');
            c.width = 256; c.height = 256;
            const ctx = c.getContext('2d');
            const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 126);
            g.addColorStop(0, 'rgba(0,0,0,0.75)');
            g.addColorStop(0.55, 'rgba(0,0,0,0.28)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, 256, 256);
            return new THREE.CanvasTexture(c);
        }
        const shadow = new THREE.Sprite(new THREE.SpriteMaterial({
            map: shadowTexture(), transparent: true, opacity: 0.55, depthWrite: false
        }));
        shadow.scale.set(2.7, 2.2, 1);
        shadow.position.set(0, -0.25, -0.7);
        scene.add(shadow);

        /* --- Світло --- */
        scene.add(new THREE.HemisphereLight(0xfff3f8, 0x130d17, 1.3));
        const key = new THREE.DirectionalLight(0xffffff, 2.1);
        key.position.set(-3, 4, 6);
        scene.add(key);
        const rim = new THREE.DirectionalLight(0xe0567e, 1.5);
        rim.position.set(4, -1, -4);
        scene.add(rim);
        const fill = new THREE.PointLight(0x9d74ce, 1.1, 20);
        fill.position.set(2, -3, 4);
        scene.add(fill);

        /* --- Керування --- */
        // Починаємо з задньої панелі — так одразу видно фірмову L-подібну камеру A71
        let targetY = Math.PI + 0.42, targetX = -0.06;
        let curY = targetY, curX = targetX;
        let dragging = false, moved = 0, lastX = 0, lastY = 0;
        let visible = true, autoRotate = true;
        const el = renderer.domElement;
        el.style.width = '100%';
        el.style.height = '100%';
        el.style.display = 'block';
        el.style.cursor = 'grab';
        el.style.touchAction = 'none';

        function flip() {
            targetY += Math.PI;
        }

        el.addEventListener('pointerdown', function (e) {
            dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
            el.setPointerCapture(e.pointerId);
            el.style.cursor = 'grabbing';
        });
        el.addEventListener('pointermove', function (e) {
            if (!dragging) return;
            const dx = e.clientX - lastX, dy = e.clientY - lastY;
            moved += Math.abs(dx) + Math.abs(dy);
            targetY += dx * 0.012;
            targetX = Math.max(-0.55, Math.min(0.55, targetX - dy * 0.006));
            lastX = e.clientX; lastY = e.clientY;
        });
        function endDrag() {
            if (!dragging) return;
            dragging = false;
            el.style.cursor = 'grab';
            if (moved < 8) flip();
            autoRotate = false;
            setTimeout(function () { autoRotate = true; }, 12000);
        }
        el.addEventListener('pointerup', endDrag);
        el.addEventListener('pointercancel', endDrag);

        setInterval(function () {
            if (visible && autoRotate && !dragging && !document.documentElement.classList.contains('still') && document.visibilityState === 'visible') flip();
        }, 8000);

        function resize() {
            const w = container.clientWidth || 240;
            const h = container.clientHeight || 510;
            renderer.setSize(w, h, false);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
        }
        if (window.ResizeObserver) new ResizeObserver(resize).observe(container);
        window.addEventListener('resize', resize, { passive: true });
        resize();

        if (window.IntersectionObserver) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
            }, { threshold: 0.05 }).observe(container);
        }

        function animate(t) {
            requestAnimationFrame(animate);
            if (!visible || document.hidden) return;
            curY += (targetY - curY) * 0.075;
            curX += (targetX - curX) * 0.075;
            if (document.documentElement.classList.contains('still')) t = 0;
            phone.rotation.y = curY + (dragging ? 0 : Math.sin(t * 0.0004) * 0.07);
            phone.rotation.x = curX + (dragging ? 0 : Math.sin(t * 0.0006) * 0.018);
            phone.position.y = Math.sin(t * 0.0012) * 0.055;
            shadow.material.opacity = 0.5 + Math.sin(t * 0.0012) * 0.05;
            renderer.render(scene, camera);
        }
        requestAnimationFrame(animate);

        return true;
    };
})();
