/*
 * "winter" scene: a snowman in a red scarf next to a snowy little house,
 * with smoke curling out of the chimney. Falling snow comes from snow.js.
 * Used when <body data-scene="winter"> (see THEME in app.py).
 */
(() => {
    if (document.body.dataset.scene !== 'winter') return;
    const el = document.getElementById('ascii-tree');
    if (!el || !window.AsciiScene) return;
    el.setAttribute('aria-label', 'ASCII art of a snowman in a red scarf beside a snowy house with smoke rising from the chimney');

    const s = AsciiScene(el, 50, 22);
    const GROUND = s.ROWS - 1;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- house ----
    const HOUSE = String.raw`
                 ___
                 |#|
   .~~~~~~~~~~~~~|#|~~~~.
  /::::::::::::::|#|:::::\
 /========================\
/__________________________\
  |   ___    ___    ___  |
  |  |_|_|  |   |  |_|_| |
  |  |_|_|  |  o|  |_|_| |
__|_________|___|________|__
`.split('\n').slice(1, -1);
    const HX = 0, HY = GROUND - HOUSE.length;
    const houseClass = (x, y, ch) => {
        if (y <= 3 && x >= 17 && x <= 19) return 'h-chimney';
        if ('~:.'.includes(ch)) return 'h-snow';
        if (y >= 3 && y <= 5) return 'h-roof';
        if (y >= 7 && y <= 8 && ((x >= 5 && x <= 9) || (x >= 19 && x <= 23))) return 'h-window';
        if (y >= 7 && y <= 8 && x >= 12 && x <= 16) return ch === 'o' ? 'h-knob' : 'h-door';
        return 'h-wall';
    };
    HOUSE.forEach((row, y) => s.text(s.still, HX, HY + y, row, (ch, x) => houseClass(x, y, ch), true));
    const CHIMNEY = { x: HX + 18, y: HY - 1 };

    // ---- snowman ----
    const CX = 39;
    const coal = 's-coal', snow = 's-snow', hat = 's-hat';
    const SNOWMAN = [
        ['_____', hat],
        ['|   |', hat],
        ['__|___|__', hat],
        ['/ o o \\', (ch) => ch === 'o' ? coal : snow],
        ['|   >   |', (ch) => ch === '>' ? 's-carrot' : snow],
        ['\\ \\_/ /', (ch, i) => i === 0 || i === 6 ? snow : coal],
        ['###########', 's-scarf'],
        ['/    *    \\', (ch) => ch === '*' ? coal : snow],      // upper body
        ['|    *    |', (ch) => ch === '*' ? coal : snow],
        ['\\    *    /', (ch) => ch === '*' ? coal : snow],
        ['/             \\', snow],                              // lower body
        ['|      *      |', (ch) => ch === '*' ? coal : snow],
        ['|             |', snow],
        ['\\_____________/', snow],
    ];
    const SY = GROUND - SNOWMAN.length;
    SNOWMAN.forEach(([row, cls], i) => s.center(s.still, CX, SY + i, row, cls, true));
    const U = SY + 7;                                   // first row of the upper body
    // scarf tail hanging down the front
    s.text(s.still, CX + 2, U, '##', 's-scarf');
    s.text(s.still, CX + 3, U + 1, '##', 's-scarf');
    s.text(s.still, CX + 3, U + 2, "''", 's-scarf');
    // stick arms
    s.text(s.still, CX - 9, U, '\\/', 's-stick');
    s.text(s.still, CX - 8, U + 1, '\\__', 's-stick');
    s.text(s.still, CX + 8, U, '\\/', 's-stick');
    s.text(s.still, CX + 6, U + 1, '__/', 's-stick');

    // ---- snowy ground ----
    const GROUND_CH = ['~', '-', '~', '.', '*', '_'];
    let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
    for (let x = 0; x < s.COLS; x++) s.put(s.still, x, GROUND, GROUND_CH[Math.floor(rnd() * GROUND_CH.length)], 't-ground');

    s.render();

    // ---- chimney smoke: puffs rise, grow, drift with the wind and fade ----
    const smoke = s.layer();
    const PUFF = ['.', 'o', 'o', 'O', '()', '( )', '(  )'];
    const RISE_MS = 520;          // time to rise one row
    const SPAWN_MS = 760;         // time between puffs
    let puffs = [];

    function drawSmoke(now) {
        const g = s.grid();
        const wind = 0.35 + (typeof window.sceneWind === 'number' ? window.sceneWind : 0.12);
        puffs = puffs.filter(p => (now - p.born) / RISE_MS < PUFF.length);
        for (const p of puffs) {
            const h = (now - p.born) / RISE_MS;                 // rows risen
            const stage = Math.floor(h);
            const x = Math.round(CHIMNEY.x + h * wind + Math.sin(h * 1.3 + p.wobble) * 0.8);
            const y = CHIMNEY.y - stage;
            s.center(g, x, y, PUFF[stage], 'smoke smoke-' + Math.min(3, Math.floor(stage / 2)));
        }
        smoke.draw(g);
    }

    if (reduceMotion) {
        // one still frame of smoke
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
