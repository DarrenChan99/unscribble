// The sensor of a real phone screen, drawn far too big: one layer of sending wires, one of sensing wires, in the usual diamond pattern, and the charge held at each crossing (a projected capacitive screen).
// A finger takes charge from the crossings near it. The red cross is worked out from the readings alone, noise and all, the way a touch chip does it: the average place of what's missing.
import { CREAM, INK, camera, circle, clamp, ease, lerp, mix, noise, pop, rnd } from '../../engine/fx.mjs';
const NX = 9,
  NY = 13,
  GAP = 0.36,
  GOLD = '#ffc933',
  BLUE = '#4a9fe0',
  RED = '#e03131',
  SKIN = '#ffd9b3',
  TAU = Math.PI * 2,
  HX = 1.74,
  HY = 2.5;
const spot = (i, j) => [(i - (NX - 1) / 2) * GAP, (j - (NY - 1) / 2) * GAP],
  ALL = Array.from({ length: NX * NY }, (_, n) => [n % NX, Math.floor(n / NX)]);
/** The share of its charge each crossing has lost. far: how high the finger is above the glass, in grid steps. The dip is drawn deeper than it really is. */
const lost = (P, far = 0, t = 0) =>
  ALL.map(([i, j]) => {
    const [x, y] = spot(i, j),
      r2 = ((x - P[0]) ** 2 + (y - P[1]) ** 2) / GAP ** 2;
    return (
      0.86 * Math.exp(-r2 / (2 * 1.35 ** 2)) * Math.exp(-far * 1.6) +
      0.012 * noise(i * 3.7 + j * 11.3 + Math.floor(t * 12) * 5.1, 6)
    );
  });
/** Where the finger is, from the readings only. Null when nothing is missing. */
export const find = L => {
  let s = 0,
    x = 0,
    y = 0;
  ALL.forEach(([i, j], n) => {
    const w = L[n] > 0.06 ? L[n] : 0,
      p = spot(i, j);
    s += w;
    x += w * p[0];
    y += w * p[1];
  });
  return s > 0.4 ? [x / s, y / s] : null;
};

const round = (hx, hy, z, r = 0.3) =>
  [
    [1, -1, -90],
    [1, 1, 0],
    [-1, 1, 90],
    [-1, -1, 180],
  ].flatMap(([sx, sy, q]) =>
    Array.from({ length: 6 }, (_, i) => {
      const a = ((q + i * 18) * Math.PI) / 180;
      return [sx * (hx - r) + Math.cos(a) * r, sy * (hy - r) + Math.sin(a) * r, z];
    }),
  );
const VIEW = (yaw, pitch = 44, scale = 81, at = [270, 468]) => camera({ at, scale, yaw, pitch, persp: 13 });
/** The phone without its glass: a dark slab with a rim, and a pale floor inside. */
const body = (fx, cam, floor = '#dcecf8') => {
  const low = round(HX + 0.13, HY + 0.13, -0.34, 0.42).map(cam),
    top = round(HX + 0.13, HY + 0.13, 0, 0.42).map(cam);
  for (const P of [low, top]) fx.poly(P, '#3b4252', `stroke="#3b4252" stroke-width="2"`);
  for (let i = 0; i < low.length; i++) {
    const n = (i + 1) % low.length;
    fx.poly([low[i], low[n], top[n], top[i]], '#3b4252', 'stroke="#3b4252" stroke-width="1.5"');
  }
  fx.pen(low, INK, 3, 2, 1, 0.5, true).pen(top, INK, 3, 3, 1, 0.5, true);
  const P = round(HX, HY, 0).map(cam);
  fx.poly(P, floor).pen(P, INK, 2.2, 4, 1, 0.5, true);
};
/** The glass, the way a pen shows it: an edge and a few slanted strokes. */
const glass = (fx, cam, z, a = 1) =>
  fx.fade(a, () => {
    const P = round(HX, HY, z).map(cam),
      Q = round(HX, HY, z - 0.07).map(cam);
    fx.pen(Q, INK, 2, 6, 1, 0.5, true).pen(P, INK, 3, 5, 1, 0.5, true);
    for (const [x, y, l] of [
      [-1.2, 1.2, 0.9],
      [-1, 0.95, 0.5],
      [0.5, -1.9, 0.8],
      [0.75, -1.95, 0.45],
    ])
      fx.line([cam([x, y, z]), cam([x + l * 0.7, y + l, z])], '#7fb4dc', 4);
  });
