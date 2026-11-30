/*
 * ASCII snowfall on a <canvas> behind the page.
 * Amount is set by <body data-snow="light|medium|off">.
 * Tune PRESETS below if you want more or less snow.
 */
(() => {
    const PRESETS = {
        // density = flakes per square pixel of viewport
        light:  { density: 0.000022, opacity: [0.45, 0.85], speed: [0.25, 0.8] },
        medium: { density: 0.000042, opacity: [0.5, 0.95], speed: [0.3, 1.0] },
    };
    if (!['christmas', 'winter'].includes(document.body.dataset.scene)) return;
    const mode = document.body.dataset.snow || 'light';
    if (mode === 'off') return;
    const cfg = PRESETS[mode] || PRESETS.light;

    // Wind: a faint steady drift
    const WIND = { base: 0.12, gust: 0 };
    window.sceneWind = WIND.base;   // the winter chimney smoke drifts with this

    const CHARS = ['*', '*', '.', '.', '+', "'"];
    const FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
    const MAX_FLAKES = 160;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const canvas = document.createElement('canvas');
    canvas.id = 'snow';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');

    let W = 0, H = 0, flakes = [];
    const rand = (a, b) => a + Math.random() * (b - a);

    function makeFlake(y) {
        const depth = Math.random();            // 0 = far away, 1 = close
        return {
            x: rand(0, W),
            y: y,
            size: Math.round(9 + depth * 9),    // 9-18px
            speed: cfg.speed[0] + depth * (cfg.speed[1] - cfg.speed[0]),
            alpha: cfg.opacity[0] + depth * (cfg.opacity[1] - cfg.opacity[0]),
            sway: rand(4, 14),
            phase: rand(0, Math.PI * 2),
            phaseSpeed: rand(0.006, 0.018),
            char: CHARS[Math.floor(Math.random() * CHARS.length)],
        };
    }

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.textBaseline = 'top';
        ctx.fillStyle = '#ffffff';

        const target = Math.min(MAX_FLAKES, Math.round(W * H * cfg.density));
        while (flakes.length < target) flakes.push(makeFlake(rand(-20, H)));
        flakes.length = target;
        flakes.sort((a, b) => a.size - b.size);  // fewer font switches per frame
        if (reduceMotion) draw();
    }

    // There is no box behind the text sections, so flakes fade out
    // while they pass over one.
    const panels = Array.from(document.querySelectorAll('.panel'));
    const FADE = 70;  // px over which flakes fade back in outside a section
    let zones = [];
    function fadeFor(x, y) {
        let k = 1;
        for (const r of zones) {
            const dx = Math.max(r.left - x, 0, x - r.right);
            const dy = Math.max(r.top - y, 0, y - r.bottom);
            const d = Math.hypot(dx, dy);
            k = Math.min(k, 0.35 + 0.65 * Math.min(d / FADE, 1));
        }
        return k;
    }

    function draw() {
        zones = panels.map(el => el.getBoundingClientRect());
        ctx.clearRect(0, 0, W, H);
        let currentSize = 0;
        for (const f of flakes) {
            if (f.size !== currentSize) {
                ctx.font = `${f.size}px ${FONT}`;
                currentSize = f.size;
            }
            const x = f.x + Math.sin(f.phase) * f.sway;
            ctx.globalAlpha = zones.length ? f.alpha * fadeFor(x, f.y) : f.alpha;
            ctx.fillText(f.char, x, f.y);
        }
        ctx.globalAlpha = 1;
    }

    let last = performance.now();
    function tick(now) {
        const dt = Math.min((now - last) / 16.67, 3);  // frame-rate independent
        last = now;
        // two slow waves multiplied together make irregular gusts
        const gust = (0.5 + 0.5 * Math.sin(now / 2600)) * (0.55 + 0.45 * Math.sin(now / 1100 + 2));
        const wind = WIND.base + WIND.gust * gust;
        window.sceneWind = wind;
        const span = cfg.speed[1] - cfg.speed[0];
        for (const f of flakes) {
            const near = (f.speed - cfg.speed[0]) / span;      // close flakes get pushed harder
            f.y += f.speed * dt;
            f.x += wind * (0.6 + 0.8 * near) * dt;
            f.phase += f.phaseSpeed * dt;
            if (f.y > H + 20) Object.assign(f, makeFlake(-20), { size: f.size, alpha: f.alpha, speed: f.speed });
            if (f.x > W + 20) f.x = -20;
            if (f.x < -20) f.x = W + 20;
        }
        draw();
        requestAnimationFrame(tick);
    }

    let resizeTimer;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(resize, 120);
    });

    resize();
    if (!reduceMotion) requestAnimationFrame(tick);
})();
