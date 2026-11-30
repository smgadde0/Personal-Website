/*
 * Mango leaves drifting down the page, drawn on a <canvas> behind everything.
 * Used when <body data-scene="ugadi"> (see THEME in app.py), alongside birds.js.
 * Each leaf rocks side to side like a real falling leaf, slowly turns, and
 * fades out while it drifts behind text or the scene art.
 * Tune the constants below for more or fewer leaves.
 */
(() => {
    if (document.body.dataset.scene !== 'ugadi') return;

    const DENSITY = 0.00002;             // leaves per square pixel of screen
    const MAX_LEAVES = 55;
    const SIZE = [15, 22];               // px
    // ASCII mango leaves: long, pointed at both ends, with a vein down the middle
    const SHAPES = ['<->', '<=>', '<->', '<~>'];
    // mostly fresh greens, a few yellowing older leaves
    const COLORS = ['#5cc77f', '#4fae78', '#7fd99a', '#3f9e63', '#5cc77f', '#b5c95a'];
    const AVOID = '.panel, .hero-text, .scene-wrap';
    const FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = document.createElement('canvas');
    canvas.id = 'leaves';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const rand = (a, b) => a + Math.random() * (b - a);
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];

    let W = 0, H = 0, leaves = [];

    function makeLeaf(y) {
        const depth = Math.random();              // 0 = far away, 1 = close
        return {
            x: rand(0, W), y,
            shape: pick(SHAPES),
            color: pick(COLORS),
            size: Math.round(SIZE[0] + depth * (SIZE[1] - SIZE[0])),
            alpha: 0.55 + depth * 0.4,
            speed: 0.3 + depth * 0.45,
            // rocking: the leaf swings side to side and tilts with each swing
            swing: rand(18, 40), rock: rand(0, Math.PI * 2), rockSpeed: rand(0.012, 0.025),
            tilt: rand(0.5, 0.9),
            angle: rand(0, Math.PI * 2), spin: rand(-0.006, 0.006),
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const target = Math.min(MAX_LEAVES, Math.round(W * H * DENSITY));
        while (leaves.length < target) leaves.push(makeLeaf(rand(-30, H)));
        leaves.length = target;
        if (reduceMotion) draw();
    }

    const FADE = 70;
    let zones = [];
    function fadeFor(x, y) {
        let k = 1;
        for (const r of zones) {
            const dx = Math.max(r.left - x, 0, x - r.right);
            const dy = Math.max(r.top - y, 0, y - r.bottom);
            k = Math.min(k, 0.12 + 0.88 * Math.min(Math.hypot(dx, dy) / FADE, 1));
        }
        return k;
    }

    function draw() {
        zones = Array.from(document.querySelectorAll(AVOID)).map(el => el.getBoundingClientRect());
        ctx.clearRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const l of leaves) {
            const x = l.x + Math.sin(l.rock) * l.swing;
            ctx.save();
            ctx.translate(x, l.y);
            ctx.rotate(l.angle + Math.cos(l.rock) * l.tilt);
            ctx.font = `700 ${l.size}px ${FONT}`;
            ctx.globalAlpha = l.alpha * fadeFor(x, l.y);
            ctx.fillStyle = l.color;
            // one character at a time, so the font can't join "<->" into an arrow
            const cw = ctx.measureText('M').width;
            for (let i = 0; i < l.shape.length; i++) {
                ctx.fillText(l.shape[i], (i - (l.shape.length - 1) / 2) * cw, 0);
            }
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }

    let last = performance.now();
    function tick(now) {
        const dt = Math.min((now - last) / 16.67, 3);
        last = now;
        const breeze = typeof window.sceneWind === 'number' ? window.sceneWind : 0.2;
        for (const l of leaves) {
            // leaves fall slower at the ends of each swing, like a real leaf
            l.y += l.speed * (0.55 + 0.45 * Math.abs(Math.sin(l.rock))) * dt;
            l.x += breeze * 0.8 * dt;
            l.rock += l.rockSpeed * dt;
            l.angle += l.spin * dt;
            if (l.y > H + 30) Object.assign(l, makeLeaf(-30));
            if (l.x > W + 60) l.x = -60;
        }
        draw();
        requestAnimationFrame(tick);
    }

    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 120); });
    resize();
    if (!reduceMotion) requestAnimationFrame(tick);
})();
