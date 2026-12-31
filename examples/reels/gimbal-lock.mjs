// Three rings, turned with real 3D rotations: the outer one about the upright pole, the middle one about its two side pins, the inner one (with the plane) about the plane's nose.
// Nothing is posed by hand. When the middle ring reaches 90 degrees, the inner ring's axis lands on the pole by itself, and two of the three turns become one.
import { CREAM, INK, camera, circle, clamp, ease, lerp, mix, pop } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  GREY = '#cfd5de',
  SLATE = '#5d6980',
  DEG = Math.PI / 180;
const rz =
    a =>
    ([x, y, z]) => {
      const c = Math.cos(a * DEG),
        s = Math.sin(a * DEG);
      return [x * c - y * s, x * s + y * c, z];
    },
  rx =
    a =>
    ([x, y, z]) => {
      const c = Math.cos(a * DEG),
        s = Math.sin(a * DEG);
      return [x, y * c - z * s, y * s + z * c];
    },
  ry =
    a =>
    ([x, y, z]) => {
      const c = Math.cos(a * DEG),
        s = Math.sin(a * DEG);
      return [x * c + z * s, y, -x * s + z * c];
    };
/** Where a point of each ring ends up, for turns a (outer), b (middle), c (inner), in degrees. */
const frames = ({ a, b, c }) => {
  const O = rz(a),
    M = p => O(rx(b)(p)),
    I = p => M(ry(c)(p));
  return { O, M, I };
};
/** How much of a full set of three turns is left: 1 at best, 0 when two axes are one. */
export const freedom = b => Math.abs(Math.cos(b * DEG));
/** Nose passing `miss` degrees from straight up. How the rings must stand at each moment, and the fastest the outer one has to go for each degree the nose moves. */
const MISS = 5,
  passing = f => {
    const n = [
      Math.sin(MISS * DEG),
      Math.cos(MISS * DEG) * Math.cos(f * DEG),
      Math.cos(MISS * DEG) * Math.sin(f * DEG),
    ];
    return { a: Math.atan2(-n[0], n[1]) / DEG, b: Math.asin(n[2]) / DEG, c: 0 };
  };
export const RUSH = Math.abs(passing(90.01).a - passing(89.99).a) / 0.02 / Math.cos(MISS * DEG);

// ---- the rings, as solid bands. u, v: the two directions the ring lies in
const R = { O: 2.2, M: 1.82, I: 1.44 };
const ring = (r, plane, n = 56) => {
  const w = 0.085,
    h = 0.1,
    P = (q, dr, dh) => {
      const c = Math.cos(q) * (r + dr),
        s = Math.sin(q) * (r + dr);
      return plane === 'xz' ? [c, dh, s] : [c, s, dh];
    },
    F = [];
  for (let i = 0; i < n; i++) {
    const p = (i / n) * 2 * Math.PI,
      q = ((i + 1) / n) * 2 * Math.PI;
    for (const [A, B, tone] of [
      [[w, h], [-w, h], 0],
      [[-w, -h], [w, -h], 0],
      [[w, -h], [w, h], 1],
      [[-w, h], [-w, -h], 2],
    ])
      F.push({ P: [P(p, ...A), P(q, ...A), P(q, ...B), P(p, ...B)], tone });
  }
  return F;
};
const RINGS = { O: ring(R.O, 'xz'), M: ring(R.M, 'xy'), I: ring(R.I, 'xy') };
const sub = (a, b) => a.map((v, i) => v - b[i]),
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// ---- the plane, nose along +y
const HULL = [
    [-0.98, 0.05],
    [-0.7, 0.13],
    [-0.1, 0.19],
    [0.5, 0.19],
    [0.82, 0.13],
    [1.02, 0],
  ],
  round = (y, r, n = 8) =>
    Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * r, y, Math.sin((i / n) * 2 * Math.PI) * r]);