/** Two layers of wires. gap: how far apart they are pulled. rows, cols: how much of each is drawn, 0 to 1. */
const wires = (fx, cam, { gap = 0, z = 0, rows = 1, cols = 1, ink = 1 } = {}) => {
  const m = GAP * 0.43,
    dia = (x, y, z, c) =>
      fx.poly(
        [
          [x - m, y, z],
          [x, y - m, z],
          [x + m, y, z],
          [x, y + m, z],
        ].map(cam),
        c,
        `stroke="${INK}" stroke-width="${(1.1 * ink).toFixed(1)}" stroke-linejoin="round"`,
      );
  for (let j = 0; j < NY; j++) {
    const n = rows * (NY + 4) - j;
    if (n <= 0) continue;
    const u = clamp(n / 4),
      y = spot(0, j)[1],
      x0 = -(NX / 2) * GAP,
      x1 = (NX / 2) * GAP;
    fx.line([cam([x0, y, z]), cam([lerp(x0, x1, u), y, z])], INK, 3.2);
    for (let i = 0; i <= NX; i++) if (i / NX <= u) dia(x0 + i * GAP, y, z, GOLD);
  }
  for (let i = 0; i < NX; i++) {
    const n = cols * (NX + 4) - i;
    if (n <= 0) continue;
    const u = clamp(n / 4),
      x = spot(i, 0)[0],
      y0 = -(NY / 2) * GAP,
      y1 = (NY / 2) * GAP;
    fx.line([cam([x, y0, z + gap]), cam([x, lerp(y0, y1, u), z + gap])], INK, 3.2);
    for (let j = 0; j <= NY; j++) if (j / NY <= u) dia(x, y0 + j * GAP, z + gap, '#6fb4ea');
  }
};
const TALL = 0.62;
/** The wires under the posts, once their pattern has been seen: only lines. */
const strings = (fx, cam) => {
  for (let i = 0; i < NX; i++)
    fx.line([cam([spot(i, 0)[0], -HY + 0.12, 0]), cam([spot(i, 0)[0], HY - 0.12, 0])], BLUE, 3);
  for (let j = 0; j < NY; j++)
    fx.line([cam([-HX + 0.06, spot(0, j)[1], 0]), cam([HX - 0.06, spot(0, j)[1], 0])], '#e0a010', 3);
};
/** The charge at every crossing, as a post. up(n): how far it has risen. scan: the row being measured now. */
const posts = (fx, cam, L, { up = () => 1, scan = -1 } = {}) => {
  const w = GAP * 0.33;
  ALL.map(([i, j], n) => ({ i, j, n, p: spot(i, j), d: cam([...spot(i, j), 0])[2] }))
    .sort((a, b) => b.d - a.d)
    .forEach(({ i, j, n, p, d }) => {
      const h = TALL * clamp(1 - L[n], 0.03, 1.05) * up(n);
      if (h < 0.01) return;
      const c = j === scan ? '#ffffff' : mix(GOLD, BLUE, clamp(L[n] * 1.7)),
        at = (a, b, z) => cam([p[0] + a * w, p[1] + b * w, z]),
        ink = `stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"`;
      const A = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ];
      for (let k = 0; k < 4; k++) {
        const a = A[k],
          b = A[(k + 1) % 4],
          q0 = at(...a, 0),
          q1 = at(...b, 0);
        if (q1[0] - q0[0] <= 0) continue;
        /* turned away */ fx.poly([q0, q1, at(...b, h), at(...a, h)], mix(c, INK, k % 2 ? 0.3 : 0.1), ink);
      }
      fx.poly(
        A.map(a => at(...a, h)),
        mix(c, '#ffffff', 0.18),
        ink,
      );
    });
};
/** A pointing hand. Its tip is at p. glove: 0 bare, 1 in a thick glove. */
const hand = (fx, p, { turn = 32, k = 0.94, glove = 0 } = {}) => {
  const q = (turn * Math.PI) / 180,
    at = ([v, u]) => [p[0] + (v * Math.cos(q) + u * Math.sin(q)) * k, p[1] + (v * Math.sin(q) - u * Math.cos(q)) * k],
    g = glove * 9,
    skin = mix(SKIN, '#b06a48', glove);
  const arc = (v, u, rv, ru, a, b, n = 10) =>
    Array.from({ length: n }, (_, i) => {
      const w = (lerp(a, b, i / (n - 1)) * Math.PI) / 180;
      return [v + Math.cos(w) * rv, u + Math.sin(w) * ru];
    });
  const finger = [...arc(0, 17 + g * 0.5, 17 + g, 17 + g * 0.5, 180, 360, 12), [18 + g, 100], [-19 - g, 104]],
    fist = [[-20 - g, 92], ...arc(8, 128, 42 + g, 44 + g, 220, 495, 22), [-24 - g, 160]],
    sleeve = [
      [-27, 158],
      [37, 158],
      [41, 204],
      [-31, 204],
    ],
    cuff = [
      [-33 - g, 152],
      [43 + g, 152],
      [43 + g, 168],
      [-33 - g, 168],
    ];
  const draw = (P, c, s) => {
    const Q = P.map(at);
    fx.poly(Q, c).pen(Q, INK, 3, s, 1, 0.5, true);
  };
  draw(sleeve, '#6fb4ea', 3);
  for (const v of [-12, 6, 24])
    fx.line(
      [
        [v, 174],
        [v + 1, 198],
      ].map(at),
      '#2f6fa8',
      2,
    );
  draw(fist, skin, 4);
  draw(finger, skin, 5);
  fx.line(
    [
      [-14 - g, 98],
      [14 + g, 94],
    ].map(at),
    skin,
    9 * k,
  );
  draw(cuff, glove > 0.5 ? '#7d4630' : CREAM, 6);
  for (const [v, u] of [
    [31, 104],
    [38, 122],
    [36, 140],
  ])
    fx.pen(arc(v + g * 0.6, u, 14, 9, 100, 260, 8).map(at), INK, 2.4, u); // the folded fingers
  if (glove < 0.5)
    fx.line(arc(-1, 13, 9, 8, 200, 340, 8).map(at), '#ffffff', 3)
      .line(
        [
          [-7, 52],
          [7, 51],
        ].map(at),
        INK,
        1.8,
      )
      .line(
        [
          [-6, 57],
          [6, 56],
        ].map(at),
        INK,
        1.8,
      );
  else
    for (let u = 30; u < 96; u += 13)
      fx.line(
        [
          [-6, u],
          [6, u + 5],
        ].map(at),
        CREAM,
        2.6,
      );
  fx.hatch(...at([20, 134]), 20 * k, '#8a5a3c', { gap: 6, from: 0.1, width: 1.4, a: 0.7 });
};
const stylus = (fx, p, turn, squash = 0) => {
  const q = (turn * Math.PI) / 180,
    at = ([v, u]) => [p[0] + v * Math.cos(q) + u * Math.sin(q), p[1] + v * Math.sin(q) - u * Math.cos(q)],
    draw = (P, c, s) => {
      const Q = P.map(at);
      fx.poly(Q, c).pen(Q, INK, 3, s, 1, 0.4, true);
    };
  draw(
    [
      [-3, 0],
      [3, 0],
      [13, 34],
      [-13, 34],
    ],
    CREAM,
    2,
  );
  draw(
    [
      [-13, 34],
      [13, 34],
      [13, 176],
      [-13, 176],
    ],
    '#7cc06c',
    3,
  );
  draw(
    [
      [-15, 150],
      [15, 150],
      [15, 210],
      [-15, 210],
    ],
    '#4f8f49',
    4,
  );
  draw(
    [
      [15, 200],
      [23, 200],
      [23, 152],
      [18, 152],
      [18, 192],
      [15, 192],
    ],
    '#4f8f49',
    5,
  );
  fx.line(
    [
      [-6, 46],
      [-6, 140],
    ].map(at),
    '#ffffff',
    4,
  );
};
const ring = (fx, cam, p, r, color, w, z = 0) =>
  fx.line(
    circle(p[0], p[1], r, 28)
      .concat([[p[0] + r, p[1]]])
      .filter(q => Math.abs(q[0]) < HX && Math.abs(q[1]) < HY)
      .map(q => cam([...q, z])),
    color,
    w,
  );
