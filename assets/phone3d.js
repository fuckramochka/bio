'use strict';

window.initPhone3D = function (container) {
    const T = window.THREE;
    if (!T) return false;
    let renderer;
    try {
        renderer = new T.WebGLRenderer({alpha:true, antialias:true});
    } catch {
        return false;
    }

    const scene = new T.Scene();
    const camera = new T.PerspectiveCamera(31, 1, .1, 40);
    const pivot = new T.Group();
    const phone = new T.Group();
    pivot.add(phone);
    scene.add(pivot);
    renderer.setPixelRatio(Math.min(devicePixelRatio,2));
    renderer.outputEncoding = T.sRGBEncoding;
    const view = renderer.domElement;
    view.style.cssText = 'width:100%;height:100%;cursor:grab;touch-action:pan-y';
    view.tabIndex = 0;
    view.setAttribute('role','button');
    view.setAttribute('aria-label','Flip Galaxy A71. Use arrow keys to rotate.');
    container.append(view);

    // Dimensions in units of half the width of the A71.
    const height = 2 * 163.6 / 76;
    const depth = 2 * 7.7 / 76;
    const black = new T.MeshPhongMaterial({color:0x09090c, specular:0x494044, shininess:80});
    const steel = new T.MeshPhongMaterial({color:0x53494c, specular:0xffffff, shininess:38});
    const glass = new T.MeshPhongMaterial({color:0x15151b, specular:0xa6a2b1, shininess:110});
    const lens = new T.MeshPhongMaterial({color:0x090817, specular:0x958aca, shininess:40});
    function place(parent,geometry,material,x,y,z) {
        const mesh = new T.Mesh(geometry,material);
        mesh.position.set(x,y,z);
        parent.add(mesh);
        return mesh;
    }
    function rounded(width,height,radius) {
        const x=width/2, y=height/2, r=radius;
        const shape = new T.Shape();
        shape.moveTo(-x+r,-y);
        shape.lineTo(x-r,-y);
        shape.absarc(x-r,-y+r,r,-Math.PI/2,0);
        shape.lineTo(x,y-r);
        shape.absarc(x-r,y-r,r,0,Math.PI/2);
        shape.lineTo(-x+r,y);
        shape.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);
        shape.lineTo(-x,-y+r);
        shape.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);
        return shape;
    }
    function housing(w,h,d,r,bevel) {
        const geo = new T.ExtrudeGeometry(rounded(w-2*bevel,h-2*bevel,r-bevel),{
            depth:d-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:6,curveSegments:12
        });
        geo.center();
        return geo;
    }
    function panel(parent,w,h,r,z,map) {
        const geo = new T.ShapeGeometry(rounded(w,h,r),18);
        const {position,uv} = geo.attributes;
        for (let i=0; i<position.count; i++) {
            uv.setXY(i,position.getX(i)/w+.5,position.getY(i)/h+.5);
        }
        const material = new T.MeshPhongMaterial({map, specular:0x191719, shininess:65});
        return place(parent,geo,material,0,0,z);
    }

    place(phone,housing(2,height,depth,.18,.044),steel,0,0,0);
    place(phone,housing(1.97,height-.03,.034,.17,.01),black,0,0,depth/2-.006);
    for (const [y,length] of [[.95,.58],[.23,.29]]) {
        const button = place(phone,housing(.085,length,.046,.037,.014),steel,1,y,0);
        button.rotation.y = Math.PI/2;
    }
    const port = place(phone,housing(.25,.082,.02,.038,.007),black,0,-height/2,0);
    port.rotation.x = Math.PI/2;
    for (let i=0; i<7; i++) {
        place(phone,new T.CylinderGeometry(.015,.015,.01,16),black,.4+i*.055,-height/2,0);
    }
    place(phone,new T.CylinderGeometry(.052,.052,.01,32),black,-.62,-height/2,0);

    function texture() {
        const c=document.createElement('canvas');
        c.width=540;
        c.height=1180;
        const tex = new T.CanvasTexture(c);
        tex.encoding = T.sRGBEncoding;
        tex.anisotropy = Math.min(4,renderer.capabilities.getMaxAnisotropy());
        return tex;
    }

    const screen = texture();
    const display = panel(phone,1.894,height-.16,.135,depth/2+.013,screen);
    display.material.color.setHex(0x161616);
    display.material.emissive.setHex(0xeeeeee);
    display.material.emissiveMap=screen;
    display.material.specular.setHex(0x101010);
    const city = document.getElementById('city');
    function paintScreen() {
        const ctx=screen.image.getContext('2d');
        ctx.fillStyle='#090909';
        ctx.fillRect(0,0,540,1180);
        ctx.drawImage(city,434,0,580,1100,0,214,540,1024);
        const fade=ctx.createLinearGradient(0,210,0,490);
        fade.addColorStop(0,'#090909');
        fade.addColorStop(1,'#09090900');
        ctx.fillStyle=fade;
        ctx.fillRect(0,210,540,285);
        ctx.textAlign='center';
        ctx.fillStyle='#eee8da';
        ctx.font='116px Garamond, serif';
        ctx.fillText(document.getElementById('my-time').textContent,270,235);
        ctx.font='24px Manrope, sans-serif';
        const date = new Date().toLocaleDateString('en-GB',{timeZone:'Europe/Kyiv',weekday:'long',month:'long',day:'numeric'});
        ctx.fillText(date,270,286);
        ctx.fillRect(186,1140,168,6);
        ctx.fillStyle='#050506';
        ctx.beginPath();
        ctx.arc(270,30,15,0,Math.PI*2);
        ctx.fill();
        screen.needsUpdate=true;
    }
    paintScreen();
    document.fonts.ready.then(paintScreen);
    city.addEventListener('printed',paintScreen);
    new MutationObserver(paintScreen).observe(document.getElementById('my-time'),{childList:true});

    const back = new T.Group();
    back.rotation.y = Math.PI;
    phone.add(back);
    const caseArt=texture();
    const ctx=caseArt.image.getContext('2d');
    const enamel=ctx.createLinearGradient(0,0,540,1120);
    enamel.addColorStop(0,'#181519');
    enamel.addColorStop(.35,'#591922');
    enamel.addColorStop(1,'#100d10');
    ctx.fillStyle=enamel;
    ctx.fillRect(0,0,540,1180);
    panel(back,1.956,height-.044,.155,depth/2+.001,caseArt);
    const engraving=new Image();
    engraving.onload=()=>{
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(61,343,418,602,[209,209,8,8]);
        ctx.clip();
        ctx.globalCompositeOperation='screen';
        ctx.filter='grayscale(1) contrast(2.8) brightness(.42)';
        ctx.drawImage(engraving,31,44,493,710,61,343,418,602);
        ctx.restore();
        ctx.font='bold 24px Manrope, sans-serif';
        ctx.textAlign='center';
        ctx.fillStyle='#d7c6bb';
        ctx.fillText('S A M S U N G',270,1065);
        caseArt.needsUpdate=true;
    };
    engraving.src='assets/pallas.jpg';

    // The four lenses sit above the camera island, each with a trim ring and recessed pupil.
    const optics = new T.Group();
    optics.position.set(-.55,1.48,depth/2);
    back.add(optics);
    place(optics,housing(.65,1,.075,.105,.018),steel,0,0,.033);
    place(optics,housing(.625,.975,.035,.095,.012),black,0,0,.062);
    for (const [x,y] of [[-.145,.302],[-.145,0],[-.145,-.302],[.146,-.302]]) {
        place(optics,new T.TorusGeometry(.117,.012,12,48),steel,x,y,.091);
        place(optics,new T.CircleGeometry(.108,48),glass,x,y,.09);
        place(optics,new T.SphereGeometry(.073,32,20),lens,x,y,.088).scale.z=.3;
        place(optics,new T.CircleGeometry(.038,32),black,x,y,.111);
        place(optics,new T.TorusGeometry(.066,.004,8,32,1.8),steel,x,y,.105);
    }
    const flash = new T.MeshBasicMaterial({color:0xead5ac});
    place(optics,new T.CircleGeometry(.055,32),flash,.15,.3,.083);
    place(optics,new T.TorusGeometry(.06,.006,10,32),steel,.15,.3,.087);

    scene.add(new T.HemisphereLight(0xfff6f0,0xb5a9b5,1.1));
    function light(color,intensity,x,y,z) {
        const lamp = new T.DirectionalLight(color,intensity);
        lamp.position.set(x,y,z);
        scene.add(lamp);
    }
    light(0xffefe2,1.25,-4,4,5);
    light(0xff3333,2,4,-1,-2);
    light(0xc6dbff,1,-5,-1,1);
    light(0xffded7,1,1,3,-3);

    const buttons = document.querySelectorAll('[data-angle]');
    const target = {yaw:-.38,pitch:.1,zoom:1};
    let selected='front';
    let speed=0;
    let pointer=null;
    let moved=0;
    function focus(name) {
        selected=name;
        const close = name==='lens';
        const angle = name==='front' ? -.38 : Math.PI+.35;
        target.yaw = angle+Math.round((target.yaw-angle)/(2*Math.PI))*2*Math.PI;
        target.pitch = close ? -.24 : .1;
        target.zoom = close ? 3.25 : 1;
        speed = 0;
        buttons.forEach(button=>button.setAttribute('aria-pressed',button.dataset.angle===name));
    }
    buttons.forEach(button=>button.onclick=()=>focus(button.dataset.angle));
    document.querySelector('.angles').hidden=false;
    document.getElementById('rotate-tip').textContent='Drag to rotate · Tap to flip';
    function flip() {
        focus(Math.cos(target.yaw)>0?'back':'front');
    }
    view.onpointerdown=e=>{
        if (pointer || e.button!==0) return;
        view.setPointerCapture(e.pointerId);
        pointer=e;
        speed=moved=0;
        view.style.cursor='grabbing';
    };
    view.onpointermove=e=>{
        if (pointer?.pointerId!==e.pointerId) return;
        const dx=e.clientX-pointer.clientX;
        const dy=e.clientY-pointer.clientY;
        moved+=Math.abs(dx)+Math.abs(dy);
        pointer=e;
        speed=Math.max(-.1,Math.min(.1,dx*.009));
        target.yaw+=dx*.014;
        target.pitch=Math.max(-1.32,Math.min(1.32,target.pitch+dy*.009));
    };
    view.onlostpointercapture=e=>{
        if (pointer?.pointerId!==e.pointerId) return;
        pointer=null;
        view.style.cursor='grab';
    };
    view.onpointerup=e=>{
        if (pointer?.pointerId===e.pointerId && moved<6) flip();
    };
    view.onkeydown=e=>{
        if (e.key==='Enter'||e.key===' ') flip();
        else if (e.key==='ArrowLeft') target.yaw-=.4;
        else if (e.key==='ArrowRight') target.yaw+=.4;
        else return;
        e.preventDefault();
    };

    function resize() {
        const {clientWidth:w,clientHeight:h}=container;
        if (!w || !h) return;
        renderer.setSize(w,h,false);
        camera.aspect=w/h;
        camera.position.z=Math.max(9.5,6/camera.aspect);
        camera.updateProjectionMatrix();
    }
    new ResizeObserver(resize).observe(container);
    resize();
    const motion = document.getElementById('motion');
    let frame;
    pivot.rotation.order='YXZ';
    pivot.rotation.y=target.yaw;
    function draw(t) {
        const animate=motion.checked;
        const ease = animate ? .15 : 1;
        if (!pointer && animate) {
            target.yaw+=speed;
            speed*=.91;
        }
        const phase=animate && !pointer && selected!=='lens' ? t*.00075 : 0;
        pivot.rotation.y+=(target.yaw+Math.sin(phase)*.075-pivot.rotation.y)*ease;
        pivot.rotation.x+=(target.pitch-pivot.rotation.x)*ease;
        pivot.rotation.z+=((selected === 'lens' ? .08 : -.105)-pivot.rotation.z)*ease;
        pivot.position.y=Math.sin(phase*1.6)*.045;
        const zoom=pivot.scale.x+(target.zoom-pivot.scale.x)*ease;
        pivot.scale.setScalar(zoom);
        // Change the orbit center with the zoom so the lens stays in frame during rotation.
        const crop=(zoom-1)/2.25;
        phone.position.set(-.55*crop,-1.48*crop,.15*crop);
        renderer.render(scene,camera);
        frame=requestAnimationFrame(draw);
    }
    new IntersectionObserver(([entry])=>{
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) frame=requestAnimationFrame(draw);
    }).observe(container);
    return true;
};
