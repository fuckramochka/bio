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

const clock = new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Kyiv',hour:'2-digit',minute:'2-digit'});
function showTime() {
    const time = clock.format(new Date());
    if ($('#my-time').textContent !== time) $('#my-time').textContent = time;
}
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
        notice('Email copied');
    } catch {
        getSelection().selectAllChildren($('a[href^="mailto:"]'));
        notice('Email selected for copying');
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
            if (!video.hidden && motion.checked && inView) notice('Video unavailable');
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
let frame;
const embers = Array.from({length:75}, () => ({
    x:Math.random(), y:Math.random(), speed:.01+Math.random()*.02, size:.5+Math.random()*1.6
}));
function drawSky(t) {
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,sky.width,sky.height);
    if (!inView || !stars.checked) return;
    const time = motion.checked ? t : 0;
    for (const ember of embers) {
        const x = ember.x * sky.width + Math.cos(ember.y*40+time*.0006)*20;
        const y = (ember.y*sky.height - time*ember.speed%sky.height + sky.height)%sky.height;
        ctx.globalAlpha = .47+.37*Math.sin(time*.002+ember.x*87);
        ctx.fillStyle = ember.size>1.3 ? '#ee4933' : '#d3c6b4';
        ctx.fillRect(x,y,ember.size,ember.size*1.5);
    }
    if (motion.checked) frame = requestAnimationFrame(drawSky);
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
    $('.scenery').classList.toggle('sleep', !inView);
    configure();
}).observe($('#hero'));
configure();
$('#hero').onpointermove = event => {
    if (!motion.checked || event.pointerType !== 'mouse') return;
    $('.scenery').style.setProperty('--x', (0.5-event.clientX/innerWidth)*16+'px');
    $('.scenery').style.setProperty('--y', (0.5-event.clientY/innerHeight)*12+'px');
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
    {name:'Midnight City',file:'midnight',color:'#9d2026'},
    {name:'Sakura FM',file:'sakura',color:'#ae8259'},
    {name:'Afterglow',file:'afterglow',color:'#676975'}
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
    $('#player').classList.toggle('playing', !audio.paused);
    icon($('#play'),audio.paused ? 'play' : 'pause');
    $('#play').setAttribute('aria-label',audio.paused ? 'Play' : 'Pause');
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
        if (error.name !== 'AbortError') notice('Track unavailable');
    });
}
function selectTrack(n) {
    index = (n+tracks.length)%tracks.length;
    const track = tracks[index];
    $('#song').textContent = track.name;
    $('.cover').style.setProperty('--label', track.color);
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
for (const name of ['92','Gori','Ulitsa Stalevarov','Bespolezno','Funk','4 Burmaldinki']) {
    const link = document.createElement('a');
    link.textContent = (name === '4 Burmaldinki' ? '' : 'Valentin Strykalo — ') + name;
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
    target.textContent = 'Loading…';
    try {
        const res = await fetch('/tg_time/index.php?api=1',{signal:AbortSignal.timeout(6000)});
        if (!res.ok) throw Error('Offline');
        const data = await res.json();
        if (data.today == null || data.avg_day == null) throw Error('Missing stats');
        target.textContent = 'Online today — '+data.today+'. Daily average — '+data.avg_day+'.';
    } catch {
        target.textContent = 'Telegram stats are currently unavailable.';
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
        for (const src of ['vendor/three.min.js','phone3d.js']) {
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
