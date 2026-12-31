// Ready-made machine parts, one per line, laid out along one axis: d.machine(text), or `build` on the command line.
//   Title | cut up b8            flags: cut = assembled and sliced open (default: pulled apart), up = first part on top, b8 = shaft radius
//   kind color r40 w10 n18 flip "Label" - what it does      everything after the kind is optional; flip faces it the other way
//   +kind ...                    around the part before it, instead of after it
//   > Head: words                a note under the picture
import { circle, spokes, roundRect } from './kit.mjs';
const O = [0, 0],
  X = { axis: 'x' },
  RAD = Math.PI / 180,
  COLORS = /^(blue|red|green|yellow|violet|gray|ink)$/;
const spin = (s, n, f) => s.around(n, 'x', f),
  hole = (n, R, r) =>
    Array.from({ length: n }, (_, i) =>
      circle(r, 14, R * Math.cos((2 * Math.PI * (i + 0.5)) / n), R * Math.sin((2 * Math.PI * (i + 0.5)) / n)),
    );
/** A flowing profile through a few points. */
const flow = P =>
  P.slice(1).flatMap((c, i) => {
    const b = P[i],
      a = P[i - 1] || b,
      d = P[i + 2] || c;
    return Array.from({ length: 6 }, (_, k) => {
      const t = (k + 1) / 6;
      return [0, 1].map(
        j =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3),
      );
    });
  });
/** Twisted blades from radius r1 to r2, centered on x = at, chord c. */
const blades = (s, n, at, r1, r2, c, o, t0 = 25, t1 = 60) =>
  spin(s, n, () =>
    s.surf(
      (u, w) => {
        const a = (t0 + (t1 - t0) * u) * RAD,
          k = c * (0.8 + 0.3 * u);
        return [at + w * k * Math.cos(a), w * k * Math.sin(a), r1 + (r2 - r1) * u];
      },
      { u: [0, 1, 5], v: [-1, 1, 2], ...o },
    ),
  );