const PLANE = [
  ...HULL.slice(1).flatMap(([y, r], i) => {
    const A = round(...HULL[i]),
      B = round(y, r);
    return A.map((p, k) => ({
      P: [p, A[(k + 1) % 8], B[(k + 1) % 8], B[k]],
      color: i === 3 && (k === 1 || k === 2) ? '#a9d8f5' : RED,
      hull: true,
    }));
  }),
  ...[1, -1].flatMap(s => [
    {
      P: [
        [s * 0.12, 0.32, 0],
        [s * 1.16, -0.06, 0],
        [s * 1.16, -0.3, 0],
        [s * 0.12, -0.2, 0],
      ],
      color: CREAM,
    },
    {
      P: [
        [s * 0.06, -0.66, 0],
        [s * 0.46, -0.86, 0],
        [s * 0.46, -1, 0],
        [s * 0.06, -0.94, 0],
      ],
      color: CREAM,
    },
  ]),
  {
    P: [
      [0, -0.6, 0.1],
      [0, -0.86, 0.5],
      [0, -1.02, 0.5],
      [0, -0.96, 0.06],
    ],
    color: BLUE,
  },
];
/** The whole thing. glow: a ring to pick out. */
const VIEW = camera({ at: [270, 452], scale: 75, yaw: 24, pitch: 18, persp: 12 });
const gimbal = (fx, turn, { cam = VIEW, base = true } = {}) => {
  const T = frames(turn),
    items = [],
    put = (P, draw, lift = 0) => {
      const Q = P.map(cam);
      items.push([Q.reduce((s, q) => s + q[2], 0) / Q.length - lift, () => draw(Q)]);
    };
  for (const [k, color] of [
    ['O', BLUE],
    ['M', GREY],
    ['I', GOLD],
  ])
    for (const f of RINGS[k]) {
      const P = f.P.map(T[k]),
        Q = P.map(cam),
        area = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]);
      if (area > 0) continue;
      const c = [mix(color, CREAM, 0.28), color, mix(color, INK, 0.22)][f.tone];
      items.push([
        Q.reduce((s, q) => s + q[2], 0) / 4,
        () =>
          fx.poly(Q, c, `stroke="${c}" stroke-width=".8"`).line([Q[0], Q[1]], INK, 2.3).line([Q[3], Q[2]], INK, 2.3),
      ]);
    }
  const pin = (T, p, q, w = 9) => put([T(p), T(q)], Q => fx.line(Q, INK, w).line(Q, '#8d95a5', w - 4.6));
  for (const s of [1, -1]) {
    pin(T.O, [s * (R.M + 0.05), 0, 0], [s * (R.O - 0.05), 0, 0]);
    pin(T.M, [0, s * (R.I + 0.05), 0], [0, s * (R.M - 0.05), 0]);
    pin(T.I, [0, s * 1, 0], [0, s * (R.I - 0.05), 0], 7);
  }
  for (const f of PLANE)
    put(f.P.map(T.I), Q => {
      if (f.hull) {
        const area = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]);
        if (area > 0) return;
        fx.poly(Q, f.color, `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"`);
      } else fx.poly(Q, f.color, `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`);
    });
  if (base) {
    put(
      [
        [0, 0, -R.O - 0.02],
        [0, 0, -2.62],
      ],
      Q => fx.line(Q, INK, 15).line(Q, SLATE, 9),
    );
    const D = z =>
        Array.from({ length: 26 }, (_, i) =>
          cam([Math.cos((i / 26) * 6.2832) * 0.8, Math.sin((i / 26) * 6.2832) * 0.8, z]),
        ),
      lo = D(-2.78),
      hi = D(-2.62);
    items.push([
      99,
      () => {
        fx.poly(lo, SLATE, `stroke="${INK}" stroke-width="3"`).poly(
          [hi[0], ...lo.slice(13).concat([lo[0]]).reverse(), hi[13]],
          SLATE,
        );
        fx.poly(hi, '#8d95a5', `stroke="${INK}" stroke-width="2.6"`);
      },
    ]);
  }
  items.sort((p, q) => q[0] - p[0]).forEach(i => i[1]());
};
/** A round arrow in space. p: turns an angle into a point. */
const around = (fx, p, a0, a1, color, { cam = VIEW, w = 5, tip = 13, gaps = false } = {}) => {
  const P = Array.from({ length: 25 }, (_, i) => cam(p(lerp(a0, a1, i / 24) * DEG))),
    a = P[22],
    e = P[24],
    q = Math.atan2(e[1] - a[1], e[0] - a[0]),
    c = Math.cos(q),
    s = Math.sin(q);
  if (gaps) for (let i = 0; i < 24; i += 3) fx.line(P.slice(i, i + 3), INK, w + 3.4).line(P.slice(i, i + 3), color, w);
  else fx.line(P, INK, w + 3.6).line(P, color, w);
  fx.poly(
    [
      [e[0] + c * tip * 1.2, e[1] + s * tip * 1.2],
      [e[0] - s * tip * 0.8, e[1] + c * tip * 0.8],
      [e[0] + s * tip * 0.8, e[1] - c * tip * 0.8],
    ],
    color,
    `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`,
  );
};
const pole =
  (z, r = 0.75) =>
  q => [Math.cos(q) * r, Math.sin(q) * r, z];

