/*
 * "ugadi" scene (Telugu New Year): two coconut trees with a decorated clay
 * pot between them, smoke curling up from it.
 * The birds flying across the page come from birds.js.
 * Used when <body data-scene="ugadi"> (see THEME in app.py).
 */
(() => {
    if (document.body.dataset.scene !== 'ugadi') return;
    const el = document.getElementById('ascii-tree');
    if (!el || !window.AsciiScene) return;
    el.setAttribute('aria-label', 'ASCII art for Ugadi: two coconut trees with a decorated clay pot between them, smoke rising from it');

    const s = AsciiScene(el, 52, 17);
    const GROUND = s.ROWS - 1;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const art = str => str.split('\n').slice(1, -1);

    // ---- coconut trees ----
    // The crown is drawn as a left half and mirrored, so it comes out even.
    const FLIP = { '/': '\\', '\\': '/', '(': ')', ')': '(' };
    const mirror = r => [...r].reverse().map(c => FLIP[c] || c).join('');
    const CROWN = [            // [left half, center column]
        ['    _.--._', ' '],
        [" .'  .-. \\", ' '],
        ['/   /   (@', '@'],
        ["   '     (", '@'],
    ].map(([l, c]) => l + c + mirror(l));
    const crownClass = ch => '@()'.includes(ch) ? 'u-coconut' : 'u-frond';

    function palm(baseX, crownX, crownY) {
        // trunk: gently curved, with rings, from the ground up to the coconuts
        const top = crownY + 2;
        for (let y = GROUND - 1; y > top; y--) {
            const t = (GROUND - 1 - y) / (GROUND - 1 - top);
            const x = Math.round(baseX + (crownX - baseX) * Math.pow(t, 1.6));
            const ring = y % 2 === 0;
            s.put(s.still, x, y, ring ? '(' : '|', 'u-trunk');
            s.put(s.still, x + 1, y, ring ? ')' : '|', 'u-trunk');
        }
        CROWN.forEach((row, i) => s.center(s.still, crownX + 1, crownY + i, row, crownClass));
    }
    palm(3, 9, 1);
    palm(48, 42, 2);

    // ---- clay pot ----
    const POT_X = 26;
    const POT = art(String.raw`
      .-----.
     (_______)
   /  o * o *  \
  |~~~~~~~~~~~~~|
   \  ^ ^ ^ ^  /
    '-._____.-'
`);
    const potClass = ch => ({ o: 'u-kumkum', '*': 'u-turmeric', '~': 'u-turmeric', '^': 'u-chalk' })[ch] || 'u-clay';
    POT.forEach((row, i) => s.center(s.still, POT_X, GROUND - POT.length + i, row.trim(), potClass, true));
    const SMOKE_FROM = { x: POT_X, y: GROUND - POT.length - 1 };

    // ---- ground ----
    const SOIL = ['.', '_', ',', '.', '_', "'"];
    let seed = 3;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let x = 0; x < s.COLS; x++) s.put(s.still, x, GROUND, SOIL[Math.floor(rnd() * SOIL.length)], 'u-soil');

    s.render();

    // ---- smoke from the pot: puffs rise, grow, drift and fade ----
    const smoke = s.layer();
    const PUFF = ['.', 'o', 'o', 'O', '()', '( )', '(  )'];
    const RISE_MS = 560, SPAWN_MS = 800;
    let puffs = [];
    function drawSmoke(now) {
        const g = s.grid();
        const wind = 0.3 + (typeof window.sceneWind === 'number' ? window.sceneWind : 0.2);
        puffs = puffs.filter(p => (now - p.born) / RISE_MS < PUFF.length);
        for (const p of puffs) {
            const h = (now - p.born) / RISE_MS;
            const stage = Math.floor(h);
            const x = Math.round(SMOKE_FROM.x + h * wind + Math.sin(h * 1.3 + p.wobble) * 0.8);
            s.center(g, x, SMOKE_FROM.y - stage, PUFF[stage], 'smoke smoke-' + Math.min(3, Math.floor(stage / 2)));
        }
        smoke.draw(g);
    }
    if (reduceMotion) {
        const now = 10000;
        for (let i = 0; i < PUFF.length; i++) puffs.push({ born: now - i * RISE_MS - 100, wobble: i });
        drawSmoke(now);
        return;
    }
    let lastPuff = -Infinity;
    setInterval(() => {
        const now = performance.now();
        if (now - lastPuff > SPAWN_MS) { puffs.push({ born: now, wobble: Math.random() * 6 }); lastPuff = now; }
        drawSmoke(now);
    }, 110);
})();
