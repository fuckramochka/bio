'use strict';
const $ = selector => document.querySelector(selector);
const all = selector => document.querySelectorAll(selector);
const storage = {
    read(key) {
        try { return localStorage.getItem('ramochka.' + key); }
        catch { return null; }
    },
    write(key, value) {
        try { localStorage.setItem('ramochka.' + key, value); }
        catch { /* Private sessions can still use the page. */ }
    }
};

function icon(element, name) {
    element.dataset.icon = name;
    element.style.setProperty('--icon', 'url(assets/icons/' + name + '.svg)');
}
all('[data-icon]').forEach(el => icon(el, el.dataset.icon));

const sprites = {
    cat: [
        '.pp..........pp.', '.ppp........ppp.', '.pfpp......ppfp.',
        '.pffppppppppffp.', '.pppppppppppppp.', 'pppppppppppppppp',
        'pppppppppppppppp', 'pppkkppppppkkppp', 'pppkkppppppkkppp',
        'pffppppkkppppffp', 'ppppppkppkpppppp', '.pppppppppppppp.',
        '..pppppppppppp..'
    ],
    heart: [
        '..fff...fff..', '.fpppf.fpppf.', 'fpwwppppppppf', 'fpwpppppppppf',
        'fpppppppppppf', 'fppppppppppsf', '.fppppppppsf.', '..fppppppsf..',
        '...fppppsf...', '....fppsf....', '.....fsf.....', '......f......'
    ],
    moon: [
        '....ppp.....','..pppp......','.pppp.......','.ppp.....p..',
        'pppp....ppp.','pppp.....p..','pppp........','.pppp......p',
        '.pppppp..ppp','..ppppppppp.','...ppppppp..','.....ppp....'
    ],
    moth: [
        '....p...p....','.....p.p.....','ppp..ppp..ppp','pwpp..p..ppwp',
        '.pwwpppppwwp.','.ppppwpwpppp.','..p.ppppp.p..','..ppp.p.ppp..',
        '.ppp..p..ppp.','.p....p....p.'
    ]
};
const colors = {p:'#ff95bf',f:'#ff5398',w:'#ffecff',s:'#ce336e',k:'#291232'};
all('[data-sprite]').forEach(canvas => {
    const rows = sprites[canvas.dataset.sprite];
    canvas.width = rows[0].length;
    canvas.height = rows.length;
    const ctx = canvas.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((key, x) => {
        if (!colors[key]) return;
        ctx.fillStyle = colors[key];
        ctx.fillRect(x,y,1,1);
    }));
});

const menu = $('#menu');
function setMenu(open) {
    $('header').classList.toggle('open', open);
    menu.setAttribute('aria-expanded', open);
    icon(menu, open ? 'x' : 'menu');
}
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') === 'false');
document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
    if (event.key === 'Escape') setMenu(false);
});
const sections = [...all('main > section')];
function onScroll() {
    $('header').classList.toggle('solid', scrollY > 30);
    const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    const current = atEnd ? sections.at(-1) : sections.findLast(el => el.getBoundingClientRect().top <= innerHeight * .36);
    all('nav a').forEach(link => {
        if (link.hash === '#' + current?.id) link.setAttribute('aria-current','location');
        else link.removeAttribute('aria-current');
    });
}
addEventListener('scroll', onScroll, {passive:true});
addEventListener('resize', onScroll);
onScroll();

const clock = new Intl.DateTimeFormat('uk-UA',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit'});
function showTime() { $('#my-time').textContent = clock.format(new Date()); }
showTime();
setInterval(showTime, 10000);

all('[data-open]').forEach(button => {
    button.onclick = () => {
        const dialog = document.getElementById(button.dataset.open);
        button.closest('dialog')?.close();
        dialog.showModal();
        dialog.dispatchEvent(new Event('opened'));
    };
});
all('dialog').forEach(dialog => {
    dialog.querySelector('[data-close]').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
    });
});
let noticeTimer;
function notice(text) {
    $('#notice').textContent = text;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => $('#notice').textContent = '', 3500);
}
$('#copy').onclick = async () => {
    const email = $('a[href^="mailto:"]').textContent;
    try {
        await navigator.clipboard.writeText(email);
        notice('Email скопійовано');
    } catch {
        getSelection().selectAllChildren($('a[href^="mailto:"]'));
        notice('Виділено email для копіювання');
    }
};

