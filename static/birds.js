/*
 * Flocks of ASCII birds flying across the page, drawn on a <canvas> behind
 * everything. Used when <body data-scene="ugadi"> (see THEME in app.py).
 * Every few seconds a small flock in a loose V crosses the screen, each bird
 * flapping at its own pace. Birds fade out while passing behind text.
 * Tune the constants below for more or fewer birds.
 */
(() => {
    if (document.body.dataset.scene !== 'ugadi') return;

    const FLOCK_EVERY = [2500, 7000];   // ms between flocks (random in this range)
    const FLOCK_SIZE = [1, 6];
    const MAX_FLOCKS = 3;
    const FLAP = ['\\v/', '~v~', '-v-', '~v~'];    // wings up -> level -> down -> level
    const COLOR = '#f3ead8';
    const AVOID = '.panel, .hero-text, .scene-wrap';
    const FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    window.sceneWind = 0.2;              // light breeze for the pot's smoke
    if (reduceMotion) return;            // nothing to show without motion

    const canvas = document.createElement('canvas');
    canvas.id = 'sky';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const rand = (a, b) => a + Math.random() * (b - a);

    let W = 0, H = 0, flocks = [];

    function resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
    }

    function spawnFlock() {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const depth = Math.random();                    // 0 = far away, 1 = close
        const size = Math.round(11 + depth * 8);
        const gap = size * 1.6;
        const n = Math.floor(rand(FLOCK_SIZE[0], FLOCK_SIZE[1] + 1));
        const birds = [];
        for (let i = 0; i < n; i++) {
            const rank = Math.ceil(i / 2), side = i % 2 ? -1 : 1;   // leader, then pairs behind it
            birds.push({
                dx: -dir * rank * gap + rand(-4, 4),
                dy: side * rank * gap * 0.55 + rand(-3, 3),
                flap: rand(0, FLAP.length),
                flapSpeed: rand(0.11, 0.17),
                bob: rand(0, Math.PI * 2),
            });
        }
        flocks.push({
            dir, size, birds,
            x: dir === 1 ? -gap * 3 : W + gap * 3,
            y: rand(H * 0.08, H * 0.6),
            speed: 0.9 + depth * 1.3,
            alpha: 0.55 + depth * 0.4,
            drift: rand(-0.12, 0.12),                   // slow climb or descent
            width: gap * 4,
        });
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
        ctx.fillStyle = COLOR;
        for (const f of flocks) {
            ctx.font = `700 ${f.size}px ${FONT}`;
            for (const b of f.birds) {
                const x = f.x + b.dx;
                const y = f.y + b.dy + Math.sin(b.bob) * 2;
                ctx.globalAlpha = f.alpha * fadeFor(x, y);
                ctx.fillText(FLAP[Math.floor(b.flap) % FLAP.length], x, y);
            }
        }
        ctx.globalAlpha = 1;
    }

    let last = performance.now();
    let nextFlock = last + 600;
    function tick(now) {
        const dt = Math.min((now - last) / 16.67, 3);
        last = now;
        if (now > nextFlock) {
            if (flocks.length < MAX_FLOCKS) spawnFlock();
            nextFlock = now + rand(FLOCK_EVERY[0], FLOCK_EVERY[1]);
        }
        for (const f of flocks) {
            f.x += f.dir * f.speed * dt;
            f.y += f.drift * dt;
            for (const b of f.birds) {
                b.flap += b.flapSpeed * dt;
                b.bob += 0.05 * dt;
            }
        }
        flocks = flocks.filter(f => f.x > -f.width - 40 && f.x < W + f.width + 40);
        draw();
        requestAnimationFrame(tick);
    }

    let timer;
    window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 120); });
    resize();
    requestAnimationFrame(tick);
})();
