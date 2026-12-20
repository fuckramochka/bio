'use strict';

(() => {
    const panel = $('#signal');
    const display = $('#transmission');
    const response = $('#response');
    const receiver = $('#receiver');
    const submit = receiver.querySelector('button');
    const input = $('#answer');
    const stations = [firstStation];
    const answers = [];
    let viewed = 0;

    function element(tag, text, parent) {
        const item = document.createElement(tag);
        item.textContent = text;
        parent.append(item);
        return item;
    }

    // Each packet contains the next station only. Its nonce also serves as a unique KDF salt.
    async function receive(answer) {
        const packet = Uint8Array.from(atob(broadcasts[answers.length]), char => char.charCodeAt(0));
        const iv = packet.slice(0,12);
        const subtle = crypto.subtle;
        const source = await subtle.importKey('raw', new TextEncoder().encode(answer), 'PBKDF2', false, ['deriveKey']);
        const key = await subtle.deriveKey(
            {name:'PBKDF2', hash:'SHA-256', iterations:120000, salt:iv},
            source, {name:'AES-GCM', length:256}, false, ['decrypt']
        );
        const data = await subtle.decrypt({name:'AES-GCM',iv}, key, packet.slice(12));
        stations.push(JSON.parse(new TextDecoder().decode(data)));
        answers.push(answer);
    }

    function aurora(activate) {
        if (!$('#scene option[value="aurora"]')) scene.add(new Option('Сяйво','aurora'));
        if (activate || storage.read('scene') === 'aurora') {
            scene.value = 'aurora';
            scene.onchange();
        }
    }

    function grille(stage) {
        const grid = element('div','',display);
        grid.className = 'grille';
        let mask = stage.mask;
        const tiles = [...stage.grid].map(char => element('span',char,grid));
        const button = element('button','',display);
        let degrees = 0;
        function paint() {
            tiles.forEach((tile,i) => tile.classList.toggle('lit',mask.includes(i)));
            button.textContent = degrees + '° · Повернути ↻';
        }
        button.onclick = () => {
            mask = mask.map(i => i%8*8+7-Math.floor(i/8));
            degrees = (degrees+90)%360;
            paint();
        };
        paint();
    }

    function islands(stage) {
        const grid = element('div','',display);
        grid.className = 'islands';
        const cells = (storage.read('islands') || '0'.repeat(121)).split('');
        element('span','',grid);
        stage.cols.forEach(col => element('span',col.join('\n') || '0',grid));
        stage.rows.forEach((row,y) => {
            element('span',row.join(' ') || '0',grid);
            for (let x=0; x<11; x++) {
                const i = y*11+x;
                const tile = element('button',stage.grid[i],grid);
                function paint() {
                    tile.dataset.mark = cells[i];
                    const state = ['порожньо','фарба','хрестик'][cells[i]];
                    tile.setAttribute('aria-label', (y+1)+', '+(x+1)+' · '+stage.grid[i]+' · '+state);
                }
                tile.onclick = () => {
                    cells[i] = String((Number(cells[i])+1)%3);
                    storage.write('islands',cells.join(''));
                    paint();
                };
                paint();
            }
        });
        element('small','Дотик змінює позначку · фарба → хрестик → порожньо',display);
    }

    // Project each 50 ms block of the stereo PCM recording onto the 18 carrier frequencies.
    function spectrum(buffer, canvas, mode) {
        const pcm = new Int16Array(buffer,44);
        const ctx = canvas.getContext('2d');
        const size = 800;
        canvas.width = pcm.length/(size*2);
        canvas.height = 18;
        for (let row=0; row<canvas.height; row++) {
            const hz = 600+row*160;
            const sine = Float64Array.from({length:size}, (_,i) => Math.sin(2*Math.PI*hz*i/16000));
            for (let x=0; x<canvas.width; x++) {
                let sum = 0;
                for (let i=0; i<size; i++) {
                    const pos = 2*(x*size+i);
                    const sample = mode === 'L' ? pcm[pos] : mode === 'R' ? pcm[pos+1] : pcm[pos]-pcm[pos+1];
                    sum += sample*sine[i];
                }
                ctx.fillStyle = 'hsl(332 95% '+Math.min(87,5+Math.abs(sum)/1290)+'%)';
                ctx.fillRect(x,canvas.height-1-row,1,1);
            }
        }
    }

    function wave(stage) {
        element('pre',stage.grid,display);
        const audio = element('audio','',display);
        audio.src = 'assets/audio/side.wav';
        audio.controls = true;
        audio.volume = .3;
        const link = element('a','↓ side.wav · 16 kHz',display);
        link.href = audio.src;
        link.download = 'side.wav';
        link.className = 'text';
        const lab = element('details','',display);
        element('summary','Аналізатор частот',lab);
        const canvas = element('canvas','',lab);
        const status = element('small','',lab);
        const switcher = element('div','',lab);
        let buffer;
        for (const mode of ['L','R','L − R']) {
            const button = element('button',mode,switcher);
            button.onclick = () => {
                if (!buffer) return;
                for (const child of switcher.children) child.setAttribute('aria-pressed',child===button);
                spectrum(buffer,canvas,mode);
            };
        }
        lab.ontoggle = async () => {
            if (!lab.open || buffer) return;
            try {
                const res = await fetch(audio.src);
                if (!res.ok) throw Error('Recording unavailable');
                buffer = await res.arrayBuffer();
                switcher.firstChild.click();
            } catch {
                status.textContent = 'Відкрий сайт через вебсервер або завантаж WAV для аналізу.';
            }
        };
    }
    const labs = {grille,islands,wave};
    function show(index) {
        viewed = index;
        const stage = stations[index];
        display.replaceChildren();
        input.value = '';
        response.textContent = '';
        $('#frequency').textContent = stage.freq + (stage.hint ? ' MHz' : '');
        element('h3',stage.title,display);
        element('p',stage.body,display);
        if (stage.lab) labs[stage.lab](stage);
        else if (stage.grid) element('pre',stage.grid,display);
        if (stage.verse) element('blockquote',stage.verse,display);
        if (stage.hint) {
            const help = element('details','',display);
            element('summary','Підказка',help);
            element('p',stage.hint,help);
        }
        receiver.hidden = index !== answers.length || !stage.hint;
        if (answers[index]) element('p','✓ '+answers[index],display);
        const log = $('#logbook');
        log.replaceChildren();
        if (index !== answers.length) {
            element('button','← Поточний ефір',log).onclick = () => show(answers.length);
        }
        if (answers.length) {
            const history = element('details','',log);
            element('summary','Журнал приймача',history);
            answers.forEach((answer,i) => {
                element('button',stations[i].freq+' · '+answer,history).onclick = () => show(i);
            });
        }
        panel.scrollTop = 0;
    }

    async function restore() {
        const saved = storage.read('airwaves');
        if (!saved) return;
        for (const answer of saved.split('.').slice(0,broadcasts.length)) {
            try { await receive(answer); }
            catch { break; }
        }
        if (answers.length === broadcasts.length) aurora(false);
    }
    const ready = restore();
    panel.addEventListener('opened', async () => {
        await ready;
        show(answers.length);
        if (!window.crypto?.subtle) {
            response.textContent = 'Для приймача відкрий сайт через HTTPS або localhost.';
            receiver.hidden = true;
        }
    });
    panel.addEventListener('close', () => {
        display.querySelector('audio')?.pause();
    });
    receiver.onsubmit = async event => {
        event.preventDefault();
        if (submit.disabled || viewed !== answers.length) return;
        const answer = input.value.toUpperCase().replace(/[\s-]/g,'');
        if (!/^[A-Z]+$/.test(answer)) {
            response.textContent = 'Потрібні літери A–Z.';
            return;
        }
        submit.disabled = true;
        response.textContent = '…';
        try {
            await receive(answer);
            storage.write('airwaves',answers.join('.'));
            if (answers.length === broadcasts.length) aurora(true);
            show(answers.length);
            if (!receiver.hidden) input.focus();
        } catch (error) {
            response.textContent = error.name === 'OperationError' ? 'Лише шум. Спробуй ще.' : 'Помилка приймача. Онови сторінку.';
            input.select();
        } finally { submit.disabled = false; }
    };
})();