const motion = $('#motion');
const stars = $('#stars');
const scene = $('#scene');
const video = $('#bg-video');
motion.checked = storage.read('motion') === null ? !matchMedia('(prefers-reduced-motion: reduce)').matches : storage.read('motion') === 'true';
stars.checked = storage.read('stars') !== 'false';
scene.value = storage.read('scene') || 'city';
function configure() {
    document.documentElement.classList.toggle('still', !motion.checked);
    $('.scenery').style.cssText = '';
    video.hidden = scene.value !== 'video';
    $('#hero').classList.toggle('video', !video.hidden);
    $('#hero').classList.toggle('aurora', scene.value === 'aurora');
    if (!video.hidden && motion.checked && inView) {
        video.play().catch(() => {
            if (!video.hidden && motion.checked && inView) notice('Не вдалося відтворити відео');
        });
    } else {
        video.pause();
        if (!video.hidden && !video.currentSrc) video.load();
    }
    drawSky(performance.now());
}
for (const input of [motion,stars,scene]) {
    input.onchange = () => {
        storage.write(input.id, input === scene ? scene.value : input.checked);
        configure();
    };
}

const sky = $('#sky');
const ctx = sky.getContext('2d');
let inView = true;
let particles = [];
let frame;
const lights = Array.from({length:88}, () => ({
    x: Math.random(), y: Math.random(), speed: .0005 + Math.random()*.001, size: Math.random() < .16 ? 3 : 1.6
}));
function drawSky(t) {
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,sky.width,sky.height);
    if (!inView) return;
    const time = motion.checked ? t : 0;
    if (stars.checked) {
        for (const light of lights) {
            const x = Math.floor(light.x * sky.width);
            const y = Math.floor((light.y * sky.height - time * light.speed * 5 % sky.height + sky.height) % sky.height);
            ctx.globalAlpha = .45 + .36 * Math.sin(time * light.speed + light.x * 123);
            ctx.fillStyle = light.size > 2 ? '#ff96cc' : '#ffe4ff';
            ctx.fillRect(x,y,light.size,light.size);
            if (light.size > 2) {
                ctx.fillRect(x-3,y+1,9,1);
                ctx.fillRect(x+1,y-3,1,9);
            }
        }
        const trail = (time % 9200) / 1400;
        if (trail > 0 && trail < 1) {
            for (let i=0; i<48; i++) {
                ctx.globalAlpha = Math.sin(trail*Math.PI) * (1-i/48);
                ctx.fillRect(sky.width*(.49-.27*trail)+i*2, sky.height*.08+160*trail-i, 2, 2);
            }
        }
    }
    particles = particles.filter(p => t-p.time < 1350);
    for (const p of particles) {
        const age = (t-p.time)/1350;
        ctx.globalAlpha = 1-age;
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage($('#heart canvas'),p.x+p.dx*age,p.y+p.dy*age+220*age*age,26,24);
    }
    ctx.globalAlpha = 1;
    if ((motion.checked && stars.checked) || particles.length) frame = requestAnimationFrame(drawSky);
}
function fitSky() {
    sky.width = sky.clientWidth;
    sky.height = sky.clientHeight;
    drawSky(performance.now());
}
fitSky();
addEventListener('resize',fitSky);
new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    configure();
}).observe($('#hero'));
configure();
$('#hero').onpointermove = event => {
    if (!motion.checked || event.pointerType !== 'mouse') return;
    $('.scenery').style.setProperty('--x', (0.5-event.clientX/innerWidth)*16+'px');
    $('.scenery').style.setProperty('--y', (0.5-event.clientY/innerHeight)*12+'px');
};
$('#heart').onclick = () => {
    if (!motion.checked) return notice('♥');
    const rect = $('#heart').getBoundingClientRect();
    for (let i=0; i<18; i++) particles.push({
        x:rect.left+rect.width/2, y:rect.top+scrollY, time:performance.now(),
        dx:Math.random()*360-180,dy:-180-Math.random()*260
    });
    drawSky(performance.now());
};
all('.work a').forEach(card => {
    card.onpointermove = e => {
        if (!motion.checked) return;
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--pos', (e.clientX-rect.left)+'px '+(e.clientY-rect.top)+'px');
    };
});