const cross = (fx, p, r, g = 1) => {
  for (const [c, w] of [
    [CREAM, 12],
    [RED, 6],
  ])
    fx.line(
      [
        [p[0] - r * g, p[1] - r * 0.8 * g],
        [p[0] + r * g, p[1] + r * 0.8 * g],
      ],
      c,
      w,
    ).line(
      [
        [p[0] + r * g, p[1] - r * 0.8 * g],
        [p[0] - r * g, p[1] + r * 0.8 * g],
      ],
      c,
      w,
    );
};
/** Where the finger wanders. Smooth, and going around forever. */
const roam = q => [0.62 * Math.sin(q * 1.5 + 0.4), -0.35 + 0.75 * Math.sin(q * 0.95 + 0.2)];
/** First and last picture: a finger drawing on a phone. */
const hook = (fx, q, cam, k = 1) => {
  const p = roam(q);
  body(fx, cam);
  glass(fx, cam, 0.06);
  for (let i = 44; i > 0; i--) {
    const a = roam(q - i * 0.055),
      b = roam(q - (i - 1) * 0.055);
    fx.line([cam([...a, 0.06]), cam([...b, 0.06])], mix('#dcecf8', '#2f86d6', 1 - i / 46), 11 * (1 - i / 60));
  }
  for (const s of [0, 0.5]) {
    const w = (((q * 0.9 + s) % 1) + 1) % 1;
    ring(fx, cam, p, 0.16 + 0.62 * w, mix('#1f5f9c', '#dcecf8', w), 4.5 * (1 - w) + 1, 0.06);
  }
  hand(fx, cam([...p, 0.06]));
};
const TOUCH = [0.31, -0.52],
  HOME = 24; // between wires on purpose