const stages = (s, o, a, r0, r1, r2 = r1) => {
  const k = o.k,
    p = o.w / k;
  s.lathe(
    [
      [o.b, 0],
      [r0, 0],
      [r1, o.w],
      [o.b, o.w],
      [o.b, 0],
    ],
    { ...X, ...a },
  );
  for (let i = 0; i < k; i++) {
    const f = (i + 0.5) / k,
      h = r0 + (r1 - r0) * f;
    blades(s, o.n, p * (i + 0.5), h - 1, o.r + (r2 - o.r) * f, p * 0.27, a, 30, 42);
  }
};
// kind: [color, radius and width in shaft radii, count, draw(s, { r, w, n, b, k }, look)]. A part is drawn from x = 0 to x = w. `solid` parts end the shaft.
export const KINDS = {
  bearing: [
    'gray',
    1.9,
    0.9,
    0,
    (s, o, a) => s.bearing('x', O, o.b, o.r, 0, o.w, { ...a, ...(o.n ? { n: o.n } : {}), balls: 'red' }),
  ],
  hub: [
    'blue',
    3.6,
    7.5,
    16,
    (s, o, a) => {
      const { r, w } = o,
        t = r * 0.09,
        m = r * 0.5;
      s.lathe(
        [
          [m * 0.75, 0],
          [m * 1.15, 0],
          [m * 1.15, w * 0.1],
          [m * 0.95, w * 0.2],
          [m * 0.85, w * 0.5],
          [m * 0.95, w * 0.8],
          [m * 1.15, w * 0.9],
          [m * 1.15, w],
          [m * 0.75, w],
          [m * 0.75, 0],
        ],
        { ...X, ...a },
      );
      for (const x of [w * 0.1, w * 0.9 - t])
        s.cyl('x', O, r, x, x + t, { ...a, bore: m, holes: hole(o.n, r * 0.86, r * 0.05) });
    },
  ],
  freehub: [
    'yellow',
    2.1,
    4.6,
    9,
    (s, o, a) => {
      const { r, w } = o;
      s.cyl('x', O, r * 1.18, 0, w * 0.1, { ...a, bore: r * 0.6 });
      s.cyl('x', O, r, w * 0.1, w, { ...a, bore: r * 0.6 });
      spin(s, o.n, () => s.box(w * 0.1, -r * 0.12, r * 0.96, w * 0.9, r * 0.24, r * 0.16, a));
    },
  ],
  cap: [
    'gray',
    1.6,
    1.6,
    0,
    (s, o, a) =>
      s.lathe(
        [
          [o.r * 0.5, 0],
          [o.r, 0],
          [o.r, o.w * 0.4],
          [o.r * 0.75, o.w * 0.4],
          [o.r * 0.7, o.w],
          [o.r * 0.5, o.w],
          [o.r * 0.5, 0],
        ],
        { ...X, ...a },
      ),
    1,
  ],
  cone: [
    'gray',
    2.4,
    4,
    0,
    (s, o, a) =>
      s.lathe(
        [
          [0, 0],
          ...flow([
            [0, 0],
            [o.r * 0.4, o.w * 0.1],
            [o.r * 0.72, o.w * 0.4],
            [o.r * 0.92, o.w * 0.72],
            [o.r, o.w],
          ]),
          [0, o.w],
        ],
        { ...X, ...a },
      ),
    1,
  ],
  tail: [
    'gray',
    2.4,
    5,
    0,
    (s, o, a) =>
      s.lathe(
        [
          [0, 0],
          [o.r, 0],
          ...flow([
            [o.r, 0],
            [o.r * 0.8, o.w * 0.45],
            [o.r * 0.3, o.w * 0.9],
            [0, o.w],
          ]),
        ],
        { ...X, ...a },
      ),
    1,
  ],
  fan: [
    'blue',
    8,
    2.6,
    18,
    (s, o, a) => {
      const h = o.r * 0.28;
      s.lathe(
        [
          [o.b, 0],
          [h, 0],
          [h * 1.1, o.w],
          [o.b, o.w],
          [o.b, 0],
        ],
        { ...X, ...a },
      );
      blades(s, o.n, o.w / 2, h * 0.95, o.r, o.r * 0.15, a);
    },
  ],
  compressor: ['yellow', 5, 8, 26, (s, o, a) => stages(s, { k: 5, ...o }, a, o.r * 0.5, o.r * 0.66, o.r * 0.8)],
  turbine: ['yellow', 5, 4, 24, (s, o, a) => stages(s, { k: 2, ...o }, a, o.r * 0.58, o.r * 0.58, o.r * 1.08)],
  combustor: [
    'red',
    4.4,
    5,
    12,
    (s, o, a) => {
      const { r, w } = o;
      s.lathe(
        [
          [r * 0.8, 0],
          ...flow([
            [r * 0.8, 0],
            [r * 0.97, w * 0.2],
            [r, w * 0.48],
            [r * 0.97, w * 0.75],
            [r * 0.85, w],
          ]),
          [r * 0.78, w],
          [r * 0.92, w * 0.73],
          [r * 0.92, w * 0.24],
          [r * 0.72, w * 0.06],
          [r * 0.56, w * 0.24],
          [r * 0.56, w * 0.73],
          [r * 0.66, w],
          [r * 0.6, w],
          [r * 0.48, w * 0.75],
          [r * 0.48, w * 0.2],
          [r * 0.64, 0],
          [r * 0.8, 0],
        ],
        { ...X, ...a },
      );
      spin(s, o.n, () => s.cyl('z', [w * 0.45, 0], r * 0.08, r * 0.98, r * 1.02, { ...a, fill: 'ink' }));
    },
  ],
  impeller: [
    'blue',
    4.6,
    5,
    10,
    (s, o, a) => {
      const { r, w, b } = o,
        X0 = r * 0.12,
        h = f => b + (r * 0.9 - b) * (1 - f) ** 2.4;
      s.lathe(
        [
          [b, 0],
          [r, 0],
          [r, X0 * 0.7],
          ...Array.from({ length: 7 }, (_, i) => [h(i / 6) + b * 0.3, X0 + ((w - X0) * i) / 6]),
          [b, w],
          [b, 0],
        ],
        { ...X, ...a },
      );
      spin(s, o.n, () =>
        s.surf(
          (u, v) => {
            const f = 1 - u,
              r0 = h(f) + b * 0.3,
              tip = Math.max(r0, r * (0.62 + 0.38 * u ** 2)),
              q = r0 + (tip - r0) * v,
              t = 0.9 * u * u + 0.25 * f * f;
            return [X0 + (w * 0.94 - X0) * (f * (1 - 0.25 * v * u) + v * u * 0.12), q * Math.sin(t), q * Math.cos(t)];
          },
          { u: [0, 1, 8], v: [0, 1, 3], ...a },
        ),
      );
    },
  ],
  nozzle: [
    'gray',
    4.4,
    5,
    0,
    (s, o, a) =>
      s.lathe(
        [
          [o.r * 0.92, 0],
          [o.r, 0],
          ...flow([
            [o.r, 0],
            [o.r * 0.94, o.w * 0.5],
            [o.r * 0.72, o.w],
          ]),
          [o.r * 0.67, o.w],
          ...flow([
            [o.r * 0.67, o.w],
            [o.r * 0.87, o.w * 0.48],
            [o.r * 0.92, 0],
          ]),
        ],
        { ...X, ...a },
      ),
  ],
  pod: [
    'gray',
    9.4,
    14,
    0,
    (s, o, a) => {
      const { r, w } = o;
      s.lathe(
        [
          [r * 0.86, w * 0.05],
          [r * 0.92, 0],
          [r, w * 0.1],
          [r * 1.02, w * 0.4],
          [r * 0.96, w * 0.75],
          [r * 0.84, w],
          [r * 0.82, w],
          [r * 0.86, w * 0.7],
          [r * 0.88, w * 0.3],
          [r * 0.86, w * 0.05],
        ],
        { ...X, ...a },
      );
    },
  ],
  gear: [
    'blue',
    5,
    2,
    24,
    (s, o, a) =>
      s.gear('x', O, o.n, (2 * o.r) / o.n, 0, o.w, {
        ...a,
        bore: o.b,
        holes: o.r > 4 * o.b ? spokes(O, o.b * 2.1, o.r * 0.74, 5, o.r * 0.16) : [],
      }),
  ],
  ring: ['gray', 5, 2, 48, (s, o, a) => s.gear('x', O, o.n, (2 * o.r) / o.n, 0, o.w, { ...a, ring: o.r * 1.22 })],
  disc: [
    'gray',
    5,
    0.6,
    6,
    (s, o, a) => s.cyl('x', O, o.r, 0, o.w, { ...a, bore: o.b, holes: hole(o.n, o.r * 0.7, o.r * 0.1) }),
  ],
  spring: [
    'green',
    2.2,
    5,
    6,
    (s, o, a) =>
      s.tube(
        Array.from({ length: o.n * 20 + 1 }, (_, i) => {
          const t = (i / 20) * 2 * Math.PI;
          return [(o.w * i) / (o.n * 20), o.r * Math.cos(t), o.r * Math.sin(t)];
        }),
        o.r * 0.13,
        { n: 8, ...a },
      ),
  ],
  bolts: [
    'gray',
    4,
    3,
    6,
    (s, o, a) => spin(s, o.n, () => s.bolt([o.w, 0, o.r * 0.8], [0, 0, o.r * 0.8], o.r * 0.06, a)),
  ],
  housing: [
    'gray',
    5,
    5,
    4,
    (s, o, a) => {
      const r = o.r,
        sq = (k, q) => roundRect(-r * k, -r * k, 2 * r * k, 2 * r * k, r * q);
      s.prism(sq(1, 0.25), 'x', 0, o.w * 0.85, {
        ...a,
        holes: [
          circle(r * 0.84, 48),
          ...[-1, 1].flatMap(y => [-1, 1].map(z => circle(r * 0.07, 14, y * r * 0.82, z * r * 0.82))),
        ],
      });
      s.prism(sq(1, 0.25), 'x', o.w * 0.85, o.w, { ...a, holes: [circle(o.b * 1.3, 32)] });
    },
  ],
  // A piston engine, first part on top
  head: [
    'gray',
    5,
    4,
    5,
    (s, o, a) => {
      const { r, w } = o,
        h = w / (o.n * 2);
      s.prism(roundRect(-r * 1.05, -r * 1.05, 2.1 * r, 2.1 * r, r * 0.2), 'x', w - h * 2, w, a);
      for (let i = 0; i < o.n - 1; i++) {
        s.box(i * h * 2, -r, -r, h, 2 * r, 2 * r, a);
        s.box(i * h * 2 + h, -r * 0.8, -r * 0.8, h, 1.6 * r, 1.6 * r, a);
      }
      s.cyl('x', O, r * 0.16, -w * 0.28, 0, { name: a.name, plain: true });
      s.cyl('x', O, r * 0.07, -w * 0.5, -w * 0.28, { name: a.name });
    },
    1,
  ],
  gasket: [
    'red',
    4.6,
    0.3,
    4,
    (s, o, a) =>
      s.prism(roundRect(-o.r, -o.r, 2 * o.r, 2 * o.r, o.r * 0.25), 'x', 0, o.w, {
        ...a,
        holes: [
          circle(o.r * 0.72, 48),
          ...[-1, 1].flatMap(y => [-1, 1].map(z => circle(o.r * 0.08, 14, y * o.r * 0.8, z * o.r * 0.8))),
        ],
      }),
    1,
  ],
  cylinder: [
    'gray',
    4.6,
    9,
    9,
    (s, o, a) => {
      const { r, w } = o,
        p = w / o.n;
      s.cyl('x', O, r * 0.84, 0, w, { ...a, bore: r * 0.72 });
      for (let i = 0; i < o.n; i++) s.cyl('x', O, r, p * i, p * (i + 0.45), { ...a, bore: r * 0.84 });
    },
    1,
  ],
  piston: [
    'blue',
    3.3,
    5,
    3,
    (s, o, a) => {
      const { r, w } = o,
        g = w * 0.06,
        P = [
          [0, 0],
          [r * 0.97, 0],
          [r, g * 0.5],
        ];
      for (let i = 0; i < o.n; i++) {
        const x = g * (1.2 + 2 * i);
        P.push([r, x], [r * 0.93, x], [r * 0.93, x + g], [r, x + g]);
      }
      s.lathe([...P, [r, w], [r * 0.84, w], [r * 0.84, w * 0.5], [0, w * 0.5]], { ...X, ...a });
      s.cyl('y', [w * 0.68, 0], r * 0.24, -r * 1.03, r * 1.03, { ...a, fill: 'gray', name: 'pin' });
    },
    1,
  ],
  rod: [
    'yellow',
    2.2,
    10,
    0,
    (s, o, a) => {
      const { r, w } = o,
        q = r * 0.55,
        A = [q, 0],
        B = [w - r, 0],
        T = r * 0.3;
      s.cyl('y', A, q, -T, T, { ...a, bore: q * 0.6 });
      s.cyl('y', B, r, -T, T, { ...a, bore: r * 0.62 });
      s.prism(
        [
          [q * 1.7, -q * 0.5],
          [w - 1.85 * r, -r * 0.6],
          [w - 1.85 * r, r * 0.6],
          [q * 1.7, q * 0.5],
        ],
        'y',
        -T * 0.6,
        T * 0.6,
        a,
      );
      for (const z of [-1, 1])
        s.bolt([w - r * 0.4, 0, z * r * 1.0], [w - r * 1.7, 0, z * r * 1.0], r * 0.13, {
          ...a,
          fill: 'gray',
          name: 'rod bolts',
        });
    },
    1,
  ],
  crank: [
    'red',
    4.4,
    9,
    0,
    (s, o, a) => {
      // two webs with a counterweight, the pin the rod holds between them, and the shaft it turns on
      const { r, w } = o,
        k = w / 2,
        P = [k * 0.3, 0],
        M = [k * 1.05, 0],
        t = r * 0.2,
        g = r * 0.34,
        R = w - M[0],
        c = k * 0.3,
        up = i => Math.PI / 2 + i,
        web = [
          ...Array.from({ length: 25 }, (_, i) => {
            const q = up((Math.PI * i) / 24);
            return [P[0] + c * Math.cos(q), c * Math.sin(q)];
          }),
          ...Array.from({ length: 33 }, (_, i) => {
            const q = -1.25 + (2.5 * i) / 32;
            return [M[0] + R * Math.cos(q), R * Math.sin(q)];
          }),
        ];
      for (const q of [-1, 1]) {
        const [y0, y1] = q < 0 ? [-g - t, -g] : [g, g + t];
        s.prism(web, 'y', y0, y1, a);
        s.cyl('y', M, r * 0.24, ...(q < 0 ? [-r * 1.25, y0] : [y1, r * 1.25]), {
          ...a,
          fill: 'gray',
          name: 'main shaft',
        });
      }
      s.cyl('y', P, c * 0.72, -g, g, { ...a, fill: 'gray', name: 'crank pin' });
    },
    1,
  ],
};
const near = k => Object.keys(KINDS).find(n => n.startsWith(k.slice(0, 3)));
export function parse(text) {
  const [first, ...rest] = text
      .trim()
      .split('\n')
      .map(l => l.trim())
      .filter(Boolean),
    [title, flags = ''] = first.split('|').map(t => t.trim()),
    notes = [],
    list = [];
  for (const line of rest) {
    if (line[0] === '>') {
      const [, head, words] = line.match(/^>\s*(?:([^:]+):\s*)?(.+)$/);
      notes.push({ head, text: words });
      continue;
    }
    const [spec, note] = line.split(/\s+-\s+/),
      label = spec.match(/"(.+?)"/)?.[1],
      [kind0, ...more] = spec.replace(/".*?"/, '').trim().split(/\s+/),
      around = kind0[0] === '+',
      kind = kind0.replace('+', '').toLowerCase(),
      o = { kind, around, label, note };
    if (kind !== 'shaft' && !KINDS[kind])
      throw Error(
        `There is no part "${kind}".${near(kind) ? ` Did you mean ${near(kind)}?` : ''} There is: shaft, ${Object.keys(KINDS).join(', ')}.`,
      );
    for (const m of more) {
      const q = m.match(/^([rwnbk])([\d.]+)$/);
      if (q) o[q[1]] = +q[2];
      else if (COLORS.test(m)) o.color = m;
      else if (m === 'flip') o.flip = true;
      else throw Error(`"${m}" in "${line}" is not a color, a size such as r40, or flip.`);
    }
    list.push(o);
  }
  return {
    title,
    cut: /\bcut\b/.test(flags),
    up: /\bup\b/.test(flags),
    B: +(flags.match(/\bb([\d.]+)/)?.[1] || 8),
    notes,
    list,
  };
}
export function rig(d, text) {
  const { title, cut, up, B, notes, list } = parse(text);
  if (!list.some(o => o.kind !== 'shaft'))
    throw Error('It has no parts yet. After the title, write one part per line, such as: bearing');
  const shaft = list.find(o => o.kind === 'shaft'),
    parts = list.filter(o => o !== shaft);
  let x = 0,
    last = null;
  for (const o of parts) {
    const [color, r, w, n, draw, solid] = KINDS[o.kind];
    Object.assign(o, {
      color: o.color || color,
      r: o.r ?? r * B,
      w: o.w ?? w * B,
      n: o.n || n,
      b: o.b ?? B,
      draw,
      solid,
      name: o.label || o.kind,
    });
    if (o.around && last) {
      o.x = last.x + (last.w - o.w) / 2;
      continue;
    }
    // Seen at an angle, a round part sticks out sideways by about half its radius. The gap makes up for most of that
    if (last) x += cut ? 0 : 0.34 * (last.r + o.r) * (up ? 0.5 : 1) + B * 0.5;
    o.x = x;
    x += o.w;
    last = o;
  }
  d.setup({ message: title });
  d.title(title);
  d.scene3({ yaw: 28, pitch: up ? 16 : 18, ...(cut ? { cut: 'front' } : {}), fit: [40, 90, 1020, up ? 760 : 520] }, s =>
    s.in(up ? { rot: ['y', 90] } : {}, () => {
      const open = parts.filter(o => !o.solid && !o.around),
        name = shaft?.label || 'shaft';
      if (shaft) {
        const a = Math.min(...open.map(o => o.x)) - B * 2.2,
          b = Math.max(...open.map(o => o.x + o.w)) + B * 1.2,
          r = shaft.r || B * 0.97;
        s.cyl('x', O, r, shaft.w ? (a + b - shaft.w) / 2 : a, shaft.w ? (a + b + shaft.w) / 2 : b, {
          name,
          fill: shaft.color || 'gray',
          bore: shaft.b || 0,
          cut: false,
        });
      }
      if (!cut)
        s.line(
          [
            [-B * 3, 0, 0],
            [x + B * 3, 0, 0],
          ],
          { dash: true, width: 1, color: 'gray', roughness: 0 },
        );
      for (const o of parts)
        s.in(o.flip ? { at: [o.x + o.w, 0, 0], rot: ['z', 180] } : { at: [o.x, 0, 0] }, () =>
          o.draw(s, o, {
            name: o.name,
            fill: o.color,
            ...(cut && !o.around && o.kind !== 'combustor' && o.kind !== 'nozzle' ? { cut: false } : {}),
          }),
        );
      for (const o of new Map([...(shaft ? [{ ...shaft, name }] : []), ...parts].map(o => [o.name, o])).values())
        s.label(o.name, o.name[0].toUpperCase() + o.name.slice(1), { color: o.color || 'gray', note: o.note });
    }),
  );
  if (notes.length) d.notes(notes);
}
