'use strict';

// Keep the scanned plates intact. Compose the print in layers so the sky can move independently.
(() => {
    const canvas = document.getElementById('city');
    const ctx = canvas.getContext('2d');
    const {width, height} = canvas;
    const image = new Image();
    const skyline = new Path2D(
        'M0 1100 L140 1094 161 1028 172 1036 185 921 199 880 202 912 207 838 216 873 337 887 ' +
        '345 853 355 740 372 600 379 621 386 513 392 528 396 460 401 483 417 430 ' +
        '454 190 447 138 470 145 460 190 512 522 522 465 530 523 534 495 545 585 ' +
        '558 490 564 518 607 246 600 207 622 209 615 249 663 536 670 481 677 549 ' +
        '681 501 690 570 696 546 710 714 720 819 727 841 745 1080 828 1071 845 1024 ' +
        '855 1044 875 979 890 1047 903 1028 911 1070 1000 1074 V1600 H0 Z'
    );

    function noise(size) {
        const tile = document.createElement('canvas');
        tile.width = tile.height = size;
        const context = tile.getContext('2d');
        const pixels = context.createImageData(size,size);
        const values = new Uint32Array(pixels.data.buffer);
        for (let i=0; i<values.length; i++) {
            values[i] = 0xff000000 | Math.floor(Math.random()*256)*0x010101;
        }
        context.putImageData(pixels,0,0);
        return tile;
    }

    const grain = noise(256);
    document.documentElement.style.setProperty('--grain','url('+grain.toDataURL()+')');
    // Turbulent sky built from layers of increasingly fine, horizontally stretched noise.
    function clouds() {
        for (let i=4; i<=512; i*=2) {
            ctx.globalAlpha = .55/Math.pow(i/4,.22);
            ctx.drawImage(noise(i),0,0,width,height*.8);
        }
        ctx.globalAlpha = 1;
    }
    function towers(x,y,scale,light,opacity) {
        ctx.save();
        ctx.translate(x,y);
        ctx.scale(scale,scale);
        ctx.clip(skyline);
        ctx.globalAlpha = opacity;
        ctx.filter = 'grayscale(1) contrast(1.65) brightness('+light+')';
        ctx.drawImage(image,0,0);
        ctx.restore();
    }

    function print() {
        ctx.globalCompositeOperation='source-over';
        ctx.globalAlpha=1;
        ctx.fillStyle = '#222';
        ctx.fillRect(0,0,width,height);
        clouds();
        const shade = ctx.createRadialGradient(756,575,0,756,575,675);
        shade.addColorStop(0,'#09090900');
        shade.addColorStop(.5,'#09090955');
        shade.addColorStop(1,'#090909');
        ctx.fillStyle = shade;
        ctx.fillRect(0,0,width,height);

        ctx.save();
        ctx.beginPath();
        const aspect = (canvas.clientWidth / width) / (canvas.clientHeight / height);
        ctx.ellipse(714,438,238/Math.sqrt(aspect),238*Math.sqrt(aspect),0,0,2*Math.PI);
        ctx.clip();
        ctx.fillStyle = '#b11218';
        ctx.fillRect(0,0,width,height);
        ctx.globalCompositeOperation = 'overlay';
        clouds();
        ctx.restore();

        towers(840,380,.53,.23,.6);
        towers(313,509,.39,.16,.65);
        towers(411,53,.69,.46,1);
        towers(-100,560,.76,.05,.95);
        towers(845,480,.78,.09,.9);

        const haze = ctx.createLinearGradient(0,520,0,1080);
        haze.addColorStop(0,'#09090900');
        haze.addColorStop(.34,'#09090944');
        haze.addColorStop(.68,'#090909ed');
        haze.addColorStop(1,'#090909');
        ctx.fillStyle = haze;
        ctx.fillRect(0,0,width,height);
        ctx.globalAlpha = .42;
        ctx.globalCompositeOperation = 'overlay';
        ctx.fillStyle = ctx.createPattern(grain,'repeat');
        ctx.fillRect(0,0,width,height);
        canvas.dispatchEvent(new Event('printed'));
    }
    image.onload = () => new ResizeObserver(print).observe(canvas);
    image.src = 'assets/cologne.jpg';

    const flock = document.querySelector('.flock');
    for (const [left,top,size,angle] of [
        [37,33,6,21],[42,31,3,8],[47,33,2,-15],[32,39,4,-26],
        [74,27,6,-20],[80,23,3,14],[79,36,3,20],[71,32,2,-13],
        [82,29,9,-16],[48,25,2,15],[38,48,2,30],[44,44,4,-8]
    ]) {
        const bird = document.createElement('span');
        bird.style.cssText = 'left:'+left+'%;top:'+top+'%;width:'+size+'%;rotate:'+angle+'deg;animation-delay:-'+(left%9)+'s';
        flock.append(bird);
    }
})();
