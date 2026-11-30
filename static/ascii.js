/*
 * Small helpers shared by the ASCII scenes (snowman.js, leprechaun.js).
 *
 *   const s = AsciiScene(el, cols, rows);
 *   s.text(s.still, x, y, 'abc', 'cls')       write a string, left edge at column x
 *   s.center(s.still, cx, y, 'abc', 'cls')    write a string centered on column cx
 *   s.render()                                draw the still layer into el
 *   const layer = s.layer();  layer.draw(g)   a second, animated layer stacked on top
 *
 * `cls` may be a class name or a function (ch, i) => class name.
 * Passing solid = true also blanks the spaces inside the string, so the
 * animated layer and other art never show through it.
 */
window.AsciiScene = (el, COLS, ROWS) => {
    const grid = () => Array.from({ length: ROWS }, () => Array(COLS).fill(null));
    const still = grid();
    const inside = (x, y) => x >= 0 && x < COLS && y >= 0 && y < ROWS;

    function put(g, x, y, ch, cls) {
        if (inside(x, y) && ch !== ' ') g[y][x] = { ch, cls };
    }

    function text(g, x, y, str, cls, solid = false) {
        const chars = [...str];
        const first = chars.findIndex(c => c !== ' ');
        let last = chars.length - 1;
        while (last >= 0 && chars[last] === ' ') last--;
        chars.forEach((ch, i) => {
            const c = typeof cls === 'function' ? cls(ch, i) : cls;
            if (ch !== ' ') put(g, x + i, y, ch, c);
            else if (solid && i > first && i < last && inside(x + i, y)) g[y][x + i] = { ch: ' ', cls: null };
        });
    }

    const center = (g, cx, y, str, cls, solid) =>
        text(g, cx - Math.floor([...str].length / 2), y, str, cls, solid);

    const esc = ch => ch === '<' ? '&lt;' : ch === '>' ? '&gt;' : ch === '&' ? '&amp;' : ch;
    function toHTML(g) {
        let out = '';
        for (let y = 0; y < ROWS; y++) {
            let cur = null, buf = '';
            for (let x = 0; x < COLS; x++) {
                const c = g[y][x];
                const cls = c && c.ch !== ' ' ? c.cls : null;
                if (cls !== cur) {
                    if (buf) out += cur ? `<span class="${cur}">${buf}</span>` : buf;
                    cur = cls; buf = '';
                }
                buf += esc(c ? c.ch : ' ');
            }
            if (buf) out += cur ? `<span class="${cur}">${buf}</span>` : buf;
            if (y < ROWS - 1) out += '\n';
        }
        return out;
    }

    el.classList.add('scene');

    return {
        COLS, ROWS, still, grid, put, text, center,
        render: () => { el.innerHTML = toHTML(still); },
        // a moving layer stacked exactly on top of the still one;
        // it never draws over a cell the still layer already uses
        layer() {
            const wrap = document.createElement('div');
            wrap.className = 'scene-wrap';
            el.parentNode.insertBefore(wrap, el);
            wrap.appendChild(el);
            const top = document.createElement('pre');
            top.className = 'ascii-tree scene scene-layer';
            top.setAttribute('aria-hidden', 'true');
            wrap.appendChild(top);
            return {
                draw(g) {
                    for (let y = 0; y < ROWS; y++)
                        for (let x = 0; x < COLS; x++)
                            if (still[y][x]) g[y][x] = null;
                    top.innerHTML = toHTML(g);
                },
            };
        },
    };
};
