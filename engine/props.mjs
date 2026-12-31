// Things people recognize, so a system diagram shows a server and a key instead of two boxes with words.
import { gearOutline } from './kit.mjs';
const arc = (x, y, r, a, b, n = 14) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x + r * Math.cos(t), y + r * Math.sin(t)];
  });
const rect = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
/** Small flat pictures in a 100 x 100 square. p: P polygon, L line, C circle, f main fill, bg, ink. */
export const ICONS = {
  key: p => {
    p.C(27, 50, 20, p.f);
    p.P(
      [
        [46, 44],
        [94, 44],
        [94, 68],
        [87, 68],
        [87, 56],
        [81, 56],
        [81, 65],
        [74, 65],
        [74, 56],
        [46, 56],
      ],
      p.f,
    );
    p.C(24, 50, 7, p.bg);
  },
  lock: p => {
    p.L([[32, 48], [32, 32], ...arc(50, 32, 18, 180, 360), [68, 32], [68, 48]], 2.4);
    p.P(rect(20, 46, 60, 42), p.f);
    p.C(50, 63, 5, p.ink);
    p.L(
      [
        [50, 63],
        [50, 76],
      ],
      1.6,
    );
  },
  unlock: p => {
    p.L([[32, 48], [32, 22], ...arc(50, 22, 18, 180, 360), [68, 22], [68, 32]], 2.4);
    p.P(rect(20, 46, 60, 42), p.f);
    p.C(50, 63, 5, p.ink);
    p.L(
      [
        [50, 63],
        [50, 76],
      ],
      1.6,
    );
  },
  piece: p =>
    p.P(
      [
        [14, 34],
        [36, 34],
        ...arc(44, 28, 9, 140, 400),
        [52, 34],
        [72, 34],
        [72, 50],
        ...arc(79, 58, 9, 230, 490),
        [72, 66],
        [72, 88],
        [14, 88],
      ],
      p.f,
    ),
  certificate: p => {
    p.P(rect(8, 14, 84, 58), p.bg);
    p.L([
      [20, 28],
      [66, 28],
    ]);
    p.L(
      [
        [20, 40],
        [56, 40],
      ],
      0.7,
    );
    p.L(
      [
        [20, 51],
        [48, 51],
      ],
      0.7,
    );
    p.P(
      [
        [62, 68],
        [58, 94],
        [70, 86],
        [82, 94],
        [78, 68],
      ],
      p.f,
    );
    p.C(70, 62, 14, p.f);
    p.L([
      [64, 62],
      [69, 67],
      [77, 57],
    ]);
  },
  envelope: p => {
    p.P(rect(6, 22, 88, 58), p.f);
    p.L([
      [6, 22],
      [50, 56],
      [94, 22],
    ]);
  },
  page: p => {
    p.P(
      [
        [20, 6],
        [62, 6],
        [80, 24],
        [80, 94],
        [20, 94],
      ],
      p.bg,
    );
    p.L([
      [62, 6],
      [62, 24],
      [80, 24],
    ]);
    p.P(rect(30, 34, 40, 20), p.f, 0.7);
    p.L(
      [
        [30, 66],
        [70, 66],
      ],
      0.7,
    );
    p.L(
      [
        [30, 78],
        [58, 78],
      ],
      0.7,
    );
  },
  browser: p => {
    p.P(rect(4, 12, 92, 76), p.bg);
    p.P(rect(4, 12, 92, 17), p.f);
    for (const x of [13, 22, 31]) p.C(x, 20.5, 2.4, p.ink);
    p.L(
      [
        [16, 44],
        [84, 44],
      ],
      0.7,
    );
    p.L(
      [
        [16, 57],
        [84, 57],
      ],
      0.7,
    );
    p.L(
      [
        [16, 70],
        [54, 70],
      ],
      0.7,
    );
  },
  book: p => {
    p.P(
      [
        [50, 24],
        [30, 16],
        [6, 20],
        [6, 80],
        [30, 76],
        [50, 84],
      ],
      p.f,
    );
    p.P(
      [
        [50, 24],
        [70, 16],
        [94, 20],
        [94, 80],
        [70, 76],
        [50, 84],
      ],
      p.f,
    );
    for (const y of [36, 48, 60]) {
      p.L(
        [
          [15, y - 2],
          [40, y],
        ],
        0.7,
      );
      p.L(
        [
          [60, y],
          [85, y - 2],
        ],
        0.7,
      );
    }
  },
  person: p => {
    p.P(
      [
        [14, 92],
        [18, 68],
        [34, 56],
        [66, 56],
        [82, 68],
        [86, 92],
      ],
      p.f,
    );
    p.C(50, 32, 20, p.f);
  },
  phone: p => {
    p.P(rect(26, 4, 48, 92), p.f);
    p.P(rect(32, 14, 36, 66), p.bg, 0.8);
    p.C(50, 88, 3, p.ink);
  },
  server: p => {
    for (const y of [10, 37, 64]) {
      p.P(rect(8, y, 84, 25), p.f);
      p.C(20, y + 12.5, 3.4, p.ink);
      p.C(31, y + 12.5, 3.4, p.bg);
      p.L(
        [
          [52, y + 9],
          [82, y + 9],
        ],
        0.7,
      );
      p.L(
        [
          [52, y + 16],
          [82, y + 16],
        ],
        0.7,
      );
    }
  },
  database: p => {
    p.P([[12, 20], [12, 80], ...arc(0, 0, 1, 180, 0).map(([x, y]) => [50 + 38 * x, 80 + 12 * y]), [88, 20]], p.f);
    for (const y of [40, 60])
      p.L(
        arc(0, 0, 1, 180, 0).map(([x, y2]) => [50 + 38 * x, y + 12 * y2]),
        0.8,
      );
    p.P(
      arc(0, 0, 1, 0, 345, 23).map(([x, y]) => [50 + 38 * x, 20 + 12 * y]),
      p.f,
    );
  },
  cloud: p =>
    p.P([...arc(28, 62, 20, 90, 250, 8), ...arc(46, 40, 22, 190, 320, 8), ...arc(74, 58, 20, 280, 450, 8)], p.f),
  globe: p => {
    p.C(50, 50, 42, p.f);
    p.L(
      [
        [8, 50],
        [92, 50],
      ],
      0.8,
    );
    p.L(
      [
        [50, 8],
        [50, 92],
      ],
      0.8,
    );
    for (const s of [-1, 1])
      p.L(
        arc(0, 0, 1, -90, 90).map(([x, y]) => [50 + s * 22 * x, 50 + 42 * y]),
        0.8,
      );
  },
  gear: p => {
    p.P(
      gearOutline(9, 9).map(([x, y]) => [50 + x * 0.92, 50 + y * 0.92]),
      p.f,
    );
    p.C(50, 50, 13, p.bg);
  },
  chip: p => {
    for (const t of [30, 50, 70])
      for (const l of [
        [
          [t, 6],
          [t, 94],
        ],
        [
          [6, t],
          [94, t],
        ],
      ])
        p.L(l, 0.8);
    p.P(rect(20, 20, 60, 60), p.f);
    p.P(rect(35, 35, 30, 30), p.bg, 0.8);
  },
  bulb: p => {
    p.P([...arc(50, 38, 30, 125, 415), [62, 74], [38, 74]], p.f);
    p.L([
      [39, 82],
      [61, 82],
    ]);
    p.L([
      [43, 91],
      [57, 91],
    ]);
    p.L(
      [
        [42, 72],
        [42, 48],
        [50, 56],
        [58, 48],
        [58, 72],
      ],
      0.7,
    );
  },
  clock: p => {
    p.C(50, 50, 42, p.bg);
    p.L([
      [50, 50],
      [50, 22],
    ]);
    p.L([
      [50, 50],
      [70, 60],
    ]);
    p.C(50, 50, 3, p.ink);
  },
  warning: p => {
    p.P(
      [
        [50, 8],
        [96, 90],
        [4, 90],
      ],
      p.f,
    );
    p.L(
      [
        [50, 38],
        [50, 64],
      ],
      1.6,
    );
    p.C(50, 77, 3.4, p.ink);
  },
  check: p => {
    p.C(50, 50, 42, p.f);
    p.L(
      [
        [28, 52],
        [44, 68],
        [74, 34],
      ],
      1.8,
    );
  },
  cross: p => {
    p.C(50, 50, 42, p.f);
    p.L(
      [
        [34, 34],
        [66, 66],
      ],
      1.8,
    );
    p.L(
      [
        [66, 34],
        [34, 66],
      ],
      1.8,
    );
  },
};
export function icon(d, name, x, y, size = 64, { fill = 'yellow', stroke = 'ink', width } = {}) {
  if (!ICONS[name]) throw Error(`There is no icon called "${name}". There is: ${Object.keys(ICONS).join(', ')}.`);
  const k = size / 100,
    w = width || Math.max(1.2, Math.min(2.4, size / 34)),
    at = Q => Q.map(([a, b]) => [x + (a - 50) * k, y + (b - 50) * k]),
    rough = size < 60 ? 0.4 : 0.8;
  return d.group(name, () =>
    ICONS[name]({
      f: fill,
      bg: d.c.bg,
      ink: stroke,
      P: (Q, f, m = 1) => d.poly(at(Q), { fill: f, stroke, width: w * m, roughness: rough }),
      L: (Q, m = 1) => d.line(at(Q), { color: stroke, width: w * m, roughness: rough }),
      C: (a, b, r, f) =>
        d.circle(x + (a - 50) * k, y + (b - 50) * k, r * k, { fill: f, stroke, strokeWidth: w, roughness: rough }),
    }),
  );
}
/** The same idea in 3D, for a scene. Each stands on z = 0 and faces you. */
export const PROPS = {
  rack(
    s,
    {
      name = 'rack',
      fill = 'gray',
      units = 7,
      w = 46,
      depth = 40,
      lights = ['green', 'green', 'yellow'],
      accent = fill === 'gray' ? 'blue' : fill,
    },
  ) {
    const h = units * 13 + 8,
      o = { name, fill };
    for (const x of [0, w - 3]) for (const y of [0, depth - 3]) s.box(x, y, 0, 3, 3, h, o);
    s.box(0, 0, h, w, depth, 3, o);
    s.box(0, 0, -3, w, depth, 3, o);
    for (let i = 0; i < units; i++) {
      const z = 3 + i * 13;
      s.box(4, 1.5, z, w - 8, depth - 4, 10.5, {
        name: `${name}-u${i}`,
        fill: i % 3 === 1 ? accent : fill,
        width: 1.4,
      });
      lights
        .slice(0, 1 + ((i * 2 + 1) % 3))
        .forEach((c, j) =>
          s.cyl('y', [9.5 + j * 5.4, z + 5.2], 1.9, 0, 2, { name: `${name}-led-${i}-${j}`, fill: c, width: 0.8 }),
        );
      for (const g of [3.4, 7])
        s.line(
          [
            [25, 1.2, z + g],
            [w - 8, 1.2, z + g],
          ],
          { width: 1 },
        );
    }
  },
  laptop(s, { name = 'laptop', fill = 'gray', screen = 'blue', w = 64 }) {
    const o = { name, fill };
    s.box(0, 0, 0, w, 42, 3, o);
    s.box(6, 14, 3, w - 12, 22, 0.5, { name: name + '-keys', fill: 'ink', width: 1 });
    s.box(w / 2 - 9, 3, 3, 18, 8, 0.4, { name: name + '-pad', fill, width: 1 });
    s.in({ at: [0, 42, 3], rot: ['x', -14] }, () => {
      s.box(0, 0, 0, w, 2.5, 44, o);
      s.box(4, -0.6, 4, w - 8, 1, 36, { name: name + '-screen', fill: screen, width: 1.3 });
    });
  },
  phone(s, { name = 'phone', fill = 'gray', screen = 'blue' }) {
    s.box(0, 0, 0, 24, 3, 48, { name, fill });
    s.box(2, -0.5, 6, 20, 1, 37, { name: name + '-screen', fill: screen, width: 1.2 });
  },
  disks(s, { name = 'disks', fill = 'yellow', n = 3, r = 20 }) {
    for (let i = 0; i < n; i++) s.cyl('z', [r, r], r, i * 15, i * 15 + 12, { name: `${name}-${i}`, fill });
  },
};
