// node test.mjs   Good drawings pass, a bad one trips the rules, and 3D hides the right things.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { render as draw, launch, ready, elbow } from '../engine/draw.mjs';
import { Kit, measure } from '../engine/kit.mjs';
import { core } from '../engine/core.mjs';
import { TEX } from '../engine/stage.mjs';
import { compileTex } from '../engine/build.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xd-'));
let bad = 0;
const ok = (n, v) => {
  console.log(`${v ? 'ok  ' : 'FAIL'} ${n}`);
  if (!v) bad++;
};
TEX.compile = compileTex;
await ready();
await ready(true);
const browser = await launch(),
  render = (f, o) => draw(f, { browser, ...o }),
  list = fs.readdirSync(path.join(here, '../examples')).filter(f => /\.(mjs|mmd)$/.test(f)),
  done = []; // two at a time
await Promise.all(
  [0, 1].map(async () => {
    for (let f; (f = list.shift());) done.push([f, await render(path.join(here, '../examples', f), { out: tmp })]);
  }),
);
for (const [f, r] of done) {
  ok(`${f} passes`, !r.problems.length);
  if (r.problems.length) console.log(JSON.stringify(r.problems).slice(0, 1500));
  if (f.endsWith('.mmd'))
    ok(
      'mermaid gives real shapes, not one picture',
      r.out.filter(e => e.type === 'diamond').length === 2 && !r.out.some(e => e.type === 'image'),
    );
  if (f.startsWith('control'))
    ok(
      'arrows stay attached in the saved file',
      JSON.parse(fs.readFileSync(r.file + '.excalidraw', 'utf8')).elements.filter(e => e.startBinding && e.endBinding)
        .length === 6,
    );
}
fs.writeFileSync(
  path.join(tmp, 'broken.mjs'),
  `export default d => { d.box('a', 0, 0, 90, 40, 'This label is far too long'); d.box('b', 60, 20, 90, 60, 'B'); d.box('c', 300, 0, 90, 60, 'C'); d.box('e', 600, 0, 90, 60, 'E'); d.arrow('b', 'e', { sides: ['right', 'left'] }); d.text(320, 200, 'pale', { color: '#cccccc' }); d.text(330, 205, 'on top'); d.text(0, 300, 'tiny', { size: 8 }); d.line([[300, 215], [420, 215]]); d.freeArrow([[0, 400], [100, 500]]); d.freeArrow([[0, 500], [100, 400]]); d.scene3({ at: [800, 400] }, s => { s.box(0, 0, 0, 50, 50, 50); s.box(20, 20, 20, 10, 10, 10, { name: 'inner', label: 'Inner' }); }); }`,
);
const got = new Set((await render(path.join(tmp, 'broken.mjs'), { out: tmp })).problems.map(p => p.rule));
for (const r of [
  'no-message',
  'box-grew',
  'shape-overlap',
  'arrow-through',
  'contrast',
  'text-overlap',
  'text-too-small',
  'text-on-line',
  'arrows-cross',
  '3d-hidden',
])
  ok(`broken drawing trips ${r}`, got.has(r));
const scene = (o, fn) => {
    const d = new Kit();
    d.setup({ message: 'm' });
    return [d.scene3({ at: [300, 300], ...o }, fn), d];
  },
  seen = (s, x, y, z) => {
    const [a, b] = s.p(x, y, z),
      i = core.labels(s.W * s.H)[Math.floor((b - s.oy) * s.S) * s.W + Math.floor((a - s.ox) * s.S)];
    return i < 0 ? null : s.info[i].part.name;
  };