export default {
  still: true,
  title: 'How does your phone feel your finger?',
  source: 'https://en.wikipedia.org/wiki/Touchscreen',
  caption:
    "Your phone doesn't need you to press. It notices what you take.\n\nUnder the glass are two layers of see-through wires. Each place where they cross holds a tiny electric charge, and the screen measures all of them many times a second. You conduct electricity, so a fingertip takes some of that charge away. How much a crossing can hold is called capacitance. The chip then averages the dip around you, so it can place you between two wires. The red cross in this drawing is worked out the same way. Wires, posts and the dip are drawn far too big. Some older screens really do feel pressure, and touch-screen gloves work because their fingertips conduct.\n\nWhat else have you seen set off a touchscreen by accident?",
  vars: { yaw: HOME },
  beats: [
    {
      id: 'hook',
      say: 'How does your phone feel your finger?',
      show: 'How does it\n*feel* your finger?',
      size: 50,
      hold: 0.15,
    },
    {
      id: 'push',
      say: "It isn't the push! Press with a plastic pen, and nothing happens.",
      show: "It isn't\nthe *push*",
      hold: 0.3,
    },
    {
      id: 'grid',
      say: 'Under the glass is a grid of wires you can see right through.',
      show: "There's a\n*hidden* grid",
      to: { yaw: 40 },
      hold: 0.5,
    },
    {
      id: 'charge',
      say: 'Every crossing holds a little charge, and the phone keeps checking it.',
      show: 'Charge at\nevery *crossing*',
      to: { yaw: 32 },
      hold: 0.3,
    },
    {
      id: 'steal',
      say: 'Your finger conducts electricity, so it steals some of that charge!',
      show: 'You *steal*\na little',
      to: { yaw: 26 },
      hold: 0.3,
    },
    { id: 'dip', say: "The phone finds the dip. And that's you!", show: 'The dip\nis *you*', to: { yaw: 8 }, hold: 2 },
    {
      id: 'name',
      say: 'How much charge a crossing can hold is called capacitance.',
      name: ['capacitance', 0.72],
      show: 'It follows\n*you*',
      to: { yaw: 16 },
      hold: 0.5,
    },
    {
      id: 'glove',
      say: 'A thick glove kills the dip. So for winter, get gloves with fingertips that conduct.',
      show: 'Thick gloves?\n*No dip*',
      to: { yaw: 24 },
      hold: 0.5,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      cam = VIEW(v.yaw);
    if (b.id === 'hook') hook(fx, T, cam);
    if (b.id === 'push') {
      body(fx, cam);
      glass(fx, cam, 0.06);
      const p = cam([...TOUCH, 0.06]),
        k = ease((T - 0.3) / 0.5),
        push = clamp((T - 1.5) / 1.6),
        jig = push > 0 && push < 1 ? Math.sin(T * 50) * 1.6 : 0;
      if (k < 1) {
        const h = cam([...roam(2.4), 0.06]);
        fx.fade(1 - k, () => hand(fx, [h[0] + 60 * k, h[1] - 130 * k]));
      }
      if (k > 0) fx.fade(k, () => stylus(fx, [p[0] + 50 * (1 - k) + jig, p[1] - 90 * (1 - k) + 2], 34));
      if (push > 0) {
        const x = 196,
          y = 318,
          l = 34 + 62 * ease(push),
          w = 9 + 9 * push;
        fx.poly(
          [
            [x - w, y],
            [x + w, y],
            [x + w, y + l],
            [x + w * 2.1, y + l],
            [x, y + l + w * 2.4],
            [x - w * 2.1, y + l],
            [x - w, y + l],
          ],
          RED,
          `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`,
        );
      }
      if (T > 2.7) d.note(262, 598, 'nothing', 34 * pop((T - 2.7) / 0.25));
    }
    if (b.id === 'grid') {
      const k = ease((T - 0.2) / 1.3),
        away = ease((T - 1.9) / 1);
      const c = VIEW(v.yaw, 44, lerp(81, 71, k), [270, lerp(468, 517, k)]);
      fx.fade(1, () => body(fx, c, mix('#dcecf8', CREAM, k)));
      if (T < 0.4) {
        const p = c([...TOUCH, 0.06]);
        fx.fade(1 - T / 0.4, () => stylus(fx, p, 34));
      }
      wires(fx, c, { gap: 0.42 * k, rows: clamp((T - 0.4) / 1.5), cols: clamp((T - 1) / 1.5) });
      glass(fx, c, 0.06 + 1.35 * k);
    }
    if (b.id === 'charge') {
      const k = ease(T / 0.8),
        c = VIEW(v.yaw, 44, lerp(71, 81, k), [270, lerp(517, 478, k)]);
      body(fx, c, CREAM);
      fx.fade(ease((T - 0.6) / 0.6), () => strings(fx, c));
      fx.fade(1 - ease((T - 0.8) / 0.5), () => wires(fx, c, { gap: 0.42 * (1 - k) }));
      glass(fx, c, 1.41 + 0.5 * k, 1 - ease(T / 0.5));
      const s = (T - 2.3) * 14;
      posts(fx, c, lost([9, 9], 9, t), {
        up: n => pop((T - 0.7 - rnd(n, 4) * 0.5) / 0.5),
        scan: s > 0 ? NY - 1 - Math.floor(s % (NY + 2)) : -1,
      });
    }
    if (b.id === 'steal') {
      const k = ease((T - 0.1) / 1),
        far = 3 * (1 - k),
        L = lost(TOUCH, far, t),
        c = VIEW(v.yaw, 44, 81, [270, 478]);
      body(fx, c, CREAM);
      strings(fx, c);
      posts(fx, c, L);
      const p = c([...TOUCH, TALL + 0.06 + far * 0.3]);
      hand(fx, p);
      if (k > 0.9)
        for (let i = 0; i < 12; i++) {
          const w = (T * 0.9 + rnd(i, 12)) % 1,
            a = rnd(i, 13) * TAU,
            s = c([TOUCH[0] + Math.cos(a) * 0.7, TOUCH[1] + Math.sin(a) * 0.7, TALL]),
            e = [p[0] + 34, p[1] - 62],
            x = lerp(s[0], e[0], w),
            y = lerp(s[1], e[1], ease(w)) - 22 * Math.sin(w * Math.PI);
          fx.dot(x, y, 7, INK).dot(x, y, 4.8, GOLD);
        }
    }
    if (b.id === 'dip' || b.id === 'name') {
      const dip = b.id === 'dip',
        k = dip ? ease(T / 1) : 1,
        go = dip ? 0 : ease(T / 1),
        q = T * 1.15,
        P = [TOUCH[0] + go * (0.62 * Math.sin(q * 1.5)), TOUCH[1] + go * (0.95 * Math.sin(q * 0.9))],
        L = lost(P, 0, t),
        F = find(L),
        c = VIEW(v.yaw, lerp(44, 54, k), dip ? lerp(81, 85, k) : lerp(85, 81, ease(T / 0.8)), [
          270,
          dip ? lerp(478, 462, k) : lerp(462, 474, ease(T / 0.8)),
        ]);
      body(fx, c, CREAM);
      strings(fx, c);
      posts(fx, c, L);
      const p = c([...P, TALL + 0.06]);
      if (k < 0.5) fx.fade(1 - k * 2, () => hand(fx, p));
      if (k > 0.3)
        fx.fade((k - 0.3) / 0.7, () => {
          for (let i = 0; i < 16; i += 2) {
            const at = w => c([P[0] + Math.cos((w / 16) * TAU) * 0.62, P[1] + Math.sin((w / 16) * TAU) * 0.62, 0.16]);
            for (const [col, wd] of [
              [CREAM, 7],
              [INK, 3.4],
            ])
              fx.line([at(i), at(i + 0.6), at(i + 1.2)], col, wd);
          }
        }); /* where the fingertip rests on the glass */
      const g = dip ? pop((T - 1.5) / 0.3) : 1;
      if (g > 0) {
        const m = c([...F, 0.16]);
        cross(fx, m, 17, g);
        if (dip && T > 1.6) fx.shine(...m, 34, RED, T, { n: 14, long: 0.4, width: 3 });
      }
      if (dip) fx.burst(...c([...F, 0.16]), (T - 1.5) / 0.6, 90);
    }
    if (b.id === 'glove') {
      const k = ease((T - 0.5) / 0.8),
        c = VIEW(v.yaw, lerp(54, 44, ease(T / 0.8)), 81, [270, lerp(474, 478, ease(T / 0.8))]),
        L = lost(TOUCH, 2.6 * k, t);
      body(fx, c, CREAM);
      strings(fx, c);
      posts(fx, c, L);
      const p = c([...TOUCH, TALL + 0.06]);
      fx.fade(ease(T / 0.3), () => hand(fx, [p[0], p[1] - 60 * Math.sin(Math.PI * clamp(T / 1.1))], { glove: k }));
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.7),
        q = T - b.len;
      if (k < 1) {
        const c = VIEW(v.yaw, 44, 81, [270, lerp(478, 468, k)]);
        body(fx, c, mix(CREAM, '#dcecf8', k));
        posts(fx, c, lost([9, 9], 9, t), { up: () => 1 - k });
        glass(fx, c, lerp(1.4, 0.06, k), k);
        const g = c([...TOUCH, lerp(TALL, 0.06, k)]),
          h = cam([...roam(q), 0.06]);
        hand(fx, [lerp(g[0], h[0], k), lerp(g[1], h[1], k) - 40 * Math.sin(k * Math.PI)], {
          glove: clamp(1 - k * 2.5),
        });
      } else hook(fx, q, cam);
    }
  },
};
if (process.argv.includes('--facts')) {
  let worst = 0;
  for (let i = 0; i < 400; i++) {
    const p = [(rnd(i, 1) - 0.5) * 1.8, (rnd(i, 2) - 0.5) * 3],
      f = find(lost(p, 0, i));
    worst = Math.max(worst, Math.hypot(f[0] - p[0], f[1] - p[1]) / GAP);
  }
  console.log('worst miss:', worst.toFixed(3), 'of a grid step; gloved:', find(lost(TOUCH, 2.6)));
  if (worst > 0.2) process.exit(1);
}