const audio = $('audio');
const tracks = [
    {name:'Midnight City',file:'midnight',position:'50% 60%'},
    {name:'Sakura FM',file:'sakura',position:'86% 36%'},
    {name:'Afterglow',file:'afterglow',position:'61% 0%'}
];
let index = 0;
const volume = $('#volume');
volume.value = storage.read('volume') ?? 60;
audio.volume = volume.value/100;
volume.oninput = () => {
    audio.volume = volume.value/100;
    storage.write('volume',volume.value);
};
function updatePlayer() {
    icon($('#play'),audio.paused ? 'play' : 'pause');
    $('#play').setAttribute('aria-label',audio.paused ? 'Відтворити' : 'Пауза');
    all('#songs button').forEach((button,i) => {
        button.toggleAttribute('aria-current',i===index);
        button.lastChild.textContent = i===index && !audio.paused ? 'Ⅱ' : '▶';
    });
}
function stopStream() {
    $('#soundcloud iframe')?.remove();
    $('#stream').hidden = false;
}
$('#stream').onclick = () => {
    audio.pause();
    const widget = document.createElement('iframe');
    widget.src = 'https://w.soundcloud.com/player/?url=https%3A%2F%2Fsoundcloud.com%2Ffuckramochka&color=%23ff8eba&show_comments=false';
    widget.title = 'SoundCloud · ramochka';
    widget.width = '100%';
    widget.height = '220';
    $('#stream').hidden = true;
    $('#stream').after(widget);
};
$('#playlist').addEventListener('close', stopStream);
$('#soundcloud').ontoggle = () => {
    if (!$('#soundcloud').open) stopStream();
};
function play() {
    stopStream();
    audio.play().catch(error => {
        if (error.name !== 'AbortError') notice('Не вдалося відтворити трек');
    });
}
function selectTrack(n) {
    index = (n+tracks.length)%tracks.length;
    const track = tracks[index];
    $('#song').textContent = track.name;
    $('.cover').style.backgroundPosition = track.position;
    audio.src = 'assets/audio/'+track.file+'.mp3';
    updatePlayer();
    play();
}
tracks.forEach((track,i) => {
    const button = document.createElement('button');
    button.append(track.name, document.createElement('span'));
    button.onclick = () => i===index ? $('#play').click() : selectTrack(i);
    $('#songs').append(button);
});
for (const name of ['92','Гори','Улица Сталеваров','Бесполезно','Фанк','4 бурмалдинки']) {
    const link = document.createElement('a');
    link.textContent = (name === '4 бурмалдинки' ? '' : 'Валентин Стрыкало — ') + name;
    link.href = 'https://soundcloud.com/search?q='+encodeURIComponent(link.textContent);
    link.target = '_blank';
    link.rel = 'noopener';
    $('#favorites').append(link);
}
$('#play').onclick = () => audio.paused ? play() : audio.pause();
$('#next').onclick = audio.onended = () => selectTrack(index+1);
$('#prev').onclick = () => selectTrack(index-1);
audio.onplay = audio.onpause = updatePlayer;
updatePlayer();
const seek = $('#seek');
audio.ontimeupdate = () => {
    seek.value = audio.duration ? audio.currentTime/audio.duration*1000 : 0;
    seek.style.setProperty('--progress',seek.value/10+'%');
};
seek.oninput = () => {
    if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration*seek.value/1000;
};

async function loadStats() {
    const target = $('#activity');
    $('#refresh').disabled = true;
    target.textContent = 'Завантаження…';
    try {
        const res = await fetch('/tg_time/index.php?api=1',{signal:AbortSignal.timeout(6000)});
        if (!res.ok) throw Error('Offline');
        const data = await res.json();
        if (data.today == null || data.avg_day == null) throw Error('Missing stats');
        target.textContent = 'Сьогодні онлайн — '+data.today+'. У середньому за день — '+data.avg_day+'.';
    } catch {
        target.textContent = 'Статистика Telegram зараз недоступна.';
    } finally { $('#refresh').disabled = false; }
}
$('#refresh').onclick = loadStats;
all('[data-show]').forEach(tab => {
    tab.onclick = () => {
        all('[data-show]').forEach(item => {
            document.getElementById(item.dataset.show).hidden = item !== tab;
            item.setAttribute('aria-pressed',item===tab);
        });
        if (tab.dataset.show==='stats' && !$('#activity').textContent) loadStats();
    };
});

$('#flip').onclick = () => {
    const image = $('#flip img');
    image.src = image.src.endsWith('back.png') ? 'phones/samsung_a71_front.png' : 'phones/samsung_a71_back.png';
};
const phoneObserver = new IntersectionObserver(async ([entry]) => {
    if (!entry.isIntersecting) return;
    phoneObserver.disconnect();
    try {
        for (const src of ['vendor/three.min.js','phone-textures.js','phone3d.js']) {
            await new Promise((resolve,reject) => {
                const script = document.createElement('script');
                script.onload = resolve;
                script.onerror = reject;
                script.src = 'assets/'+src;
                document.head.append(script);
            });
        }
        if (window.initPhone3D($('#phone-canvas'))) $('#flip').hidden = true;
    } catch { /* Keep the two-sided image when WebGL or its scripts are unavailable. */ }
},{rootMargin:'200px'});
phoneObserver.observe($('#phone'));