for (const yaw of [30, -30, 150]) {
  const [s] = scene({ yaw }, s => {
      s.box(0, 0, 0, 50, 50, 50, { name: 'a' });
      s.box(0, 60, 0, 50, 50, 50, { name: 'b' });
    }),
    turned = Math.abs(yaw) > 90;
  ok(
    `yaw ${yaw}: the nearer box hides the farther one`,
    seen(s, 25, turned ? 110 : 0, 25) === (turned ? 'b' : 'a') &&
      seen(s, 25, turned ? 50 : 60, 25) !== (turned ? 'a' : 'b'),
  );
}
{
  const [s] = scene({}, s => {
    s.rod([-60, 0, 0], [60, 0, 0], 8, { name: 'x' });
    s.rod([0, 0, -60], [0, 0, 60], 8, { name: 'z' });
  });
  ok('two bars may pass through each other', seen(s, 50, -8, 0) === 'x' && seen(s, 0, -8, 50) === 'z');
}
{
  const [s] = scene({ cut: [0, -1, 0, 0] }, s => {
    s.cyl('z', [0, 0], 40, 0, 60, { name: 'shell', bore: 30 });
    s.ball(0, 0, 30, 12, { name: 'core', cut: false });
  });
  ok('a cutaway shows what is inside', seen(s, 0, -12, 30) === 'core');
}
{
  const [, d] = scene({ yaw: 0, pitch: 18 }, s => {
      s.cyl('z', [0, 0], 30, 0, 40, { name: 'can' });
    }),
    P = d.els.filter(e => e.type === 'line' && !e.closed && e.points).map(e => e.points),
    all = P.flat(),
    [x0, x1, y1] = [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[0])), Math.max(...all.map(p => p[1]))],
    a = (x1 - x0) / 2,
    b = a * Math.sin(Math.PI / 10),
    off = (x, y) =>
      Math.min(
        ...P.flatMap(p =>
          p.slice(1).map((r, i) => {
            const q = p[i],
              u = [r[0] - q[0], r[1] - q[1]],
              t = Math.max(0, Math.min(1, ((x - q[0]) * u[0] + (y - q[1]) * u[1]) / (u[0] ** 2 + u[1] ** 2 || 1)));
            return Math.hypot(x - q[0] - t * u[0], y - q[1] - t * u[1]);
          }),
        ),
      );
  const worst = Math.max(
    ...Array.from({ length: 35 }, (_, i) => {
      const t = ((i + 1) * 5 * Math.PI) / 180;
      return off(x0 + a + a * Math.cos(t), y1 - b + b * Math.sin(t));
    }),
  );
  ok('a round edge is drawn round, also at its tight ends', worst < 1.6);
  if (process.env.DEBUG) console.log(worst);
}
const M = await import('node:module');
if (M.registerHooks) {
  const { RT } = await import('../engine/draw.mjs'),
    { pathToFileURL } = await import('node:url');
  M.registerHooks({
    resolve(s, c, next) {
      return next(
        s,
        s === 'roughjs' || s.startsWith('roughjs/')
          ? { ...c, parentURL: pathToFileURL(path.join(RT, 'x.js')).href }
          : c,
      );
    },
  }); // the painter's one package lives with the other downloads
  const { drawing } = await import('../engine/paint.mjs'),
    d = new Kit();
  d.setup({ message: 'm' });
  d.card('a', 100, 100, 240, 80, 'On color', '', { fill: 'yellow' });
  d.text(100, 300, 'On the page');
  const svg = drawing(d.shown(), 'light'),
    edge = w => svg.match(new RegExp(`stroke="(#\\w+)"[^>]*>${w}<`))?.[1];
  ok(
    'words are edged in the color behind them, not the page',
    edge('On color') === d.els[0].backgroundColor && edge('On the page') === d.c.bg,
  );
}
for (const [say, body, want] of [
  [
    'an equation a little off center is sent back',
    "d.box('b', 60, 200, 120, 80, ''); d.math(120, 222, 'k', { on: ['b'] });",
    'off-center',
  ],
  [
    'an equation put in a box by id is centered',
    "d.box('b', 60, 200, 120, 80, ''); d.math('b', 'k'); d.ellipse('s', 300, 215, 50, 50, ''); d.math('s', '\\\\Sigma'); d.box('f', 460, 200, 120, 80, ''); d.math('f', '\\\\frac{1}{s}');",
    null,
  ],
  [
    'words in a corner on purpose are left alone',
    "d.box('b', 60, 200, 300, 160, ''); d.text(72, 208, 'corner', { on: ['b'] });",
    null,
  ],
  [
    'a box slightly out of its row is sent back',
    "d.box('a', 60, 200, 120, 80, 'a'); d.box('b', 300, 204, 120, 80, 'b');",
    'misaligned',
  ],
  [
    'a slightly uneven gap in a row is sent back',
    "d.box('a', 60, 200, 120, 80, 'a'); d.box('b', 240, 200, 120, 80, 'b'); d.box('c', 425, 200, 120, 80, 'c');",
    'misaligned',
  ],
  [
    'a tidy row passes',
    "d.box('a', 60, 200, 120, 80, 'a'); d.box('b', 240, 200, 120, 80, 'b'); d.box('c', 420, 200, 120, 80, 'c');",
    null,
  ],
]) {
  fs.writeFileSync(
    path.join(tmp, 'line.mjs'),
    `export default d => { d.setup({ message: 'm' }); d.title('PIDF'); ${body} };`,
  );
  const got = (await render(path.join(tmp, 'line.mjs'), { out: tmp })).problems
    .map(p => p.rule)
    .filter(r => ['off-center', 'misaligned'].includes(r));
  ok(say, want ? got.includes(want) : !got.length);
}
for (const [say, make, want] of [
  ['boxes with only words are sent back', (d, n, i) => d.box(n, 40 + i * 300, 200, 220, 80, n), true],
  ['cards find their own pictures', (d, n, i) => d.card(n, 40 + i * 300, 200, 220, 80, n), false],
  [
    'a control diagram may use only words and symbols',
    (d, n, i) => {
      d.box(n, 40 + i * 300, 200, 220, 80, n);
      if (!i) d.text(40, 400, 'PIDF, with feedforward');
    },
    false,
  ],
]) {
  fs.writeFileSync(
    path.join(tmp, 'rack.mjs'),
    `export default d => { d.setup({ message: 'm' }); d.title('A rack'); (${make})(d, 'Database', 0); (${make})(d, 'Web server', 1); (${make})(d, 'Neon', 2); };`,
  );
  ok(
    say,
    (await render(path.join(tmp, 'rack.mjs'), { out: tmp })).problems.some(p => p.rule === 'words-only') === want,
  );
}
{
  const { LOGOS } = await import('../engine/logos.mjs'),
    size = Object.keys(LOGOS).filter(n => {
      const d = new Kit();
      d.logo(n, 100, 100, 40);
      const P = d.els.flatMap(e => e.points),
        w = i => Math.max(...P.map(p => p[i])) - Math.min(...P.map(p => p[i]));
      return !(Math.abs(Math.max(w(0), w(1)) - 40) < 0.5);
    });
  ok('every logo fills its size' + (size.length ? `: not ${size}` : ''), !size.length);
}
{
  const { KINDS, parse } = await import('../engine/parts.mjs'),
    empty = Object.keys(KINDS).filter(k => {
      const d = new Kit();
      d.setup({ message: 'm' });
      d.machine(`One part\nshaft\n${k} flip "It"\nbearing`);
      return !d.els.some(e => e.type === 'text' && e.text === 'It');
    });
  ok('every ready-made part draws, and gets its label' + (empty.length ? `: not ${empty}` : ''), !empty.length);
  let said = '';
  try {
    parse('x\nimpelr');
  } catch (e) {
    said = e.message;
  }
  ok('a misspelled part names the right one', /Did you mean impeller/.test(said));
}
{
  const [, d] = scene({}, s => {
      s.box(0, 0, 0, 100, 60, 60, { name: 'wall' });
      s.line([
        [-40, 30, 30],
        [140, 30, 30],
      ]);
    }),
    L = d.els.filter(e => e.type === 'line' && !e.closed && e.roughness === 0.6);
  ok('a line is cut where a solid hides it', L.length === 2);
}
for (const axis of ['x', 'y', 'z']) {
  const [, d] = scene({ yaw: 28, pitch: 18, scale: 1.5 }, s => s.spin([0, 0, 0], axis, 30, 20, 160)),
    p = d.els.find(e => e.type === 'arrow').points,
    q = p.at(-2),
    e = p.at(-1);
  ok(`a turning arrow around ${axis} keeps its head`, p.length === 3 || Math.hypot(e[0] - q[0], e[1] - q[1]) >= 36);
}
{
  const inside = (p, P) =>
    P.reduce((c, [x, y], i) => {
      const [u, v] = P[(i + 1) % P.length];
      return y > p[1] !== v > p[1] && p[0] < ((u - x) * (p[1] - y)) / (v - y) + x ? !c : c;
    }, false);
  let clash = 0;
  for (const [ang, A, B, turn] of [
    [0, 20, 9, 0],
    [37, 31, 12, 5],
    [-100, 14, 60, 11],
    [165, 72, 12, 0],
  ]) {
    const [s] = scene({}, s => {
      s.gear('z', [3, -2], A, 2, 0, 5, { name: 'g', turn });
      s.mesh('g', ang, B, 0, 5, { name: 'h' });
    });
    const O = n => s.faces.find(f => f.part.name === n).loops[0],
      g = O('g'),
      h = O('h');
    clash += g.filter(p => inside(p, h)).length + h.filter(p => inside(p, g)).length;
  }
  ok('meshed gears never cut into each other', clash === 0);
}
{
  const [s] = scene({}, s =>
    s.in({ at: [0, 0, 10], rot: ['y', 90] }, () => {
      const p = s.w(0, 0, 20);
      ok('joints nest: a turned frame moves its points', Math.hypot(p[0] - 20, p[1], p[2] - 10) < 1e-9);
      s.ball(0, 0, 0, 5);
    }),
  );
}
{
  const [, d] = scene({}, s => {
      for (let i = 0; i < 8; i++)
        s.ball(i * 12, 0, (i % 3) * 12, 5, { name: 'p' + i, label: 'Part ' + i, note: 'what it does' });
    }),
    T = d.els.filter(e => e.type === 'text'),
    b = T.map(t => {
      const w = measure(t.text, t.fontSize),
        x = t._align === 'right' ? t.x - w : t.x;
      return [x, t.y, x + w, t.y + t.fontSize * 1.25];
    });
  ok(
    'labels never overlap',
    b.every((p, i) =>
      b.every((q, j) => i >= j || p[2] <= q[0] || q[2] <= p[0] || p[3] <= q[1] + 0.1 || q[3] <= p[1] + 0.1),
    ),
  );
}
{
  // turning: the kept solids draw the same as a fresh drawing, and nothing moves that should stay
  const { sketch, hold, valuesOf } = await import('../engine/live.mjs');
  for (const e of ['saddle', 'robot-arm', 'jet-engine']) {
    const m = await import(`../examples/${e}.mjs`),
      v = valuesOf(m.vars),
      h = hold(m.default, m.vars, 'light'),
      kept = [],
      at = (yaw, o) => sketch(m.default, 'light', v, { ...h, yaw, ...o });
    at(0, { kept });
    const a = at(40, { kept }),
      b = at(40),
      s = d => JSON.stringify(d.els);
    ok(`${e} turns: kept solids draw the same as new ones`, s(a) === s(b));
    const T = d =>
      d.els
        .filter(q => q.type === 'text')
        .map(q => q.text)
        .sort()
        .join();
    ok(`${e} turns: every word stays`, T(at(0)) === T(a));
  }
}
{
  // an outline against the empty page has no gaps: its strokes, end to end, are as long as the shape's edge
  const [, d] = scene({ yaw: 24, pitch: 16 }, s =>
      s.lathe(
        [
          [80, -52],
          [98, -50],
          [104, 40],
          [84, 140],
          [82, 40],
          [78, -25],
          [80, -52],
        ],
        { axis: 'x', name: 'pod' },
      ),
    ),
    L = d.els.filter(e => e.type === 'line' && !e.backgroundColor?.startsWith('#') && e.strokeWidth === 2),
    P = L.flatMap(e => e.points),
    R = d.els.filter(e => e.type === 'line' && e.backgroundColor?.startsWith('#')).flatMap(e => e.points),
    x0 = Math.min(...R.map(q => q[0])),
    x1 = Math.max(...R.map(q => q[0]));
  ok(
    'an outline reaches every side of its shape',
    Math.abs(Math.min(...P.map(q => q[0])) - x0) < 4 && Math.abs(Math.max(...P.map(q => q[0])) - x1) < 4,
  );
}
{
  const { ICONS, PROPS } = await import('../engine/props.mjs'),
    N = Object.keys(ICONS),
    r = await render(
      d => {
        d.setup({ message: 'm', rules: { maxColors: 20 } });
        N.forEach((n, i) => {
          const x = 80 + (i % 8) * 120,
            y = 80 + Math.floor(i / 8) * 130;
          d.icon(n, x, y, 70);
          d.text(x, y + 44, n, { size: 18, align: 'center' });
        });
        Object.keys(PROPS).forEach((n, i) => d.scene3({ fit: [40 + i * 250, 480, 200, 200] }, s => s.prop(n)));
      },
      { out: tmp, name: 'props' },
    );
  r.problems.forEach(p => console.log('  ', p.msg));
  ok('every icon and prop draws clean', !r.problems.length);
}
{
  const d = new Kit();
  d.setup({ message: 'm' });
  d.sequence(
    ['A', { id: 'b', name: 'B' }, 'C'],
    [
      { phase: 'One', note: 'a note' },
      ['A', 'b', 'hello'],
      ['b', 'C', 'a much longer line of words than there is room for here'],
      ['C', 'A', 'back', { dash: true }],
      { at: 'C', text: 'thinks' },
      ['b', 'b', 'waits'],
    ],
  );
  const r = await render(
    o =>
      Object.assign(o, { els: [], by: {} }) &&
      (o.setup({ message: 'm' }),
      o.sequence(
        ['A', { id: 'b', name: 'B' }, 'C'],
        [
          { phase: 'One', note: 'a note' },
          ['A', 'b', 'hello'],
          ['b', 'C', 'a much longer line of words than there is room for here'],
          ['C', 'A', 'back', { dash: true }],
          { at: 'C', text: 'thinks' },
          ['b', 'b', 'waits'],
        ],
      )),
    { out: tmp, name: 'seq' },
  );
  r.problems.forEach(p => console.log('  ', p.msg));
  ok('a sequence lays itself out', !r.problems.length);
  let e = '';
  try {
    d.sequence(['A'], [['A', 'Z', 'x']]);
  } catch (x) {
    e = x.message;
  }
  ok('a wrong name says who there is', e.includes('"Z"') || e.includes('called'));
}
{
  const r = await render(
      d => {
        d.setup({ message: 'm' });
        const p = [100, 300],
          q = [700, 160];
        d.freeArrow([p, q]);
        d.text(0, 0, 'words along the line', { along: [p, q] });
      },
      { out: tmp, name: 'along' },
    ),
    s = await render(
      d => {
        d.setup({ message: 'm' });
        const p = [100, 300],
          q = [700, 160];
        d.freeArrow([p, q]);
        d.text(400, 218, 'words on the line', { align: 'center', angle: -0.23 });
      },
      { out: tmp, name: 'on' },
    );
  ok(
    'tilted words beside a line pass, on it they fail',
    !r.problems.length && s.problems.some(p => p.rule === 'arrow-through'),
  );
}
{
  const r = await render(path.join(here, '../examples/debug-flow.mmd'), { out: tmp, theme: 'dark', name: 'dark' });
  ok(
    'a flowchart redrawn dark keeps readable words',
    !r.problems.length && r.out.some(e => e.type === 'diamond' && e.backgroundColor === '#3a3358'),
  );
}
{
  const eq = d => {
      d.setup({ message: 'm' });
      d.math(100, 100, '\\class{blue}{a} + b');
      d.line([
        [60, 112],
        [140, 112],
      ]);
    },
    r = await render(eq, { out: tmp, name: 'eq' });
  ok(
    'a line through an equation is caught',
    r.problems.some(p => p.rule === 'text-on-line'),
  );
  const svg = Buffer.from(
    JSON.parse(fs.readFileSync(r.file + '.excalidraw', 'utf8')).files.math1.dataURL.split(',')[1],
    'base64',
  ).toString();
  ok('a marked term takes its color', svg.includes('fill="#1864ab"'));
}
{
  // a point label with a part follows that part when turning hides the point
  const { sketch, hold } = await import('../engine/live.mjs'),
    fn = part => d => {
      d.setup({ message: 'm' });
      d.scene3({ yaw: 0, pitch: 10 }, s => {
        s.box(0, 0, 0, 40, 40, 40, { name: 'cube' });
        s.label([20, 0, 20], 'Cube', { part });
      });
    },
    dashed = part => {
      const f = fn(part),
        h = hold(f, {}, 'light'),
        at = yaw =>
          sketch(f, 'light', {}, { ...h, yaw }).els.filter(q => q.leader && q.strokeStyle === 'dashed').length;
      return [at(0), at(180)].join();
    };
  ok('a point label falls back to its part', dashed('cube') === '0,0' && dashed() === '0,1');
}
{
  // a bad number says which solid, instead of leaving the page blank
  const at = (at, h = 40) =>
      scene({}, s => {
        s.box(-50, -50, 0, 100, 100, 10, { name: 'base' });
        s.lathe(
          [
            [0, 0],
            [30, 0],
            [8, h],
            [0, h],
          ],
          { at, name: 'cone' },
        );
      }),
    els = r => JSON.stringify(r[1].els);
  let e = '';
  try {
    at([0, 0, 0], NaN);
  } catch (x) {
    e = x.message;
  }
  ok('a lathe takes a two-number center, as cyl does', els(at([5, 6])) === els(at([5, 6, 0])));
  ok('a bad number names its solid', e.includes('"cone"'));
}
{
  // the reader walks around it: a label on a part's side follows that part behind
  const { sketch, hold } = await import('../engine/live.mjs'),
    fn = d => {
      d.setup({ message: 'm' });
      d.scene3({ yaw: 0, pitch: 10 }, s => {
        s.box(-40, 0, 0, 20, 20, 20, { name: 'a', label: 'West', side: 'left' });
        s.box(40, 0, 0, 20, 20, 20, { name: 'b', label: 'East', side: 'right' });
      });
    },
    held = hold(fn, {}, 'light'),
    at = yaw => {
      const e = sketch(fn, 'light', {}, { ...held, yaw }).els,
        x = w => e.find(q => q.text === w).x;
      return x('West') < x('East');
    };
  ok('labels trade sides when seen from behind', at(0) && !at(180) && at(360));
  const f2 = d => {
      d.setup({ message: 'm' });
      d.scene3({ yaw: 0, pitch: 10 }, s => {
        s.box(0, 0, 0, 90, 90, 60, { name: 'wall', label: 'Wall' });
        s.box(20, -10, 20, 20, 10, 20, { name: 'knob', label: 'Knob' });
        s.label([70, 0, 15], 'Point');
      });
    },
    h2 = hold(f2, {}, 'light'),
    look = yaw => {
      const E = sketch(f2, 'light', {}, { ...h2, yaw }).els;
      return [
        E.filter(q => q.leader && q.strokeStyle === 'dashed').length,
        E.filter(q => q.type === 'text')
          .map(q => q.strokeColor)
          .sort()
          .join(),
      ];
    },
    [front, back, again] = [0, 180, 360].map(look);
  ok('a part out of sight gets a dashed line', front[0] === 0 && back[0] === 2 && again[0] === 0);
  ok('its name keeps its color', back[1] === front[1]);
}
await (await import('./edit.mjs')).default(ok, tmp);
(await import('./slips.mjs')).default(ok);
await (await import('./safe.mjs')).default(ok, tmp);
await (await import('./page.mjs')).default(ok, tmp, browser);
ok('elbow turns once between perpendicular sides', elbow([0, 0], 'right', [50, 80], 'top').length === 1);
ok('elbow is straight when lined up', !elbow([0, 0], 'right', [50, 0], 'left').length);
await browser.close();
fs.rmSync(tmp, { recursive: true });
process.exit(bad ? 1 : 0);
