/*
 * "christmas" scene: a colored ASCII Christmas tree. Santa's sleigh and his
 * reindeer fly across the sky, drop presents that fall and land around the
 * tree, then come back around for another lap.
 * Ornaments and lights are placed randomly on each page load.
 * Built with ascii.js; used when <body data-scene="christmas"> (see THEME in app.py).
 */
(() => {
    if (document.body.dataset.scene !== 'christmas') return;
    const el = document.getElementById('ascii-tree');
    if (!el || !window.AsciiScene) return;
    el.setAttribute('aria-label', 'ASCII art Christmas tree, with Santa and his reindeer flying overhead dropping presents around it');

    const s = AsciiScene(el, 54, 25);
    const GROUND = s.ROWS - 1;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- tree ----
    const BRANCHES = 14;
    const CX = 27;                                   // column of the tree's center
    const TOP = GROUND - BRANCHES - 4;               // row of the star
    const ORN_COLORS = ['c-red', 'c-gold', 'c-ice', 'c-pink'];
    const DELAYS = ['', ' d1', ' d2', ' d3'];        // stagger the twinkling (see style.css)
    const pick = a => a[Math.floor(Math.random() * a.length)];

    function fillCell(x, y) {
        const r = Math.random();
        if (r < 0.11) s.put(s.still, x, y, Math.random() < 0.8 ? 'o' : '@', 't-orn ' + pick(ORN_COLORS) + pick(DELAYS));
        else if (r < 0.18) s.put(s.still, x, y, '*', 't-light' + pick(DELAYS));
        else if (r < 0.26) s.put(s.still, x, y, "'", 't-needle');
        else s.put(s.still, x, y, '.', 't-needle');
    }

    s.put(s.still, CX, TOP, '*', 't-star');
    for (let i = 0; i < BRANCHES; i++) {
        const y = TOP + 1 + i;
        s.put(s.still, CX - i - 1, y, '/', 't-edge');
        for (let x = CX - i; x <= CX + i; x++) fillCell(x, y);
        s.put(s.still, CX + i + 1, y, '\\', 't-edge');
    }
    s.center(s.still, CX, GROUND - 3, '^'.repeat(2 * BRANCHES + 3), 't-base');
    s.center(s.still, CX, GROUND - 2, '|___|', 't-trunk');
    s.center(s.still, CX, GROUND - 1, '|___|', 't-trunk');
    s.text(s.still, CX - 8, GROUND - 1, '[%]', 't-gift-a');
    s.text(s.still, CX + 6, GROUND - 1, '[#]', 't-gift-b');

    // snowy ground
    const GROUND_CH = ['~', '-', '~', '.', '*'];
    for (let x = 0; x < s.COLS; x++) s.put(s.still, x, GROUND, pick(GROUND_CH), 't-ground');

    s.render();

    // ---- Santa's sleigh + reindeer (flying right to left) ----
    // Each row is [text, class-for-each-char]; legs swap between two frames to gallop.
    const deer = (legs, lead) => [
        [' \\_/  ', () => 'x-antler'],
        ['(o)___ ', ch => ch === 'o' && lead ? 'x-nose' : 'x-deer'],
        [legs, () => 'x-deer'],
    ];
    const LEGS = ['  /  \\ ', '  |  | '];
    const SLEIGH = [
        ['       _*_   ', ch => ch === '*' ? 'x-pom' : 'x-santa'],
        ['  ~~~ (") [#]', ch => ch === '~' ? 'x-rein' : ch === '"' ? 'x-beard' : ch === '#' || ch === '[' || ch === ']' ? 'x-sack' : 'x-santa'],
        ['     \\_|___|_/', () => 'x-sleigh'],
    ];

    function drawTeam(g, x, y, frame) {
        const parts = [deer(LEGS[frame], true), deer(LEGS[1 - frame], false), SLEIGH];
        let px = x;
        for (const part of parts) {
            part.forEach(([row, cls], dy) => s.text(g, px, y + dy, row, (ch, i) => cls(ch, i)));
            px += Math.max(...part.map(([row]) => row.length));
        }
    }
    const TEAM_W = 7 + 7 + 14;
    const SKY_Y = 1;                                  // top row of the team
    const SACK_DX = 7 + 7 + 11;                       // where presents leave the sleigh (the sack)

    // ---- presents: dropped near the tree, they fall and stay where they land ----
    const SLOTS = [CX - 21, CX - 17, CX + 15, CX + 19];
    const GIFT_CLASSES = ['t-gift-a', 't-gift-b', 'x-gift-c', 'x-gift-d'];
    const GIFT = '[+]';

    function drawGifts(g, landed, falling) {
        landed.forEach(i => s.text(g, SLOTS[i], GROUND - 1, GIFT, GIFT_CLASSES[i]));
        falling.forEach(f => s.text(g, SLOTS[f.slot], Math.min(GROUND - 1, Math.round(f.y)), GIFT, GIFT_CLASSES[f.slot]));
    }

    const sky = s.layer();

    if (reduceMotion) {
        // one still frame: sleigh above the tree, presents already delivered
        const g = s.grid();
        drawTeam(g, 1, SKY_Y, 0);
        drawGifts(g, [0, 1, 2, 3], []);
        sky.draw(g);
        return;
    }

    const TICK = 90;                // ms per frame
    const SPEED = 0.45;             // columns per frame
    const FALL = 0.35;              // rows per frame
    let x = s.COLS, frame = 0, tick = 0;
    let landed = [], falling = [], dropped = new Set();

    setInterval(() => {
        tick++;
        if (tick % 3 === 0) frame = 1 - frame;
        x -= SPEED;

        // drop a present when the sack passes over an empty slot
        const sackX = Math.round(x) + SACK_DX;
        SLOTS.forEach((slotX, i) => {
            if (!dropped.has(i) && Math.abs(sackX - (slotX + 1)) <= 0) {
                dropped.add(i);
                falling.push({ slot: i, y: SKY_Y + 2 });
            }
        });
        falling.forEach(f => { f.y += FALL; });
        falling = falling.filter(f => {
            if (f.y >= GROUND - 1) { landed.push(f.slot); return false; }
            return true;
        });

        // off screen: wait a moment, then start a new lap with fresh presents
        if (x < -TEAM_W - 40) {
            x = s.COLS; landed = []; falling = []; dropped = new Set();
        }

        const g = s.grid();
        drawGifts(g, landed, falling);
        drawTeam(g, Math.round(x), SKY_Y, frame);
        sky.draw(g);
    }, TICK);
})();
