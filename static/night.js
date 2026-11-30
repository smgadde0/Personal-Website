/*
 * Halloween night sky, drawn on a <canvas> behind the page.
 * Used when <body data-scene="halloween"> (see THEME in app.py).
 *
 *  - Stars: a still field of twinkling ASCII stars pinned to the page (they
 *    scroll with it). No star is drawn on or near text, the willow, or the
 *    section blocks, so everything stays readable.
 *  - Witches: every so often a witch on a broomstick flies across the sky,
 *    bobbing as she goes. She fades out while passing behind text.
 *  - Wind: gusts are shared on window.sceneWind so the willow sways with them.
 *
 * Tune the constants below for more or fewer stars and witches.
 */
(() => {
    if (document.body.dataset.scene !== 'halloween') return;

    const STAR_DENSITY = 0.00011;          // stars per square pixel of page (~1 per 9000px²)
    const STAR_CHARS = ['.', '.', '.', '·', '·', '*', '+', "'"];
    const STAR_COLORS = ['#ffffff', '#ffffff', '#ffffff', '#fff3c4', '#d8c8ff'];
    const TEXT_GAP = 28;                   // px of empty sky kept around text
    const AVOID = '.hero-text, .ascii-tree, .panel';
    const WITCH_EVERY = [4000, 11000];     // ms between witches (random in this range)
    const MAX_WITCHES = 2;
    const FONT = "'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- witch art (flying right); mirrored for flying left ----
    // mask letters pick colors: h = hat, c = cloak/hair, f = face, s = stick, b = bristles
    const WITCH = [
        String.raw`      /\       `,
        String.raw`    _/__\_     `,
        String.raw`    ~( o)      `,
        String.raw`}}}===/ \====- `,
    ];
    const MASK = [
        '      hh       ',
        '    hhhhhh     ',
        '    cffff      ',
        'bbbsssc csssss ',
    ];
    const COLORS = { h: '#b48cff', c: '#9a6cf0', f: '#8fe388', s: '#c08a5a', b: '#ffd166' };
    const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(', '{': '}', '}': '{', '<': '>', '>': '<' };
    const flipRow = row => [...row].reverse().map(ch => FLIP[ch] || ch).join('');
    const ART = {
        1:  { rows: WITCH, mask: MASK },
        '-1': { rows: WITCH.map(flipRow), mask: MASK.map(m => [...m].reverse().join('')) },
    };

    // ---- canvas ----
    const canvas = document.createElement('canvas');
    canvas.id = 'sky';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    const rand = (a, b) => a + Math.random() * (b - a);

    let W = 0, H = 0;
    let zones = [];               // keep-out boxes, in page coordinates
    let stars = [], starsW = 0, starsH = 0;

    function measure() {
        const sx = window.scrollX, sy = window.scrollY;
        zones = Array.from(document.querySelectorAll(AVOID)).map(el => {
            const r = el.getBoundingClientRect();
            return { l: r.left + sx, r: r.right + sx, t: r.top + sy, b: r.bottom + sy };
        });
    }

    const inZone = (x, y, gap) => zones.some(z =>
        x > z.l - gap && x < z.r + gap && y > z.t - gap && y < z.b + gap);

    function makeStar(y) {
        const size = Math.round(rand(9, 16));
        const twinkles = Math.random() < 0.35;
        return {
            x: rand(0, W),
            y,
            size,
            ch: STAR_CHARS[Math.floor(Math.random() * STAR_CHARS.length)],
            color: STAR_COLORS[Math.floor(Math.random() * STAR_COLORS.length)],
            alpha: rand(0.35, 0.95),
            tw: twinkles ? rand(0.4, 0.8) : rand(0, 0.15),   // how deep it twinkles
            speed: rand(0.0008, 0.0025),
            phase: rand(0, Math.PI * 2),
            hidden: false,
        };
    }

    function layout() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        W = window.innerWidth;
        H = window.innerHeight;
        canvas.width = W * dpr;
        canvas.height = H * dpr;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.textBaseline = 'top';

        measure();
        // stars are spread over the whole page; regenerate only if the width changed,
        // and top up if the page got taller (e.g. a job list was expanded)
        const pageH = document.documentElement.scrollHeight;
        if (W !== starsW) { stars = []; starsW = W; starsH = 0; }
        if (pageH > starsH) {
            const n = Math.round(W * (pageH - starsH) * STAR_DENSITY);
            for (let i = 0; i < n; i++) stars.push(makeStar(rand(starsH, pageH)));
            starsH = pageH;
            stars.sort((a, b) => a.size - b.size);   // fewer font switches per frame
        }
        for (const s of stars) s.hidden = inZone(s.x + s.size * 0.3, s.y + s.size * 0.5, TEXT_GAP);
        if (reduceMotion) draw(0);
    }

    // ---- witches ----
    let witches = [];
    let nextWitch = performance.now() + 1500;

    function spawnWitch() {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const size = Math.round(rand(12, 19));
        ctx.font = `700 ${size}px ${FONT}`;
        const cw = ctx.measureText('M').width;
        const width = cw * WITCH[0].length;
        witches.push({
            dir, size, cw, width,
            x: dir === 1 ? -width : W,
            y: rand(H * 0.12, H * 0.7),
            speed: rand(1.3, 2.6) * (size / 16),       // smaller = farther away = slower
            bob: rand(5, 14),
            bobSpeed: rand(0.025, 0.045),
            t: rand(0, Math.PI * 2),
        });
    }

    // how visible a witch is at a point on screen: faint behind text, full in open sky
    function witchFade(x, y) {
        const sx = window.scrollX, sy = window.scrollY;
        let k = 1;
        for (const z of zones) {
            const dx = Math.max(z.l - sx - x, 0, x - (z.r - sx));
            const dy = Math.max(z.t - sy - y, 0, y - (z.b - sy));
            k = Math.min(k, 0.12 + 0.88 * Math.min(Math.hypot(dx, dy) / 80, 1));
        }
        return k;
    }

    function drawWitch(w) {
        const art = ART[w.dir];
        const lh = w.size * 1.1;
        const top = w.y + Math.sin(w.t) * w.bob;
        ctx.font = `700 ${w.size}px ${FONT}`;
        ctx.globalAlpha = 0.95 * witchFade(w.x + w.width / 2, top + lh * 2);
        art.rows.forEach((row, r) => {
            for (let c = 0; c < row.length; c++) {
                if (row[c] === ' ') continue;
                ctx.fillStyle = COLORS[art.mask[r][c]] || '#ffffff';
                ctx.fillText(row[c], w.x + c * w.cw, top + r * lh);
            }
        });
    }

    // ---- drawing ----
    function draw(now) {
        ctx.clearRect(0, 0, W, H);
        const sx = window.scrollX, sy = window.scrollY;
        let font = 0;
        for (const s of stars) {
            if (s.hidden) continue;
            const y = s.y - sy;
            if (y < -20 || y > H + 4) continue;
            if (s.size !== font) { ctx.font = `${s.size}px ${FONT}`; font = s.size; }
            const twinkle = reduceMotion ? 0 : s.tw * (0.5 + 0.5 * Math.sin(now * s.speed + s.phase));
            ctx.globalAlpha = s.alpha * (1 - twinkle);
            ctx.fillStyle = s.color;
            ctx.fillText(s.ch, s.x - sx, y);
        }
        for (const w of witches) drawWitch(w);
        ctx.globalAlpha = 1;
    }

    let last = performance.now();
    function tick(now) {
        const dt = Math.min((now - last) / 16.67, 3);   // frame-rate independent
        last = now;

        // two slow waves multiplied together make irregular gusts for the willow
        const gust = (0.5 + 0.5 * Math.sin(now / 2600)) * (0.55 + 0.45 * Math.sin(now / 1100 + 2));
        window.sceneWind = 0.45 + 0.75 * gust;

        if (now > nextWitch) {
            if (witches.length < MAX_WITCHES) spawnWitch();
            nextWitch = now + rand(WITCH_EVERY[0], WITCH_EVERY[1]);
        }
        for (const w of witches) {
            w.x += w.dir * w.speed * dt;
            w.t += w.bobSpeed * dt;
        }
        witches = witches.filter(w => w.x > -w.width - 10 && w.x < W + 10);

        draw(now);
        requestAnimationFrame(tick);
    }

    // re-measure when the window or page size changes (fonts loading, lists expanding)
    let timer;
    const relayout = () => { clearTimeout(timer); timer = setTimeout(layout, 120); };
    window.addEventListener('resize', relayout);
    window.addEventListener('load', relayout);           // after the willow is drawn
    if ('ResizeObserver' in window) new ResizeObserver(relayout).observe(document.body);

    window.sceneWind = 0.45;
    layout();
    if (!reduceMotion) requestAnimationFrame(tick);
})();
