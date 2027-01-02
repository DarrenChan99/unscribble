// What a determinant means. Blue is always the first column, green the second, violet the tile, red a tile that got turned over.
const det = v => v.ux * v.wy - v.wx * v.uy,
  one = n => String(Math.round(n * 10) / 10).replace('-', '−'),
  snap = n => Math.round(n * 2) / 2,
  clamp = (n, a, b) => Math.max(a, Math.min(b, n));
/** A coordinate plane: o is where 0,0 sits, u is pixels per unit. */
function board(o, u, [x0, x1], [y0, y1]) {
  const P = (x, y) => [o[0] + x * u, o[1] - y * u],
    of = v => ({ A: P(v.ux, v.uy), B: P(v.wx, v.wy), C: P(v.ux + v.wx, v.uy + v.wy), O: P(0, 0) });
  return {
    P,
    un: (x, y) => [(x - o[0]) / u, (o[1] - y) / u],
    grid: k => {
      for (let x = x0; x <= x1; x++)
        k.line([P(x, y0), P(x, y1)], {
          strokeWidth: x ? 1 : 2,
          strokeColor: x ? k.pen.gray[1] : k.c.mute,
          roughness: 0.5,
        });
      for (let y = y0; y <= y1; y++)
        k.line([P(x0, y), P(x1, y)], {
          strokeWidth: y ? 1 : 2,
          strokeColor: y ? k.pen.gray[1] : k.c.mute,
          roughness: 0.5,
        });
    },
    tile: (k, v) => {
      const { A, B, C, O } = of(v),
        c = det(v) < -0.01 ? k.pen.red : k.pen.violet;
      k.poly([O, A, C, B], { fill: c[1], stroke: c[0], width: 2, hatch: true });
    },
    letter: (k, v) => {
      const M = (x, y) => P(x * v.ux + y * v.wx, x * v.uy + y * v.wy);
      for (const p of [
        [
          [0.36, 0.2],
          [0.36, 0.8],
          [0.68, 0.8],
        ],
        [
          [0.36, 0.52],
          [0.6, 0.52],
        ],
      ])
        k.line(
          p.map(q => M(...q)),
          { strokeWidth: 5, roughness: 0.4 },
        );
    },
    arrows: (k, v) => {
      const { A, B, O } = of(v);
      k.freeArrow([O, B], { strokeColor: k.pen.green[0], strokeWidth: 4 });
      k.freeArrow([O, A], { strokeColor: k.pen.blue[0], strokeWidth: 4 });
    },
  };
}
const cols = (k, v, x = 780, y = 130) =>
  k.matrix(
    x,
    y,
    [
      [v.ux, v.uy],
      [v.wx, v.wy],
    ],
    { colors: [k.pen.blue[0], k.pen.green[0]], size: 32, gap: 76 },
  );
const area = (k, v, x = 780, y = 262, word = 'area') => {
  const d = det(v),
    c = d < -0.01 ? k.pen.red[0] : k.pen.violet[0];
  k.text(x, y, word, { align: 'center', size: 24, color: k.c.mute });
  k.row(x, y + 40, [word === 'area' ? Math.abs(d) : d], { size: 56, color: c, align: 'center' });
};
const square = { ux: 1, uy: 0, wx: 0, wy: 1 },
  M = (a, b, c, d) => ({ ux: a, uy: c, wx: b, wy: d });
/** A still board for a question: the arrows, and the tile if asked. */
const fig =
  (v, { o = [250, 330], u = 56, x = [-3, 5], y = [-2, 4], tile, matrix = true } = {}) =>
  k => {
    const b = board(o, u, x, y);
    b.grid(k);
    if (tile) {
      b.tile(k, v);
      b.letter(k, v);
    }
    b.arrows(k, v);
    if (matrix) cols(k, v, 780, 200);
  };
const work =
  (tex, y = 330) =>
  k =>
    k.math(780, y, tex, { size: 34 });
const big = (a, b, c, d) => k => {
  k.matrix(
    230,
    250,
    [
      [a, c],
      [b, d],
    ],
    { colors: [k.pen.blue[0], k.pen.green[0]], size: 60, gap: 130 },
  );
  const g = fit(M(a, b, c, d));
  g.grid(k);
  if (typeof b === 'number') g.arrows(k, M(a, b, c, d));
};
/** A board on the right, as big as this tile allows. */
const fit = v => {
  const w = n => (typeof n === 'number' ? n : 4),
    X = [0, w(v.ux), w(v.wx), w(v.ux) + w(v.wx)],
    Y = [0, w(v.uy), w(v.wy), w(v.uy) + w(v.wy)],
    x = [Math.min(...X), Math.max(...X) + 1],
    y = [Math.min(...Y), Math.max(...Y) + 1],
    u = Math.min(420 / (x[1] - x[0]), 390 / (y[1] - y[0]), 74);
  return board([680 - ((x[0] + x[1]) / 2) * u, 265 + ((y[0] + y[1]) / 2) * u], u, x, y);
};
const tiled = (a, b, c, d) => k => {
  const g = fit(M(a, b, c, d)),
    v = M(a, b, c, d);
  g.tile(k, v);
  g.arrows(k, v);
};