const free = q => ({ a: -28 + 26 * q, b: 24 + 22 * Math.sin(q * 1.5), c: 16 + 60 * q }),
  hook = (fx, q) => gimbal(fx, free(q));
const UP = { a: 0, b: 90, c: 0 };

export default {
  still: true,
  title: 'How can three rings lose a direction?',
  source: 'https://apollojournals.org/alsj/gimbals.html',
  caption: `Three rings let a plane point any way it likes. Until it points straight up.\n\nThen the inner ring's axis lines up with the outer ring's pole, so both do the same turn and one direction is gone. That is gimbal lock. Even close by it hurts: with the nose passing ${MISS} degrees from straight up, our outer ring has to turn ${RUSH.toFixed(0)} times faster than the nose does. The rings here are turned with real 3D rotations, and that number comes from them.\n\nApollo's lunar module computer flashed a gimbal lock warning at 70 degrees and froze the platform at 85. On Apollo 11, Michael Collins joked: "How about sending me a fourth gimbal for Christmas."\n\nIn games, a common fix is to stop the camera at 89 degrees. To turn any way at all, use quaternions, which have no such spot.\n\nWhere has it bitten you?\n\nSource: Apollo Lunar Surface Journal, Jones and Fjeld.`,
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How can three rings lose a direction?',
      show: 'How can 3 rings\n*lose* a direction?',
      size: 52,
      hold: 0.2,
    },
    {
      id: 'free',
      say: 'Three rings give you three ways to turn, so this plane can point anywhere.',
      show: '3 rings,\n*3 turns*',
      hold: 0.5,
    },
    {
      id: 'lock',
      say: 'Now point it straight up, and the rings fold flat!',
      show: 'Point it up:\n*they fold flat*',
      hold: 0.7,
    },
    {
      id: 'same',
      say: 'Turn the blue ring, and it spins. Turn the gold ring, and you get the same spin!',
      show: 'Two rings,\n*one spin*',
      hold: 1.3,
    },
    {
      id: 'lost',
      say: 'So nothing can tip it sideways. That direction is gone!',
      show: 'Tip sideways?\n*Nobody can*',
      hold: 0.7,
    },
    {
      id: 'near',
      say: 'Even close to it, the blue ring has to whip around like crazy.',
      show: 'Even *close*\nis trouble',
      hold: 0.7,
    },
    {
      id: 'name',
      say: "That's called gimbal lock. Apollo's moon lander flashed a warning at seventy degrees!",
      name: ['gimbal lock', 0.2],
      show: 'Apollo had a\n*warning* for it',
      hold: 0.5,
    },
    {
      id: 'use',
      say: "If you're coding a camera, stop it just before straight up. Eighty-nine degrees works.",
      show: 'Stop it\nat *89*',
      hold: 0.7,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      go = (p, q, k) => ({ a: lerp(p.a, q.a, k), b: lerp(p.b, q.b, k), c: lerp(p.c, q.c, k) });
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'free') {
      const k = ease(T / 0.5),
        s = (b.len - 0.6) / 3,
        q = i => ease((T - 0.5 - i * s) / (s * 0.9)),
        p0 = { ...free(0), a: free(2.6).a, b: free(2.6).b, c: free(2.6).c },
        p1 = { a: -30, b: 0, c: 0 },
        w = i => 50 * Math.sin(q(i) * 2 * Math.PI),
        now = go(p0, p1, k);
      gimbal(fx, { a: now.a + w(0), b: now.b + w(1), c: now.c + w(2) * 1.5 });
      const i = clamp(Math.floor((T - 0.5) / s), 0, 2);
      if (T > 0.5) d.note(270, 700, ['outer ring', 'middle ring', 'inner ring'][i], 29, '*');
    }
    if (b.id === 'lock') {
      const k = ease((T - 0.3) / 1.7);
      gimbal(fx, go({ a: -30, b: 0, c: 0 }, UP, k));
      if (k >= 1) {
        const g = clamp((T - 2) / 0.3);
        fx.shine(270, 452, 182, RED, T, { n: 26, long: 0.1, width: 3.6, a: g });
      }
      if (T > 0.3) d.note(270, 704, `middle ring: ${Math.round(90 * k)} degrees`, 27, k >= 1 ? '*' : undefined);
    }
    if (b.id === 'same') {
      const h = b.len * 0.46,
        p = ease((T - 0.3) / (h - 0.5)),
        q = ease((T - h - 0.1) / (b.len - h - 0.9)),
        one = T < h;
      gimbal(fx, { a: 360 * p, b: 90, c: 360 * q });
      const s = one ? p : q;
      if (s > 0) around(fx, pole(2.42), 200, 200 + 300 * Math.max(0.12, s), one ? BLUE : GOLD);
      d.note(270, 704, one ? 'turn the outer ring' : 'turn the inner ring', 28, one ? undefined : '*');
    }
    if (b.id === 'lost') {
      const k = pop((T - 0.4) / 0.5);
      gimbal(fx, UP);
      for (const s of [1, -1])
        around(fx, q => [Math.sin(q) * 2.55, 0, Math.cos(q) * 2.55], s * 8, s * lerp(9, 48, k), RED, { w: 6, tip: 15 });
      if (T > b.len * 0.5) {
        const g = pop((T - b.len * 0.5) / 0.25);
        for (const s of [1, -1]) {
          const c = VIEW([Math.sin(s * 28 * DEG) * 2.55, 0, Math.cos(28 * DEG) * 2.55]),
            r = 17 * g;
          for (const w of [1, -1])
            fx.line(
              [
                [c[0] - r, c[1] - r * w],
                [c[0] + r, c[1] + r * w],
              ],
              INK,
              10,
            ).line(
              [
                [c[0] - r, c[1] - r * w],
                [c[0] + r, c[1] + r * w],
              ],
              CREAM,
              5,
            );
        }
      }
      d.note(270, 704, 'no ring turns this way', 28);
    }
    if (b.id === 'near') {
      const s = 1 - Math.abs(1 - 2 * clamp((T - 0.3) / (b.len - 0.7))),
        f = lerp(60, 120, s),
        now = passing(f),
        rate = Math.abs(passing(f + 0.01).a - passing(f - 0.01).a) / 0.02 / Math.cos(MISS * DEG),
        k = ease(T / 0.3);
      gimbal(fx, go(UP, now, T < 0.3 ? k : 1));
      if (Math.abs(f - 90) < 24) around(fx, pole(2.42), 250 + now.a - 110, 250 + now.a, BLUE);
      d.note(
        270,
        704,
        `blue ring: ${rate < 1.5 ? 1 : rate.toFixed(0)}x the nose's speed`,
        27,
        rate > 6 ? '*' : undefined,
      );
    }
    if (b.id === 'name') {
      const m = ease((T - 0.4) / (b.len * 0.55)),
        ang = lerp(20, 70, m),
        on = m >= 1 && Math.floor(T * 5) % 2 === 0,
        cam = camera({ at: [270, 446], scale: 62, yaw: 24, pitch: 16, persp: 12 });
      gimbal(fx, { a: -42, b: ang, c: 0 }, { cam });
      const box = [
        [118, 652],
        [422, 652],
        [422, 700],
        [118, 700],
      ];
      if (T > 0.5) {
        fx.poly(box, on ? RED : '#4b5468', `stroke="${INK}" stroke-width="3.4" stroke-linejoin="round"`);
        d.note(270, 684, `middle ring: ${Math.round(ang)} degrees`, 27, 'cream');
      }
    }
    if (b.id === 'use') {
      const k = ease(T / 0.4),
        raw = (T - 0.4) / (b.len * 0.52),
        a =
          raw < 1
            ? 89 * ease(raw)
            : 89 - 4 * Math.abs(Math.sin((T - 0.4 - b.len * 0.52) * 9)) * Math.exp(-(T - 0.4 - b.len * 0.52) * 5),
        C = [150, 610],
        r = 290;
      fx.fade(k, () => {
        const on = (q, l) => [C[0] + Math.cos(q * DEG) * l, C[1] - Math.sin(q * DEG) * l],
          arc = (p, q, l) => Array.from({ length: 25 }, (_, i) => on(lerp(p, q, i / 24), l));
        fx.pen(arc(0, 90, r), INK, 3.4, 3, 1, 0.4);
        for (let q = 0; q <= 90; q += 15) fx.line([on(q, r - 9), on(q, r + 9)], INK, 3);
        fx.line(arc(0, Math.max(1, a), r), GOLD, 8);
        fx.line([on(90, 60), on(90, r + 28)], RED, 3);
        fx.group(`transform="translate(${C[0]} ${C[1]}) rotate(${(-a).toFixed(2)})"`, () => {
          const S = (P, c, s) => fx.poly(P, c, `stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"`);
          S(
            [
              [92, -26],
              [140, -46],
              [140, 46],
              [92, 26],
            ],
            BLUE,
            5,
          );
          S(
            [
              [-62, -42],
              [92, -42],
              [92, 42],
              [-62, 42],
            ],
            SLATE,
            4,
          );
          for (const x of [-32, 34])
            fx.dot(x, -70, 31, GOLD)
              .pen(circle(x, -70, 31, 20), INK, 3.2, 6, 1, 0.4, true)
              .dot(x, -70, 8, INK);
          fx.dot(-38, 18, 7, RED);
          fx.line(
            [
              [150, 0],
              [r - 12, 0],
            ],
            INK,
            2.6,
          );
        });
      });
      d.note(404, 296, `${Math.round(a)} degrees`, 34, raw >= 1 ? '*' : undefined);
      if (raw >= 1) d.note(404, 336, 'stop!', 32);
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(1 - k, () => gimbal(fx, UP));
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts')) {
  const axis = ({ O, I }, w) => (w === 'pole' ? [0, 0, 1] : I([0, 1, 0]));
  for (const m of [0, 45, 70, 85, 90])
    console.log(
      'middle',
      m,
      'freedom',
      freedom(m).toFixed(3),
      'inner axis dot pole',
      axis(frames({ a: 30, b: m, c: 0 }))
        .reduce((s, v, i) => s + v * [0, 0, 1][i], 0)
        .toFixed(3),
    );
  console.log('rush', RUSH.toFixed(1));
  const p = [0.3, 0.5, 0.2],
    A = frames({ a: 50, b: 90, c: 0 }).I(p),
    C = [50, -50].map(c => frames({ a: 0, b: 90, c }).I(p));
  console.log(
    'outer 50 vs inner 50/-50',
    A.map(v => v.toFixed(3)).join(),
    '|',
    C.map(q => q.map(v => v.toFixed(3)).join()).join(' | '),
  );
}
