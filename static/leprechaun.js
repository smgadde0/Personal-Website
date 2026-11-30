/*
 * "stpatricks" scene: a rainbow arcing from a cloud down into a pot of gold,
 * with a leprechaun standing beside it.
 * Used when <body data-scene="stpatricks"> (see THEME in app.py).
 */
(() => {
    if (document.body.dataset.scene !== 'stpatricks') return;
    const el = document.getElementById('ascii-tree');
    if (!el || !window.AsciiScene) return;
    el.setAttribute('aria-label', 'ASCII art of a leprechaun beside a pot of gold at the end of a rainbow');

    const s = AsciiScene(el, 48, 22);
    const GROUND = s.ROWS - 1;

    // ---- rainbow: six bands, outer red to inner purple ----
    const RB = { cx: 17, cy: GROUND - 2, r: 10, bands: 6 };
    const ASPECT = 0.6;          // a character is taller than it is wide
    for (let y = 0; y <= RB.cy; y++) {
        for (let x = 0; x < s.COLS; x++) {
            const dx = (x - RB.cx) * ASPECT, dy = RB.cy - y;
            const d = Math.hypot(dx, dy);
            const band = Math.floor(RB.r - d);
            if (d >= RB.r || band >= RB.bands) continue;
            const deg = Math.atan2(dy, dx) * 180 / Math.PI;     // 0 = right foot, 180 = left foot
            let ch;
            if (deg < 25 || deg > 155) ch = '|';
            else if (deg < 72) ch = '\\';
            else if (deg > 108) ch = '/';
            else ch = '~';
            s.put(s.still, x, y, ch, 'rb rb-' + band);
        }
    }

    // ---- cloud over the rainbow's left foot ----
    const CLOUD = [
        '   .--.  .-.   ',
        ' .(    )(   ). ',
        '(___.__)___)__)',
    ];
    CLOUD.forEach((row, i) => s.text(s.still, 0, GROUND - CLOUD.length + i, row, 'l-cloud', true));

    // ---- pot of gold where the rainbow lands ----
    const PX = 29;
    const coin = () => {
        const r = Math.random();
        return r < 0.35 ? `l-gold l-spark l-spark-${Math.floor(Math.random() * 3)}` : 'l-gold';
    };
    const POT = [
        ['o@O@o@O@o', coin],
        ['_(@O@o@O@o@O@)_', (ch, i) => i < 2 || i > 12 ? 'l-pot' : coin()],
        ['(_______________)', 'l-pot'],
        ['/             \\', 'l-pot'],
        ['|               |', 'l-pot'],
        ['\\_____________/', 'l-pot'],
    ];
    POT.forEach(([row, cls], i) => s.center(s.still, PX, GROUND - POT.length + i, row, cls, true));

    // ---- leprechaun ----
    const LX = 43;
    const pick = map => ch => map[ch] || map.default;
    const LEP = [
        ['_____', 'l-hat'],
        ['|   |', 'l-hat'],
        ['|[#]|', pick({ '[': 'l-buckle', '#': 'l-buckle', ']': 'l-buckle', default: 'l-hat' })],
        ['__|___|__', 'l-hat'],
        ['{( o o )}', pick({ '{': 'l-beard', '}': 'l-beard', default: 'l-skin' })],
        ['{{ \\_/ }}', pick({ '{': 'l-beard', '}': 'l-beard', default: 'l-skin' })],
        ['{{{~}}}', 'l-beard'],
        ['o-/ : \\-o', pick({ o: 'l-skin', ':': 'l-buckle', default: 'l-coat' })],
        ['|=$=|', pick({ '=': 'l-belt', '$': 'l-buckle', default: 'l-coat' })],
        ['|_|_|', 'l-coat'],
        ['(__/ \\__)', 'l-shoe'],
    ];
    LEP.forEach(([row, cls], i) => s.center(s.still, LX, GROUND - LEP.length + i, row, cls, true));

    // ---- grassy ground ----
    const GRASS = [',', "'", '"', 'v', '.', '_', 'w', ','];
    let seed = 5;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let x = 0; x < s.COLS; x++) {
        s.put(s.still, x, GROUND, GRASS[Math.floor(rnd() * GRASS.length)], 'l-grass');
    }

    s.render();
})();
