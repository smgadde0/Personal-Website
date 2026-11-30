/*
 * Little clovers floating lazily around the page, drawn on a <canvas>
 * behind everything. Used when <body data-scene="stpatricks"> (see THEME in app.py).
 * Like the snow, they fade out while drifting behind text.
 * Tune the constants below for more or fewer clovers.
 */
(() => {
    if (document.body.dataset.scene !== 'stpatricks') return;

    const DENSITY = 0.000016;          // clovers per square pixel of screen
    const MAX_CLOVERS = 60;
    const SIZE = [11, 22];             // px
    const COLORS = ['#6fcf97', '#4cc38a', '#9be7b4', '#3aa86b'];
    const AVOID = '.panel, .hero-text';
    const FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = document.createElement('canvas');
    canvas.id = 'sky';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const rand = (a, b) => a + Math.random() * (b - a);

    let W = 0, H = 0, clovers = [];

    function makeClover() {
        const depth = Math.random();              // 0 = far away, 1 = close
        return {
            x: rand(0, W),
            y: rand(0, H),
            size: Math.round(SIZE[0] + depth * (SIZE[1] - SIZE[0])),
            alpha: 0.35 + depth * 0.5,
            color: COLORS[Math.floor(Math.random() * COLORS.length)],
            // slow wandering: a gentle drift plus two sine wobbles
            vx: rand(-0.15, 0.15), vy: rand(-0.25, 0.05),
            wob: rand(0.2, 0.6), phase: rand(0, Math.PI * 2), phaseSpeed: rand(0.004, 0.012),
            angle: rand(-0.6, 0.6), spin: rand(-0.008, 0.008),
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const target = Math.min(MAX_CLOVERS, Math.round(W * H * DENSITY));
        while (clovers.length < target) clovers.push(makeClover());
        clovers.length = target;
        if (reduceMotion) draw();
    }

    // fade near text, like the snow
    const FADE = 70;
    let zones = [];
    function fadeFor(x, y) {
        let k = 1;
        for (const r of zones) {
            const dx = Math.max(r.left - x, 0, x - r.right);
            const dy = Math.max(r.top - y, 0, y - r.bottom);
            k = Math.min(k, 0.15 + 0.85 * Math.min(Math.hypot(dx, dy) / FADE, 1));
        }
        return k;
    }

    function draw() {
        zones = Array.from(document.querySelectorAll(AVOID)).map(el => el.getBoundingClientRect());
        ctx.clearRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const c of clovers) {
            ctx.save();
            ctx.translate(c.x, c.y);
            ctx.rotate(c.angle);
            ctx.font = `${c.size}px ${FONT}`;
            ctx.globalAlpha = c.alpha * fadeFor(c.x, c.y);
            ctx.fillStyle = c.color;
            ctx.fillText('♣', 0, 0);
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }

    let last = performance.now();
    function tick(now) {
        const dt = Math.min((now - last) / 16.67, 3);
        last = now;
        for (const c of clovers) {
            c.phase += c.phaseSpeed * dt;
            c.x += (c.vx + Math.sin(c.phase) * c.wob) * dt;
            c.y += (c.vy + Math.cos(c.phase * 0.7) * c.wob * 0.5) * dt;
            c.angle += c.spin * dt;
            if (c.x < -30) c.x = W + 30;
            if (c.x > W + 30) c.x = -30;
            if (c.y < -30) c.y = H + 30;
            if (c.y > H + 30) c.y = -30;
        }
        draw();
        requestAnimationFrame(tick);
    }

    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 120); });
    resize();
    if (!reduceMotion) requestAnimationFrame(tick);
})();