const wide = board([90, 400], 66, [-1, 8], [-1, 5]),
  mid = board([250, 300], 60, [-3, 5], [-3, 4]),
  low = board([110, 400], 78, [-1, 6], [-1, 4]);

export default {
  title: 'What a determinant means',
  keep: 'The determinant is the signed area of the tile: how much it grew, and whether it got turned over.',
  scenes: [
    {
      name: 'puzzle',
      title: 'A puzzle',
      build(s) {
        s.vars({ ...square });
        s.part('grid', k => wide.grid(k));
        s.part('tile', (k, v) => wide.tile(k, v));
        s.part('arrows', (k, v) => wide.arrows(k, v));
        s.part('lengths', (k, v) => {
          k.text(790, 110, 'how long', { size: 22, color: k.c.mute, align: 'center' });
          k.row(790, 148, [Math.hypot(v.ux, v.uy)], { size: 44, color: k.pen.blue[0], align: 'center' });
          k.row(790, 206, [Math.hypot(v.wx, v.wy)], { size: 44, color: k.pen.green[0], align: 'center' });
        });
        s.part('size', (k, v) => area(k, v, 790, 300));
        s.part('ask', k => {
          k.text(790, 300, 'area', { align: 'center', size: 24, color: k.c.mute });
          k.text(790, 330, '?', { size: 64, color: k.pen.violet[0], align: 'center' });
        });
        s.say('Two arrows hold up a tile. Its area is one square.');
        s.draw('grid', { dur: 1.2 });
        s.together(() => {
          s.draw('arrows', { dur: 0.9 });
          s.draw('tile', { dur: 1.1, delay: 0.5 });
        });
        s.together(() => {
          s.draw('lengths', { dur: 0.7 });
          s.draw('size', { dur: 0.7, delay: 0.2 });
        });
        s.say('Now pull both arrows until they are more than three times as long.');
        s.together(() => {
          s.hide('tile');
          s.hide('size');
        });
        s.to({ ux: 4, uy: 1, wx: 3, wy: 1 }, { dur: 2.2 });
        s.draw('ask', { dur: 0.5 });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'Both arrows grew a lot. How big is the new tile?',
          options: [
            { t: 'About 13: length times length' },
            { t: 'About 7: length plus length' },
            { t: 'Still exactly 1', ok: true },
            { t: 'Nothing left: area 0' },
          ],
        });
        s.say(v =>
          v.guess === 2 ? 'You called it. Still exactly 1.' : 'Still exactly 1. Most people don’t expect that.',
        );
        s.hide('ask', { dur: 0.2 });
        s.camera(330, 330, 560, { dur: 1 });
        s.draw('tile', { dur: 1.4 });
        s.camera(480, 270, 960, { dur: 1 });
        s.draw('size', { dur: 0.6 });
        s.say('So how long the arrows are can’t tell you the area. Something else can.');
        s.focus('tile', 'size');
        s.wait(0.6);
      },
    },
    {
      name: 'grow',
      title: 'Stretch',
      build(s) {
        s.vars({ ...square });
        s.part('grid', k => low.grid(k));
        s.part('tile', (k, v) => low.tile(k, v));
        s.part('arrows', (k, v) => low.arrows(k, v));
        s.part('matrix', (k, v) => cols(k, v));
        s.part('size', (k, v) => area(k, v));
        s.part('names', k => {
          k.text(742, 192, 'blue\narrow', { size: 20, align: 'center', color: k.pen.blue[0] });
          k.text(818, 192, 'green\narrow', { size: 20, align: 'center', color: k.pen.green[0] });
        });
        s.say('Start small. Write each arrow as a column: across on top, up below.');
        s.together(() => {
          s.draw('grid');
          s.draw('tile', { delay: 0.5 });
          s.draw('arrows', { delay: 0.6 });
        });
        s.draw('matrix', { dur: 1 });
        s.draw('names', { dur: 0.8 });
        s.say('Stretch blue to 3. Three squares fit.');
        s.together(() => {
          s.hide('names');
          s.draw('size', { dur: 0.6 });
        });
        s.to({ ux: 3 }, { dur: 1.6 });
        s.say('Stretch green to 2. Two rows of three: area 6.');
        s.to({ wy: 2 }, { dur: 1.6 });
      },
    },
    {
      name: 'slide',
      title: 'Slide',
      build(s) {
        const { P, un } = low;
        s.vars({ ux: 3, uy: 0, wx: 0, wy: 2, cut: 0 });
        s.part('grid', k => low.grid(k));
        s.part('box', k =>
          k.line([P(0, 0), P(3, 0), P(3, 2), P(0, 2), P(0, 0)], { strokeStyle: 'dashed', strokeColor: k.c.mute }),
        );
        s.part('tile', (k, v) =>
          v.cut
            ? k.poly([P(0, 0), P(3, 0), P(3, 2), P(2, 2)], {
                fill: k.pen.violet[1],
                stroke: k.pen.violet[0],
                hatch: true,
              })
            : low.tile(k, v),
        );
        s.part('piece', k =>
          k.poly([P(3, 0), P(5, 2), P(3, 2)], { fill: k.pen.yellow[1], stroke: k.pen.yellow[0], hatch: true }),
        );
        s.part('rail', k => k.line([P(-1, 2), P(6, 2)], { strokeStyle: 'dashed', strokeColor: k.pen.green[0] }));
        s.part('arrows', (k, v) => low.arrows(k, v));
        s.part('matrix', (k, v) => cols(k, v));
        s.part('size', (k, v) => area(k, v));
        s.together(() => {
          for (const n of ['grid', 'tile', 'arrows', 'matrix', 'size']) s.show(n);
        });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'Slide the green tip two squares to the right. What happens to the area?',
          options: [{ t: 'It grows past 6' }, { t: 'It drops below 6' }, { t: 'It stays at 6', ok: true }],
        });
        s.say('Green leans over and gets longer.');
        s.to({ wx: 2 }, { dur: 1.8 });
        s.say('Cut off the part that sticks out…');
        s.together(() => {
          s.draw('box', { dur: 0.8 });
          s.draw('piece', { dur: 0.8 });
        });
        s.to({ cut: 1 }, { dur: 0 });
        s.say(v =>
          v.guess === 2
            ? '…and it fills the gap exactly. Still 6, as you said.'
            : '…and it fills the gap exactly. Still 6.',
        );
        s.move('piece', { dx: P(0, 0)[0] - P(3, 0)[0] }, { dur: 1.6 });
        s.wait(0.5);
        s.together(() => {
          s.hide('piece');
          s.hide('box');
          s.to({ cut: 0 }, { dur: 0 });
          s.draw('rail', { dur: 0.6 });
        });
        s.ask({
          id: 'try',
          kind: 'drag',
          ask: 'Drag the green tip along the dashed line. Can you change the area?',
          demo: { wx: 3 },
          done: 'It never leaves 6. Same base, same height, same area.',
          handles: [
            {
              label: 'Tip of the green arrow',
              color: 'green',
              at: v => P(v.wx, v.wy),
              set: x => ({ wx: clamp(snap(un(x, 0)[0]), -1, 3) }),
              step: 39,
              say: v => `green is ${v.wx}, ${v.wy}`,
            },
          ],
        });
      },
    },
    {
      name: 'flip',
      title: 'Flip',
      build(s) {
        const v2 = v => ({
          ux: 3,
          uy: 0,
          wx: 2 * Math.cos((v.turn * Math.PI) / 180),
          wy: 2 * Math.sin((v.turn * Math.PI) / 180),
        });
        s.vars({ turn: 90 });
        s.part('grid', k => mid.grid(k));
        s.part('path', k =>
          k.line(
            Array.from({ length: 25 }, (_, i) =>
              mid.P(2 * Math.cos(((90 - i * 7.5) * Math.PI) / 180), 2 * Math.sin(((90 - i * 7.5) * Math.PI) / 180)),
            ),
            { smooth: true, strokeStyle: 'dashed', strokeColor: k.pen.green[0] },
          ),
        );
        s.part('tile', (k, v) => mid.tile(k, v2(v)));
        s.part('letter', (k, v) => mid.letter(k, v2(v)));
        s.part('arrows', (k, v) => mid.arrows(k, v2(v)));
        s.part('size', (k, v) => area(k, v2(v), 780, 130));
        s.part('signed', (k, v) => area(k, v2(v), 780, 130, 'signed area'));
        s.say('Paint a letter on the tile, so you can tell which way it faces.');
        s.together(() => {
          for (const n of ['grid', 'tile', 'arrows', 'size']) s.show(n);
        });
        s.draw('letter', { dur: 1 });
        s.draw('path', { dur: 0.8 });
        s.ask({
          id: 'flat',
          kind: 'slide',
          ask: 'Turn the green arrow until the tile has no area at all.',
          slider: { of: 'turn', min: -90, max: 90, step: 5, label: 'turn', unit: '°' },
          goal: v =>
            Math.abs(v.turn) < 1 ||
            (v.turn > 0
              ? `Area ${one(6 * Math.sin((v.turn * Math.PI) / 180))}. Not flat yet.`
              : 'You went past it. Turn back a little.'),
          demo: { turn: 0 },
          done: 'Flat. Both arrows lie on *one line*, so there is nothing between them.',
        });
        s.say('Keep turning, and watch the letter.');
        s.to({ turn: -60 }, { dur: 2.6 });
        s.say('It came back mirrored. The tile has been *turned over*.');
        s.focus('tile', 'letter');
        s.wait(0.5);
        s.say('Give a turned-over tile a minus sign, and one number says it all.');
        s.together(() => {
          s.unfocus();
          s.hide('size');
          s.draw('signed', { dur: 0.8, delay: 0.4 });
        });
        s.wait(0.4);
      },
    },
    {
      name: 'name',
      title: 'The rule',
      build(s) {
        const b = board([70, 440], 96, [0, 4], [0, 4]),
          { P } = b,
          v = { ux: 3, uy: 1, wx: 1, wy: 2 },
          L = (k, x, y, t) => k.math(...P(x, y), t, { size: 24 }),
          A = '\\class{blue}{a}',
          B = '\\class{green}{b}',
          C = '\\class{blue}{c}',
          D = '\\class{green}{d}';
        const X = 710,
          eq = (n, t, y = 222, size = 36) => s.part(n, k => k.math(X, y, t, { size }));
        s.part('tile', k => b.tile(k, v));
        s.part('arrows', k => b.arrows(k, v));
        s.part('frame', k => k.line([P(0, 0), P(4, 0), P(4, 3), P(0, 3), P(0, 0)], { strokeWidth: 2 }));
        s.part('flats', k => {
          for (const p of [
            [
              [0, 0],
              [3, 0],
              [3, 1],
            ],
            [
              [1, 2],
              [4, 3],
              [1, 3],
            ],
          ])
            k.poly(
              p.map(q => P(...q)),
              { fill: k.pen.blue[1], stroke: k.pen.blue[0], hatch: true },
            );
        });
        s.part('talls', k => {
          for (const p of [
            [
              [0, 0],
              [1, 2],
              [0, 2],
            ],
            [
              [3, 1],
              [4, 1],
              [4, 3],
            ],
          ])
            k.poly(
              p.map(q => P(...q)),
              { fill: k.pen.green[1], stroke: k.pen.green[0], hatch: true },
            );
        });
        s.part('corners', k => {
          for (const p of [
            [
              [3, 0],
              [4, 0],
              [4, 1],
              [3, 1],
            ],
            [
              [0, 2],
              [1, 2],
              [1, 3],
              [0, 3],
            ],
          ])
            k.poly(
              p.map(q => P(...q)),
              { fill: k.pen.yellow[1], stroke: k.pen.yellow[0], hatch: true },
            );
        });
        s.part('sides', k => {
          L(k, 1.5, -0.08, A);
          L(k, 3.5, -0.08, B);
          k.math(P(4, 0)[0] + 16, P(0, 0.6)[1], C, { size: 24 });
          k.math(P(4, 0)[0] + 16, P(0, 2.1)[1], D, { size: 24 });
        });
        s.part('matrix', k =>
          k.matrix(
            X,
            110,
            [
              ['a', 'c'],
              ['b', 'd'],
            ],
            { colors: [k.pen.blue[0], k.pen.green[0]], size: 34, gap: 66 },
          ),
        );
        eq('e1', `(${A}+${B})(${C}+${D})`);
        eq('e2', `(${A}+${B})(${C}+${D})-${A}${C}-${B}${D}-2${B}${C}`, 226, 30);
        eq('e3', `${A}${C}+${A}${D}+${B}${C}+${B}${D}-${A}${C}-${B}${D}-2${B}${C}`, 226, 28);
        eq('e4', `${A}${D}-${B}${C}`, 220, 46);
        eq('e5', `\\det=${A}${D}-${B}${C}`, 220, 46);
        s.part('meaning', k => {
          k.text(X, 310, 'signed area of the tile', { size: 26, align: 'center', color: k.pen.violet[0] });
        });
        s.say('Can the four numbers give us the area directly?');
        s.together(() => {
          s.draw('matrix');
          s.draw('tile', { delay: 0.3 });
          s.draw('arrows', { delay: 0.5 });
        });
        s.say('Put a box around the tile. Its size is easy: width times height.');
        s.draw('frame', { dur: 1 });
        s.together(() => {
          s.draw('sides', { dur: 0.8 });
          s.draw('e1', { dur: 1 });
        });
        s.say('Now cut away what isn’t tile: two flat triangles, two tall ones, two corners.');
        s.draw('flats', { dur: 0.9 });
        s.draw('talls', { dur: 0.9 });
        s.draw('corners', { dur: 0.9 });
        s.morph('e1', 'e2');
        s.say('Multiply out the box.');
        s.morph('e2', 'e3', { dur: 1.4 });
        s.say('Almost everything cancels.');
        s.morph('e3', 'e4', { dur: 1.6 });
        s.together(() => {
          for (const n of ['flats', 'talls', 'corners', 'frame', 'sides']) s.hide(n);
        });
        s.say('This number is called the *determinant*. It works for every pair of arrows, turned over or not.');
        s.morph('e4', 'e5', { dur: 0.9 });
        s.draw('meaning', { dur: 0.8 });
      },
    },
    {
      name: 'play',
      title: 'Your turn',
      build(s) {
        const b = mid,
          tip = (x, y) => [clamp(snap(x), -3, 5), clamp(snap(y), -3, 4)];
        s.vars({ ux: 2, uy: 0, wx: 1, wy: 2 });
        s.part('grid', k => b.grid(k));
        s.part('tile', (k, v) => b.tile(k, v));
        s.part('letter', (k, v) => b.letter(k, v));
        s.part('arrows', (k, v) => b.arrows(k, v));
        s.part('matrix', (k, v) => cols(k, v));
        s.part('size', (k, v) => area(k, v, 780, 262, 'determinant'));
        s.together(() => {
          for (const n of ['grid', 'tile', 'letter', 'arrows', 'matrix', 'size']) s.show(n);
        });
        const knob = (x, y, label, color) => ({
          label,
          color,
          at: v => b.P(v[x], v[y]),
          set: (px, py) => {
            const [p, q] = tip(...b.un(px, py));
            return { [x]: p, [y]: q };
          },
          step: 30,
          say: v => `${v[x]}, ${v[y]}. Determinant ${one(det(v))}`,
        });
        s.ask({
          id: 'make',
          kind: 'drag',
          ask: 'Drag both tips. Make a tile with determinant exactly −3.',
          demo: { ux: 1, uy: 2, wx: 2, wy: 1 },
          goal: v => {
            const d = det(v);
            return (
              Math.abs(d + 3) < 0.01 ||
              (d > 0.01
                ? 'Not turned over yet. Swing one arrow past the other.'
                : d > -0.01
                  ? 'Flat. Go a little further.'
                  : `Turned over, good. ${d > -3 ? 'Now make it bigger.' : 'Now make it smaller.'}`)
            );
          },
          done: 'That’s it: three squares, turned over. Many other pairs work too.',
          handles: [
            knob('ux', 'uy', 'Tip of the blue arrow', 'blue'),
            knob('wx', 'wy', 'Tip of the green arrow', 'green'),
          ],
        });
      },
    },
    {
      name: 'example',
      title: 'Worked example',
      build(s) {
        const b = board([120, 400], 62, [-1, 7], [-1, 5]),
          X = 775,
          eq = (n, t, y = 262) => s.part(n, k => k.math(X, y, t, { size: 38 }));
        s.vars({ ux: 1, uy: 2, wx: 3, wy: 1 });
        s.part('grid', k => b.grid(k));
        s.part('tile', (k, v) => b.tile(k, v));
        s.part('letter', (k, v) => b.letter(k, v));
        s.part('down', k =>
          k.line(
            [
              [X - 62, 92],
              [X + 62, 168],
            ],
            { strokeWidth: 20, strokeColor: k.pen.violet[0], opacity: 25 },
          ),
        );
        s.part('up', k =>
          k.line(
            [
              [X - 62, 168],
              [X + 62, 92],
            ],
            { strokeWidth: 20, strokeColor: k.pen.yellow[0], opacity: 25 },
          ),
        );
        s.part('arrows', (k, v) => b.arrows(k, v));
        s.part('matrix', (k, v) => cols(k, v, X, 130));
        eq('x1', '1\\cdot1');
        eq('x2', '1\\cdot1-3\\cdot2');
        eq('x3', '1-6');
        eq('x4', '-5');
        eq('y1', '4\\cdot1-3\\cdot1');
        eq('y2', '1');
        s.together(() => {
          for (const n of ['grid', 'arrows', 'matrix']) s.show(n);
        });
        s.ask({
          id: 'sign',
          kind: 'pick',
          ask: 'Before any arithmetic: what sign will this determinant have?',
          reveals: true,
          back: 'flip',
          options: [
            {
              t: 'Plus',
              why: 'Look at the order. From blue to green you turn clockwise. In the starting tile you turn the other way.',
            },
            {
              t: 'Minus',
              ok: true,
              why: 'Yes. Blue to green is clockwise, the opposite of the starting tile, so it is turned over.',
            },
            { t: 'Zero', why: 'Zero needs both arrows on one line. These two point in different directions.' },
          ],
        });
        s.wait(1.6);
        s.say('Multiply down the first diagonal.');
        s.draw('down', { dur: 0.5 });
        s.draw('x1', { dur: 0.8 });
        s.say('Take away the other diagonal.');
        s.draw('up', { dur: 0.5 });
        s.morph('x1', 'x2');
        s.say('One minus six.');
        s.morph('x2', 'x3');
        s.morph('x3', 'x4');
        s.together(() => {
          s.hide('down');
          s.hide('up');
        });
        s.say('Five squares, turned over. The picture agrees.');
        s.draw('tile', { dur: 1.2 });
        s.draw('letter', { dur: 0.7 });
        s.say('And the puzzle from the start?');
        s.together(() => {
          s.hide('x4');
          s.hide('letter');
          s.to({ ux: 4, uy: 1, wx: 3, wy: 1 }, { dur: 2 });
        });
        s.draw('y1', { dur: 1 });
        s.say('Exactly 1. The arrows are long but nearly parallel, so the tile is thin.');
        s.morph('y1', 'y2');
        s.wait(0.4);
      },
    },
  ],

  followups: [
    {
      vars: { g: 1 },
      show: (k, v) => {
        const b = board([90, 400], 70, [-1, 6], [-1, 4]);
        b.grid(k);
        k.poly(
          Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * 2 * Math.PI;
            return b.P(1 + Math.cos(a), 1 + Math.sin(a));
          }),
          { fill: k.pen.yellow[1], stroke: k.pen.yellow[0], smooth: true, hatch: true },
        );
        k.matrix(
          750,
          190,
          [
            [2, 0],
            [1, 1.5],
          ],
          { colors: [k.pen.blue[0], k.pen.green[0]], size: 40, gap: 90 },
        );
        k.math(750, 280, '\\det=3', { size: 34 });
      },
      reveal: k => {
        const b = board([90, 400], 70, [-1, 5], [-1, 4]);
        k.poly(
          Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * 2 * Math.PI,
              x = 1 + Math.cos(a),
              y = 1 + Math.sin(a);
            return b.P(2 * x + y, 1.5 * y);
          }),
          { fill: k.pen.violet[1], stroke: k.pen.violet[0], smooth: true, hatch: true },
        );
        k.math(750, 350, '3\\cdot\\pi', { size: 40, color: k.pen.violet[0] });
      },
      ask: 'This matrix moves every point of the plane. What happens to a circle of area $\\pi$?',
      back: 'grow',
      options: [
        {
          t: 'Its area becomes $3\\pi$',
          ok: true,
          why: 'Yes. Fill the circle with tiny tiles. Every one of them grows 3 times, so the whole shape does.',
        },
        {
          t: 'Its area becomes $9\\pi$',
          why: 'Squaring is for a length scale. The determinant is already about area, so use it once.',
        },
        {
          t: 'You can’t tell: it’s not a square',
          why: 'Think of the circle as thousands of tiny square tiles. What happens to each one?',
        },
      ],
    },
    {
      show: fig(M(2, 1, 2, 1), { tile: false }),
      reveal: k => {
        const b = board([250, 330], 56, [-3, 5], [-2, 4]);
        k.line([b.P(-2, -2), b.P(4, 4)], { strokeColor: k.pen.red[0], strokeWidth: 5 });
        k.text(780, 300, 'every point\nlands on this line', { align: 'center', color: k.pen.red[0], size: 24 });
      },
      ask: 'The determinant here is 0. After the matrix has moved every point, can you undo it?',
      back: 'flip',
      options: [
        {
          t: 'Yes, just run it backward',
          why: 'Many different points land on the same spot. Backward, which one would you go to?',
        },
        {
          t: 'No, some of it is lost',
          ok: true,
          why: 'Right. The whole plane is squashed onto a line, and many points share one spot. That is why such a matrix has no inverse.',
        },
        {
          t: 'Only for whole numbers',
          why: 'The kind of number doesn’t matter. Look at where the points go: all onto one line.',
        },
      ],
    },
    {
      show: k => {
        const y = 230,
          X = [150, 450, 790];
        [
          [1, 'violet'],
          [2, 'violet'],
          [3, 'violet'],
        ].forEach(([n, c], i) => {
          if (i === 2) return k.text(X[2], y + 10, '?', { size: 80, align: 'center', color: k.pen.violet[0] });
          const w = 70 * n;
          k.poly(
            [
              [X[i] - w / 2, y + 90],
              [X[i] + w / 2, y + 90],
              [X[i] + w / 2, y + 20],
              [X[i] - w / 2, y + 20],
            ],
            { fill: k.pen[c][1], stroke: k.pen[c][0], hatch: true },
          );
        });
        k.freeArrow([
          [210, y + 55],
          [350, y + 55],
        ]);
        k.freeArrow([
          [550, y + 55],
          [710, y + 55],
        ]);
        k.math(280, y, '\\det=2', { size: 26 });
        k.math(630, y, '\\det=3', { size: 26 });
      },
      ask: 'Do one matrix with determinant 2, then another with determinant 3. What is the determinant of both together?',
      back: 'grow',
      options: [
        { t: '5', why: 'Try it on one tile. It doubles to 2, and then that whole 2 gets three times as big.' },
        {
          t: '6',
          ok: true,
          why: 'Yes. First twice as big, then three times that: $2\\cdot3=6$. Determinants multiply.',
        },
        {
          t: 'It depends on the order',
          why: 'The end picture can depend on the order. But 2 times 3 and 3 times 2 give the same area.',
        },
      ],
    },
  ],

  quiz: [
    {
      show: k => {
        const pair = (x, y, v, n) => {
          const b = board([x, y], 46, [0, 0], [0, 0]);
          b.arrows(k, v);
          k.text(x + 40, y + 24, n, { color: k.c.mute, size: 30, align: 'center' });
        };
        pair(100, 340, M(2, 1, 4, 2), 'A');
        pair(320, 340, M(2, -1, 4, 2), 'B');
        pair(530, 340, M(1, 3, 3, 1), 'C');
        pair(760, 340, M(3, 0, 0, 2), 'D');
      },
      ask: 'Which pair of arrows has determinant 0?',
      back: 'flip',
      options: [
        { t: 'A', ok: true, why: 'Yes. Green lies right on top of blue, so there is no tile between them.' },
        { t: 'B', why: 'These two open wide apart. There is plenty of tile between them.' },
        { t: 'C', why: 'They look balanced, but there is still space between them. Zero needs one shared line.' },
        { t: 'D', why: 'A right angle gives the most area for these lengths, not none.' },
      ],
    },
    {
      show: k => {
        k.math(480, 215, '\\det=-4', { size: 96 });
      },
      ask: 'A matrix has determinant −4. What did it do to the tile?',
      back: 'flip',
      options: [
        { t: '4 times bigger, same way up', why: 'The size is right. But what does the minus sign tell you?' },
        { t: '4 times bigger, turned over', ok: true, why: 'Yes. 4 is the size, and minus means turned over.' },
        {
          t: 'Shrank it to less than nothing',
          why: 'Real area can’t go below zero. The minus is only a mark for “turned over”.',
        },
        {
          t: 'Slid it 4 steps backward',
          why: 'The tile’s corner stays at zero. The determinant is about size, not about moving.',
        },
      ],
    },
    {
      show: big(2, 3, 1, 4),
      reveal: k => {
        tiled(2, 3, 1, 4)(k);
        k.math(230, 385, '2\\cdot4-3\\cdot1=5', { size: 34, color: k.pen.violet[0] });
      },
      ask: 'What is this determinant?',
      back: 'example',
      options: [
        { t: '5', ok: true, why: 'Yes. Down the first diagonal, minus the other one.' },
        { t: '11', why: 'You added the two products. The second diagonal gets taken away.' },
        { t: '−5', why: 'Right size, wrong order. Start with the diagonal from the top left.' },
        { t: '−10', why: 'You multiplied down the columns. The products go along the diagonals.' },
      ],
    },
    {
      show: k => {
        k.matrix(
          250,
          210,
          [
            ['a', 'c'],
            ['b', 'd'],
          ],
          { colors: [k.pen.blue[0], k.pen.green[0]], size: 46, gap: 90 },
        );
        k.math(250, 300, '\\det=6', { size: 34 });
        k.freeArrow([
          [400, 210],
          [560, 210],
        ]);
        k.text(480, 166, 'swap', { align: 'center' });
        k.matrix(
          710,
          210,
          [
            ['b', 'd'],
            ['a', 'c'],
          ],
          { colors: [k.pen.green[0], k.pen.blue[0]], size: 46, gap: 90 },
        );
        k.math(710, 300, '\\det=\\,?', { size: 34 });
      },
      ask: 'The determinant is 6. Then you swap the two columns. What is it now?',
      back: 'flip',
      options: [
        { t: '6', why: 'The tile has the same shape. But the arrows traded places. Which way does it face now?' },
        { t: '−6', ok: true, why: 'Yes. Same tile, but blue and green traded roles, so it counts as turned over.' },
        { t: '$\\frac16$', why: 'That is what undoing the matrix gives. Swapping keeps the size at 6.' },
        { t: '0', why: 'Zero needs both arrows on one line. Swapping doesn’t move them.' },
      ],
    },
  ],

  practice: [
    {
      show: big(5, 0, 0, 2),
      reveal: tiled(5, 0, 0, 2),
      ask: 'Warm up. What is the determinant?',
      answer: 10,
      near: {
        7: 'You added. A tile 5 wide and 2 tall holds how many squares?',
        '-10': 'Nothing is turned over here. Check the order of the diagonals.',
      },
      hint: 'The tile is a plain rectangle, 5 wide and 2 tall.',
      why: 'Five wide, two tall: $5\\cdot2-0\\cdot0=10$.',
    },
    {
      show: big(6, 2, 4, 3),
      reveal: tiled(6, 2, 4, 3),
      ask: 'What is the determinant?',
      answer: 10,
      near: {
        26: 'You added the products. Take the second one away.',
        '-10': 'Right size, but start with the diagonal from the top left.',
        0: 'You multiplied along the rows. Use the diagonals.',
      },
      hint: 'Top left times bottom right comes first.',
      why: '$6\\cdot3-2\\cdot4=18-8=10$.',
    },
    {
      show: big(2, -1, 3, 1),
      reveal: tiled(2, -1, 3, 1),
      ask: 'Watch the minus. What is the determinant?',
      answer: 5,
      near: {
        '-1': 'Taking away −3 is the same as adding 3.',
        1: 'Go slowly: $2\\cdot1$, then take away $(-1)\\cdot3$.',
        '-5': 'Right size, but start with the diagonal from the top left.',
      },
      hint: 'The second product is negative, and you take it away.',
      why: '$2\\cdot1-(-1)\\cdot3=2+3=5$.',
    },
    {
      show: big(2, 'k', 3, 6),
      reveal: k => fit(M(2, 'k', 3, 6)).arrows(k, M(2, 4, 3, 6)),
      ask: 'The tile is flat. What is $k$?',
      answer: 4,
      near: {
        9: 'That makes the rows cross the wrong way. Flat means $2\\cdot6-k\\cdot3=0$.',
        '-4': 'Check the sign: $12-3k=0$.',
        12: 'You found $3k$. One more step.',
      },
      hint: 'Flat means the determinant is 0.',
      why: '$12-3k=0$, so $k=4$. Green (4, 6) is then twice blue (2, 3): one line.',
    },
    {
      show: k => {
        const b = board([200, 390], 80, [-1, 6], [0, 4]),
          P = b.P;
        b.grid(k);
        k.poly([P(0, 0), P(4, 1), P(2, 3)], { fill: k.pen.violet[1], stroke: k.pen.violet[0], hatch: true });
        k.text(P(4, 1)[0] + 12, P(4, 1)[1] - 6, '(4, 1)', { color: k.pen.blue[0] });
        k.text(P(2, 3)[0], P(2, 3)[1] - 34, '(2, 3)', { align: 'center', color: k.pen.green[0] });
        k.text(P(0, 0)[0] - 10, P(0, 0)[1] + 8, '(0, 0)', { align: 'right' });
      },
      reveal: k => {
        const b = board([200, 390], 80, [-1, 6], [0, 4]),
          P = b.P;
        k.poly([P(4, 1), P(6, 4), P(2, 3)], { fill: 'transparent', stroke: k.pen.violet[0], strokeStyle: 'dashed' });
      },
      ask: 'What is the area of this triangle?',
      answer: 5,
      near: {
        10: 'That is the whole tile. How much of it is the triangle?',
        14: 'You added the products. Take one away, then think about half.',
        7: 'You added the products, then halved. Take the second one away.',
      },
      hint: 'Two of these triangles make one tile.',
      why: 'The tile is $4\\cdot3-2\\cdot1=10$. The triangle is half of it: 5.',
    },
    {
      show: k => {
        k.math(270, 170, '\\det A=3', { size: 64 });
        k.math(690, 170, '\\det B=-2', { size: 64 });
        k.text(480, 310, 'A, then A again, then B', { size: 36, align: 'center', color: k.pen.violet[0] });
      },
      ask: 'Apply A twice, then B. What is the determinant of all three steps together?',
      answer: -18,
      near: {
        18: 'Right size. B turns the tile over once, so which sign?',
        4: 'You added. Each step multiplies the area.',
        '-12': 'A acts twice: 3 times 3, not 3 times 2.',
        '-6': 'You used A only once.',
      },
      hint: 'Follow one tile through all three steps.',
      why: '$3\\cdot3\\cdot(-2)=-18$: 18 times bigger and turned over once.',
    },
  ],

  recap:
    "The determinant is the [signed area|total length: Long arrows can still hold up a thin tile, like in the puzzle.|angle: Turning changes the angle, but length counts too.] of the tile. Sliding a tip along the other arrow's direction [keeps it|grows it: The piece that sticks out fills the gap exactly.]. A minus sign means the tile is [turned over|shrunk: Shrinking gives a number between 0 and 1.|moved back: The corner of the tile never leaves zero.].",
  next: ['Make a determinant of 12 in two different ways.', 'Ask: “What does this mean in 3D?”'],

  summary(d) {
    d.setup({
      message:
        'The determinant is the signed area of the tile that the two columns make: stretch grows it, slide keeps it, one line gives zero, turned over gives minus. It equals ad minus bc.',
      rules: { maxColors: 14 },
    });
    const v0 = d.pen.violet[0],
      panel = (x, y, u, v, title, sub, col = v0) => {
        const b = board([x, y], u, [0, 0], [0, 0]);
        b.tile(d, v);
        b.letter(d, v);
        b.arrows(d, v);
        return cx => {
          d.text(cx, 274, title, { align: 'center', size: 24, color: col });
          d.text(cx, 306, sub, { align: 'center', size: 18, color: d.c.mute });
        };
      };
    d.title('The determinant is a signed area', 40, 24);
    panel(50, 240, 54, M(3, 0, 0, 2), 'Stretch', '3 by 2: 6')(131);
    panel(262, 240, 54, M(3, 1.5, 0, 2), 'Slide', 'still 6')(383);
    {
      const b = board([570, 240], 54, [0, 0], [0, 0]);
      d.freeArrow([b.P(0, 0), b.P(3.2, 2)], { strokeColor: d.pen.green[0], strokeWidth: 4 });
      d.freeArrow([b.P(0, 0), b.P(1.6, 1)], { strokeColor: d.pen.blue[0], strokeWidth: 4 });
      d.text(656, 274, 'One line', { align: 'center', size: 24, color: v0 });
      d.text(656, 306, 'flat: 0', { align: 'center', size: 18, color: d.c.mute });
    }
    panel(772, 240, 54, M(0, 3, 2, 0), 'Turned over', 'mirrored: −6', d.pen.red[0])(853);
    // the still is drawn with the plain kit, which has no d.matrix
    d.matrix
      ? d.matrix(
          170,
          425,
          [
            ['a', 'c'],
            ['b', 'd'],
          ],
          { colors: [d.pen.blue[0], d.pen.green[0]], size: 34, gap: 66 },
        )
      : d.math(
          170,
          385,
          '\\begin{bmatrix}\\class{blue}{a}&\\class{green}{b}\\\\\\class{blue}{c}&\\class{green}{d}\\end{bmatrix}',
          { size: 34 },
        );
    d.math(420, 405, '\\det=\\class{blue}{a}\\class{green}{d}-\\class{green}{b}\\class{blue}{c}', { size: 40 });
    d.text(610, 395, 'size: how many times bigger\nsign: turned over or not', { size: 22 });
  },
};
