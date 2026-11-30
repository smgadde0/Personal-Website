/*
 * "willow" scene: a bare weeping willow whose hanging branches sway in the
 * wind, with carved pumpkins at its base. Used when <body data-scene="halloween">.
 *
 * The tree is drawn in two stacked layers:
 *   - a still layer (trunk, branches, pumpkins, ground), drawn once so the
 *     pumpkin faces can flicker smoothly
 *   - a moving layer with the hanging strands, redrawn a few times a second
 * The sway follows the gusty wind in window.sceneWind (set by night.js).
 */
(() => {
    if (document.body.dataset.scene !== 'halloween') return;
    const el = document.getElementById('ascii-tree');
    if (!el) return;
    el.setAttribute('aria-label', 'ASCII art of a bare willow tree swaying in the wind, with carved pumpkins at its base');
    el.classList.add('willow');

    const COLS = 50, ROWS = 24;
    const GROUND = ROWS - 1;
    const CX = 25;              // trunk center column
    const FORK = 12;            // row where the trunk splits into branches
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // seeded random so the tree has the same shape on every visit
    let seed = 11;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

    const grid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const still = grid();
    const put = (g, x, y, ch, cls) => {
        if (x >= 0 && x < COLS && y >= 0 && y < ROWS && ch !== ' ') g[y][x] = { ch, cls };
    };

    // ---- branches: limbs rise from the trunk, arch over, and droop at the tips ----
    // [horizontal reach from the trunk, height of the arch's top, how far down the trunk it starts]
    const LIMBS = [[6, 1, 0], [12, 3, 1], [17, 5, 3], [22, 8, 5]];
    const strandRoots = [];
    for (const side of [-1, 1]) {
        for (const [reach, apex, drop] of LIMBS) {
            const p0 = [CX + side * (drop ? 2 : 1), FORK + drop];
            const p1 = [CX + side * (2 + reach * 0.3), apex + 1];
            const p2 = [CX + side * reach * 0.75, apex - 1.5];
            const p3 = [CX + side * reach, apex + 3];
            let prev = null;
            const seen = new Set();
            for (let i = 0; i <= 300; i++) {
                const t = i / 300, u = 1 - t;
                const x = u*u*u*p0[0] + 3*u*u*t*p1[0] + 3*u*t*t*p2[0] + t*t*t*p3[0];
                const y = u*u*u*p0[1] + 3*u*u*t*p1[1] + 3*u*t*t*p2[1] + t*t*t*p3[1];
                const cx = Math.round(x), cy = Math.round(y);
                const key = cx + ',' + cy;
                if (prev && !seen.has(key)) {
                    const dx = x - prev[0], dy = y - prev[1];
                    let ch;
                    if (Math.abs(dy) < Math.abs(dx) * 0.5) ch = '~';
                    else if (Math.abs(dx) < Math.abs(dy) * 0.5) ch = '|';
                    else ch = (dx > 0) === (dy < 0) ? '/' : '\\';
                    put(still, cx, cy, ch, 'w-branch');
                    if (t > 0.45) strandRoots.push([cx, cy, t]);
                }
                seen.add(key);
                prev = [x, y];
            }
        }
    }

    // ---- trunk: gnarled outline with a little bark texture, flared roots ----
    for (let y = FORK; y < GROUND; y++) {
        const flare = y >= GROUND - 2 ? GROUND - 2 - y + 0 : 0;      // roots widen at the bottom
        const l = CX - 2 + Math.round(Math.sin(y * 0.9) * 0.6) + flare;
        const r = CX + 2 + Math.round(Math.sin(y * 0.7 + 1) * 0.6) - flare;
        if (y === FORK) { put(still, CX - 1, y, '\\', 'w-branch'); put(still, CX, y, '|', 'w-branch'); put(still, CX + 1, y, '/', 'w-branch'); continue; }
        if (y === FORK + 1) { put(still, CX - 1, y, '\\', 'w-trunk'); put(still, CX + 1, y, '/', 'w-trunk'); put(still, CX, y, ' ', 'w-trunk'); continue; }
        put(still, l, y, y >= GROUND - 2 ? '/' : (y % 2 ? '(' : ')'), 'w-trunk');
        put(still, r, y, y >= GROUND - 2 ? '\\' : (y % 2 ? ')' : '('), 'w-trunk');
        if (y === GROUND - 1) { put(still, l - 1, y, '_', 'w-trunk'); put(still, r + 1, y, '_', 'w-trunk'); }
        for (let x = l + 1; x < r; x++) {
            if (rnd() < 0.3) put(still, x, y, rnd() < 0.5 ? '|' : '.', 'w-bark');
            else still[y][x] = { ch: ' ', cls: 'w-bark' };   // keeps strands from showing through the trunk
        }
    }

    // ---- carved pumpkins: body outline + glowing face ----
    const PUMPKINS = [
        {   // big
            x: 3, art: [
                '     _)     ',
                "  .-'  '-.  ",
                ' /        \\ ',
                '|          |',
                ' \\        / ',
                "  '-.__.-'  "],
            face: [
                '            ',
                '            ',
                '   /\\  /\\   ',
                '     /\\     ',
                '   \\/\\/\\/   ',
                '            '] },
        {   // small, next to the big one
            x: 14, art: [
                '   )   ',
                " .' '. ",
                '(     )',
                " '---' "],
            face: [
                '       ',
                '       ',
                '  o o  ',
                '   v   '] },
        {   // medium, on the right
            x: 37, art: [
                '    )    ',
                " .-' '-. ",
                '(       )',
                '(       )',
                " '-...-' "],
            face: [
                '         ',
                '         ',
                '  ^   ^  ',
                '  \\/\\/\\  ',
                '         '] },
    ];
    PUMPKINS.forEach((p, i) => {
        const top = GROUND - p.art.length;
        p.art.forEach((line, r) => {
            [...line].forEach((ch, c) => {
                const f = p.face[r][c];
                const x = p.x + c, y = top + r;
                if (f !== ' ') put(still, x, y, f, 'w-face w-face-' + i);
                else if (ch === ')' && r === 0 || ch === '_' && r === 0) put(still, x, y, ch, 'w-stem');
                else if (ch !== ' ') put(still, x, y, ch, 'w-pumpkin');
                // hollow inside of the pumpkin hides strands behind it
                if (ch === ' ' && f === ' ' && r > 0 && r < p.art.length - 1) {
                    const row = line, first = row.search(/\S/), last = row.length - 1 - [...row].reverse().join('').search(/\S/);
                    if (c > first && c < last) still[y][x] = { ch: ' ', cls: 'w-pumpkin' };
                }
            });
        });
    });

    // ---- ground ----
    const GROUND_CH = ['~', '-', '~', '.', '*', '_'];
    for (let x = 0; x < COLS; x++) put(still, x, GROUND, GROUND_CH[Math.floor(rnd() * GROUND_CH.length)], 't-ground');

    // ---- strands ----
    // at most one strand per column (the highest root wins), every other column,
    // and none right next to the trunk, so the curtain stays airy
    const byCol = new Map();
    for (const r of strandRoots) {
        const [x, y] = r;
        if (Math.abs(x - CX) < 4 || x % 2) continue;
        if (!byCol.has(x) || byCol.get(x)[1] > y) byCol.set(x, r);
    }
    const strands = [...byCol.values()].filter(() => rnd() < 0.85).map(([x, y, t]) => {
        const room = GROUND - 2 - y;
        const len = Math.max(3, Math.min(room, Math.round(6 + rnd() * 9)));
        return { x, y, len, phase: rnd() * Math.PI * 2, speed: 0.8 + rnd() * 0.5 };
    });

    // ---- render helpers ----
    const esc = ch => ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch;
    function toHTML(g) {
        let out = '';
        for (let y = 0; y < ROWS; y++) {
            let cur = null, buf = '';
            for (let x = 0; x < COLS; x++) {
                const c = g[y][x];
                const cls = c && c.ch !== ' ' ? c.cls : null;
                const ch = c ? c.ch : ' ';
                if (cls !== cur) {
                    if (buf) out += cur ? `<span class="${cur}">${buf}</span>` : buf;
                    cur = cls; buf = '';
                }
                buf += esc(ch);
            }
            if (buf) out += cur ? `<span class="${cur}">${buf}</span>` : buf;
            if (y < ROWS - 1) out += '\n';
        }
        return out;
    }

    // still layer
    el.innerHTML = toHTML(still);

    // moving layer, stacked exactly on top
    const wrap = document.createElement('div');
    wrap.className = 'willow-wrap';
    el.parentNode.insertBefore(wrap, el);
    wrap.appendChild(el);
    const moving = document.createElement('pre');
    moving.className = 'ascii-tree willow willow-strands';
    moving.setAttribute('aria-hidden', 'true');
    wrap.appendChild(moving);

    function drawStrands(time) {
        const wind = typeof window.sceneWind === 'number' ? window.sceneWind : 0.5;
        const g = grid();
        for (const s of strands) {
            let px = s.x;
            for (let k = 1; k <= s.len; k++) {
                const depth = k / s.len;
                const sway = 0.9 * wind + (0.3 + 0.3 * wind) * Math.sin(time * 0.0016 * s.speed + s.phase - k * 0.35);
                const x = s.x + Math.round(sway * Math.pow(depth, 1.4) * 2.8);
                const y = s.y + k;
                if (y >= GROUND || x < 0 || x >= COLS || still[y][x]) { px = x; continue; }
                let ch = k === s.len ? "'" : (x > px ? '\\' : x < px ? '/' : ':');
                g[y][x] = { ch, cls: 'w-strand' };
                px = x;
            }
        }
        moving.innerHTML = toHTML(g);
    }

    drawStrands(0);
    if (!reduceMotion) {
        setInterval(() => drawStrands(performance.now()), 110);
    }
})();
