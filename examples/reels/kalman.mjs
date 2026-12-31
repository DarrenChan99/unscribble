// A robot driving laps in a room, really simulated, with a real extended Kalman filter: it tracks place and heading. (NASA notes that this kind is usually just called the Kalman filter.)
// Our example numbers: it drives 1 m/s and updates 20 times a second. Its wheels misread distance by 3% and its turning drifts 1.4 degrees a second, plus random slip. A camera on the wall reports 4 times a second, off by about 45 cm in distance and 15 cm sideways.
// The hills are the filter's own numbers after 5 seconds without the camera, then one look. Green is the two hills multiplied, scaled so it holds the same total as each of them. node reels/kalman.mjs --facts checks that the peak of the product is where the filter says.
import { CREAM, INK, camera, clamp, ease, lerp, mix, pop } from '../../engine/fx.mjs';
import { BLUE, GOLD, RED, DEG, rig } from './pendulum.mjs';
const GREEN = '#5fb35a',
  DT = 0.05,
  LAPS = 60,
  EYE = [0, 3.4];

// ---- chance that comes out the same every time
const dice = seed => {
  let a = seed;
  const one = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => Math.sqrt(-2 * Math.log(1 - one())) * Math.cos(6.283185 * one());
};
const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, q, k) => s + q * B[k][j], 0))),
  turn = A => A[0].map((_, j) => A.map(r => r[j])),
  add = (A, B, k = 1) => A.map((r, i) => r.map((q, j) => q + k * B[i][j])),
  inv = ([[a, b], [c, d]]) => {
    const D = a * d - b * c;
    return [
      [d / D, -b / D],
      [-c / D, a / D],
    ];
  };
// ---- the true drive: a bean-shaped lap, at a steady 1 m/s
const bean = q => {
    const r = 1.75 + 0.3 * Math.cos(2 * q + 0.5) + 0.2 * Math.sin(3 * q);
    return [r * 1.2 * Math.cos(q), r * 0.95 * Math.sin(q)];
  },
  TRUE = (() => {
    let q = -1.9,
      out = [];
    for (let i = 0; i < LAPS / DT; i++) {
      const p = bean(q),
        n = bean(q + 1e-4),
        v = Math.hypot(n[0] - p[0], n[1] - p[1]) / 1e-4;
      out.push([...p, Math.atan2(n[1] - p[1], n[0] - p[0])]);
      q += DT / v;
    }
    return out;
  })(),
  wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
/** How wrong the camera is at this place: far more in distance than sideways. */
const blur = ([x, y]) => {
  const a = Math.atan2(y - EYE[1], x - EYE[0]),
    c = Math.cos(a),
    s = Math.sin(a),
    f = 0.45 ** 2,
    w = 0.15 ** 2;
  return [
    [c * c * f + s * s * w, c * s * (f - w)],
    [c * s * (f - w), s * s * f + c * c * w],
  ];
};
const drive = seed => {
  const g = dice(seed),
    W = [TRUE[0].slice()],
    K = [TRUE[0].slice()],
    C = [],
    LOOK = [],
    SIZE = [],
    Q = [
      [0.05 ** 2 * DT, 0, 0],
      [0, 0.05 ** 2 * DT, 0],
      [0, 0, 0.09 ** 2 * DT],
    ];
  let P = [
      [0.01, 0, 0],
      [0, 0.01, 0],
      [0, 0, 0.003],
    ],
    best = null;
  const move = (s, d, w) => [s[0] + Math.cos(s[2] + w / 2) * d, s[1] + Math.sin(s[2] + w / 2) * d, s[2] + w],
    grow = (P, s, d, w) => {
      const F = [
        [1, 0, -Math.sin(s[2] + w / 2) * d],
        [0, 1, Math.cos(s[2] + w / 2) * d],
        [0, 0, 1],
      ];
      return add(mul(mul(F, P), turn(F)), Q);
    };
  const blend = (s, P, z) => {
    const R = blur(z),
      S = add(
        P.slice(0, 2).map(r => r.slice(0, 2)),
        R,
      ),
      G = mul(
        P.map(r => r.slice(0, 2)),
        inv(S),
      ),
      e = [[z[0] - s[0]], [z[1] - s[1]]],
      m = mul(G, e);
    return [s.map((q, i) => q + m[i][0]), add(P, mul(G, P.slice(0, 2)), -1)];
  };
  for (let i = 1; i < TRUE.length; i++) {
    const a = TRUE[i - 1],
      b = TRUE[i],
      d = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.03 + g() * 0.03 * Math.sqrt(DT),
      w = wrap(b[2] - a[2]) + 1.4 * DEG * DT + g() * 0.04 * Math.sqrt(DT);
    W.push(move(W[i - 1], d, w));
    P = grow(P, K[i - 1], d, w);
    let s = move(K[i - 1], d, w);
    LOOK.push([d, w]);
    if (i % 5 === 0) {
      const R = blur(b),
        l = Math.sqrt(R[0][0]),
        m = R[0][1] / l,
        n = Math.sqrt(R[1][1] - m * m),
        u = g(),
        v = g(),
        z = [b[0] + l * u, b[1] + m * u + n * v];
      C.push([i * DT, ...z]);
      [s, P] = blend(s, P, z);
    }
    K.push(s);
    SIZE.push(P);
  }
  // the picture with the hills: the filter goes 5 s without the camera, then looks once
  for (let k = 0; k < C.length; k++) {
    const i = Math.round(C[k][0] / DT),
      from = i - 100;
    if (from < 100) continue;
    let s = K[from],
      P = SIZE[from - 1];
    for (let j = from + 1; j <= i; j++) {
      const [d, w] = LOOK[j - 1];
      P = grow(P, s, d, w);
      s = move(s, d, w);
    }
    const z = C[k].slice(1),
      R = blur(z),
      [out, small] = blend(s, P, z),
      A = P.slice(0, 2).map(r => r.slice(0, 2)),
      ax = M => 0.5 * Math.atan2(2 * M[0][1], M[0][0] - M[1][1]),
      cross = Math.abs(Math.sin(ax(A) - ax(R))),
      gap = Math.hypot(z[0] - s[0], z[1] - s[1]),
      long = M => {
        const h = (M[0][0] + M[1][1]) / 2,
          q = Math.hypot((M[0][0] - M[1][1]) / 2, M[0][1]);
        return Math.sqrt((h + q) / (h - q));
      },
      mark =
        cross * Math.min(3, long(A)) - 2 * Math.abs(gap - 0.75) - Math.hypot(out[0] - TRUE[i][0], out[1] - TRUE[i][1]);
    if (!best || mark > best.mark)
      best = {
        mark,
        t: C[k][0],
        guess: s.slice(0, 2),
        A,
        look: z,
        R,
        out: out.slice(0, 2),
        small: small.slice(0, 2).map(r => r.slice(0, 2)),
        true: TRUE[i],
      };
  }
  return { W, K, C, best };
};
const { W: WHEEL, K: KAL, C: CAM, best: B } = drive(11);
const at = (R, t) => {
    const i = clamp(t / DT, 0, R.length - 1.001),
      k = Math.floor(i);
    return R[k].map((q, j) => lerp(q, R[k + 1][j], i - k));
  },
  seen = t => CAM[clamp(Math.floor(t / 0.25 + 1e-6) - 1, 0, CAM.length - 1)],
  gapAt = (R, t) => {
    const a = at(R, t),
      b = at(TRUE, t);
    return Math.hypot(a[0] - b[0], a[1] - b[1]);
  };
const bell = (m, C) => {
    const I = inv(C),
      k = 1 / (2 * Math.PI * Math.sqrt(C[0][0] * C[1][1] - C[0][1] ** 2));
    return (x, y) => {
      const a = x - m[0],
        b = y - m[1];
      return k * Math.exp(-0.5 * (a * a * I[0][0] + 2 * a * b * I[0][1] + b * b * I[1][1]));
    };
  },
  one = bell(B.guess, B.A),
  two = bell(B.look, B.R),
  both = bell(B.out, B.small);

// ---- the room
const EDGED = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`,
  ROOM = [2.75, 2.35],
  VIEW = (yaw = -13) => camera({ at: [274, 508], scale: 77, yaw, pitch: 50, persp: 14 });
const room = (fx, cam, eye = 0) => {
  const [x, y] = ROOM;
  fx.poly(
    [
      [-x, -y, 0],
      [x, -y, 0],
      [x, y, 0],
      [-x, y, 0],
    ].map(cam),
    '#efe6d0',
    EDGED,
  );
  for (let i = -2.5; i < x; i += 0.5) fx.line([cam([i, -y, 0]), cam([i, y, 0])], '#ddd1b4', 1.5);
  for (let i = -2; i < y; i += 0.5) fx.line([cam([-x, i, 0]), cam([x, i, 0])], '#ddd1b4', 1.5);
};
const track = (fx, cam, R, a, b, color, { dash = false, w = 5 } = {}) => {
  const P = [];
  for (let t = Math.max(0, a); t <= b; t += DT) P.push(cam([...at(R, t).slice(0, 2), 0]));
  if (P.length < 2) return;
  if (dash) {
    for (let i = 0; i < P.length - 3; i += 6) fx.line(P.slice(i, i + 4), INK, 2.8);
  } else fx.line(P, INK, w + 3.4).line(P, color, w);
};
const cart = (fx, cam, s, t, o = {}) => {
  const p = cam([s[0], s[1], 0]),
    v = s[2] === undefined ? 0 : cam([s[0] + Math.cos(s[2]), s[1] + Math.sin(s[2]), 0])[0] - p[0];
  rig(fx, [p[0], p[1] + 8], 0, {
    S: 1,
    long: 0.001,
    bob: 0.01,
    k: 0.58,
    color: '#a7b0c0',
    roll: t * 9,
    look: clamp(v / 40, -1, 1),
    ...o,
  });
  return p;
};
/** A pin standing where the robot believes it is. */
const pin = (fx, p, color, k = 1) => {
  fx.line(
    [
      [p[0], p[1]],
      [p[0], p[1] - 52 * k],
    ],
    INK,
    6,
  ).ball(p[0], p[1] - 62 * k, 13 * k, color, 4);
};
const asks = (fx, p, t) => {
  const y = p[1] - 104 + 5 * Math.sin(t * 5);
  fx.word(p[0], y, '?', 52, { color: CREAM });
  fx.line(
    [
      [p[0] - 1, y],
      [p[0], y],
    ],
    CREAM,
    1,
  ).word(p[0], y, '?', 50, { color: RED, turn: 8 * Math.sin(t * 3) });
};
const START = 38.7,
  hook = (fx, q) => {
    const t = START + q,
      cam = VIEW();
    room(fx, cam);
    track(fx, cam, TRUE, t - 4, t, INK, { dash: true });
    const c = seen(t),
      w = at(WHEEL, t);
    pin(fx, cam([c[1], c[2], 0]), BLUE);
    pin(fx, cam([w[0], w[1], 0]), GOLD);
    asks(fx, cart(fx, cam, at(TRUE, t), t), q);
  };

// ---- the hills
const N = 60,
  HALF = 2,
  HI = both(...B.out),
  MID = B.out,
  tones = {
    gold: ['#d99200', '#ffc233', '#ffdf85'],
    blue: ['#2f7fc4', '#5aaae8', '#a3d3f5'],
    green: ['#3f8f3d', '#66bd60', '#a5dd9b'],
  };
const hills = (fx, cam, f) => {
  // f(x, y) gives [height in meters, which color]
  const c = (i, h = HALF) => ((i / N) * 2 - 1) * h,
    G = Array.from({ length: N + 1 }, (_, i) =>
      Array.from({ length: N + 1 }, (_, j) => {
        const x = c(i),
          y = c(j),
          [z, k] = f(MID[0] + x, MID[1] + y);
        return { p: cam([x, y, z]), z, k };
      }),
    ),
    Q = [];
  fx.poly(
    [
      [-HALF, -HALF, 0],
      [HALF, -HALF, 0],
      [HALF, HALF, 0],
      [-HALF, HALF, 0],
    ].map(cam),
    '#efe6d0',
    EDGED,
  );
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const a = G[i][j],
        b = G[i + 1][j],
        e = G[i + 1][j + 1],
        g = G[i][j + 1],
        z = Math.max(a.z, b.z, e.z, g.z);
      if (z < 0.012) continue;
      const slope = 1.6 * (b.z - a.z + e.z - g.z) * 0.8 + 1.6 * (g.z - a.z + e.z - b.z) * -0.6;
      Q.push([
        (a.p[2] + e.p[2]) / 2,
        [a.p, b.p, e.p, g.p],
        tones[a.k][slope > 0.035 ? 2 : slope < -0.035 ? 0 : 1],
        i,
        j,
      ]);
    }
  Q.sort((a, b) => b[0] - a[0]);
  for (const [, P, color, , j] of Q) {
    fx.poly(P, color, `stroke="${color}" stroke-width=".9"`);
    if (j % 3 === 0) fx.line([P[0], P[1]], INK, 1.3);
  }
};
const TOP = 2.75,
  PEAK = TOP / HI,
  SPUN = yaw => camera({ at: [270, 560], scale: 90, yaw, pitch: 35, persp: 12 });
/** u1, u2: how far each hill has risen. m: 0 for two hills, 1 for their product. */
const land = (u1, u2, m) => (x, y) => {
  const a = one(x, y) * PEAK * u1,
    b = two(x, y) * PEAK * u2,
    g = both(x, y) * PEAK,
    two2 = Math.max(a, b);
  return [lerp(two2, g, m), m > 0.5 ? 'green' : b > a ? 'blue' : 'gold'];
};

// ---- the same rule at a bus stop: two friends guess the wait. Green is their guesses multiplied, worked out the same way
const SURE = [6, 2.5],
  SHAKY = [12, 4],
  MIX = (() => {
    const a = 1 / SURE[1] ** 2,
      c = 1 / SHAKY[1] ** 2;
    return [(SURE[0] * a + SHAKY[0] * c) / (a + c), Math.sqrt(1 / (a + c))];
  })();
const friend = (fx, x, y, hair, sure) => {
  const R = 27,
    arc = (r, a, b, cy = y, k = 1) =>
      Array.from({ length: 11 }, (_, i) => {
        const q = lerp(a, b, i / 10) * DEG;
        return [x + Math.cos(q) * r, cy + Math.sin(q) * r * k];
      });
  fx.dot(x, y, R, '#ffdcb8')
    .poly([...arc(R, 185, 355), [x + 13, y - 11], [x - 8, y - 15]], hair)
    .pen(
      arc(R, 0, 360)
        .slice(0, 10)
        .concat(arc(R, 324, 360)),
      INK,
      3,
      4,
      1,
      0.3,
    );
  for (const s of [-1, 1]) fx.dot(x + s * 9, y - 1, 3.2, INK);
  if (sure) fx.line(arc(11, 20, 160, y + 5), INK, 3);
  else
    fx.line(
      [-10, -5, 0, 5, 10].map((q, i) => [x + q, y + 13 + (i % 2 ? -2.5 : 2.5)]),
      INK,
      3,
    );
};
const friends = (fx, d, T, len) => {
  const y = 640,
    X = m => 48 + m * 24.6,
    H = 1300,
    curve = ([m, s]) =>
      Array.from({ length: 73 }, (_, i) => {
        const x = i / 4;
        return [X(x), y - (H * Math.exp(-0.5 * ((x - m) / s) ** 2)) / s / 2.5066];
      }),
    show = (g, k, color, w = 5) => {
      if (k <= 0) return;
      const P = curve(g).map(p => [p[0], lerp(y, p[1], k)]);
      fx.poly([...P, [X(18), y], [X(0), y]], mix(color, CREAM, 0.5));
      for (let i = 2; i < P.length; i += 2)
        if (y - P[i][1] > 5) fx.line([[P[i][0], y], P[i]], mix(color, INK, 0.12), 2);
      fx.line(P, INK, w + 4).line(P, color, w);
    };
  const a = pop((T - 0.1) / 0.5),
    c = pop((T - 0.8) / 0.5),
    m = pop((T - len * 0.52) / 0.6);
  show(SHAKY, a, GOLD);
  show(SURE, c, BLUE);
  show(MIX, m, GREEN, 6);
  fx.pen(
    [
      [40, y],
      [500, y],
    ],
    INK,
    3,
    2,
    1,
    0.4,
  );
  for (const q of [0, 5, 10, 15]) {
    fx.line(
      [
        [X(q), y],
        [X(q), y + 9],
      ],
      INK,
      3,
    );
    d.note(X(q), y + 34, String(q), 24);
  }
  d.note(270, 704, 'minutes till the bus', 24);
  fx.fade(a, () => friend(fx, 440, 408, '#6b4a36', false));
  fx.fade(c, () => friend(fx, 92, 372, '#e0a63a', true));
  if (a > 0.6) d.note(440, 466, 'not sure', 24);
  if (c > 0.6) d.note(92, 430, 'pretty sure', 24);
  if (m > 0.9) {
    const top = [X(MIX[0]), y - H / MIX[1] / 2.5066];
    pin(fx, top, RED, 0.8);
    d.note(top[0], top[1] - 74, 'best guess', 26, '*');
  }
};

export default {
  still: true,
  title: 'How does a robot know where it is?',
  source: 'https://docs.wpilib.org/en/stable/docs/software/advanced-controls/state-space/state-space-observers.html', // the blend, step by step: https://web.mit.edu/kirtley/kirtley/binlustuff/literature/control/Kalman%20filter.pdf. The kind used here, and its name: https://ntrs.nasa.gov/citations/19860003843
  caption:
    "Every sensor on a robot is a little wrong. The trick is knowing how wrong.\n\nThis robot is a simulation, sped up in places. Its wheels lose track slowly, because every bit of slip adds up. Its camera never loses track, but each look is off by half a meter or so. A Kalman filter keeps a guess and also how sure it is, which is the hill. Each new look gets multiplied in, so the surer one counts for more. Over a minute the wheels alone were usually off by 1.3 m, the camera by 0.5 m, and the blend by 0.2 m. For the hills we hid the camera for 5 seconds first, so you can see the wheel hill spread. All sizes are our example. The blend is only as good as the filter's idea of how wrong each sensor is.\n\nWhich two bad guesses in your life would make one good one?",
  vars: { yaw: -30 },
  beats: [
    {
      id: 'hook',
      say: 'How does a robot know where it is?',
      show: 'How does a robot\nknow *where* it is?',
      size: 50,
      hold: 0.15,
    },
    {
      id: 'wheels',
      say: "It counts its wheel turns, but wheels slip, so it drifts. Now it thinks it's over here!",
      show: 'Wheels\n*drift*',
      hold: 0.5,
    },
    {
      id: 'camera',
      say: 'So you add a camera. It never drifts, but it jumps all over!',
      show: 'Cameras\n*jump*',
      hold: 0.6,
    },
    {
      id: 'hill',
      say: "So don't draw a dot, draw a hill! Where it's tall, the robot is probably there.",
      show: 'Not a dot.\nA *hill*',
      to: { yaw: 8 },
      hold: 0.4,
    },
    {
      id: 'blend',
      say: 'The wheels make one hill, and the camera makes another. Multiply them, and up comes one sharp peak!',
      show: 'Two maybes,\none *peak*',
      to: { yaw: 20 },
      hold: 2.2,
    },
    {
      id: 'name',
      say: "That's called a Kalman filter. It guesses, looks, and blends, again and again.",
      show: 'Guess. Look.\n*Blend.*',
      name: ['Kalman filter', 0.1],
      hold: 0.9,
    },
    {
      id: 'use',
      say: "If you have two shaky guesses, don't pick one. Blend them, and lean toward the surer one.",
      show: 'Lean toward\nthe *surer* one',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      cam = VIEW(),
      far = x => `off by ${x.toFixed(1)} m`;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'wheels') {
      const u = 6 + (T / b.len) * 15;
      room(fx, cam);
      track(fx, cam, TRUE, u - 9, u, INK, { dash: true });
      track(fx, cam, WHEEL, u - 9, u, GOLD);
      const p = cart(fx, cam, at(TRUE, u), u);
      pin(fx, cam([...at(WHEEL, u).slice(0, 2), 0]), GOLD);
      if (T > 2) d.note(270, 282, far(gapAt(WHEEL, u)), 27, '*');
    }
    if (b.id === 'camera') {
      const u = 21 + T * 1.4;
      room(fx, cam);
      track(fx, cam, TRUE, u - 9, u, INK, { dash: true });
      const L = CAM.filter(c => c[0] <= u && c[0] > 21);
      for (const c of L) {
        const p = cam([c[1], c[2], 0]);
        fx.dot(p[0], p[1], 6.5, INK).dot(p[0], p[1], 4.2, BLUE);
      }
      cart(fx, cam, at(TRUE, u), u);
      if (L.length) {
        const c = L.at(-1);
        pin(fx, cam([c[1], c[2], 0]), BLUE);
      }
    }
    if (b.id === 'hill') {
      const k = pop((T - 1.9) / 0.9),
        c = SPUN(v.yaw);
      hills(fx, c, land(k, 0, 0));
      const m = [B.guess[0] - MID[0], B.guess[1] - MID[1]],
        p = c([...m, one(...B.guess) * PEAK * k]);
      pin(fx, p, GOLD, 1.1);
    }
    if (b.id === 'blend') {
      const k = pop((T - 1.4) / 0.8),
        m = ease((T - 3.4) / 1),
        c = SPUN(v.yaw);
      hills(fx, c, land(1, k, m));
      if (m >= 1) {
        const p = c([0, 0, TOP]);
        pin(fx, p, RED, 1);
        fx.shine(p[0], p[1] - 62, 24, RED, T, { n: 14, long: 0.5, width: 3.4 });
      }
    }
    if (b.id === 'name') {
      const u = 24 + T * 2;
      room(fx, cam);
      track(fx, cam, TRUE, u - 8, u, INK, { dash: true });
      track(fx, cam, KAL, u - 8, u, GREEN);
      for (const c of CAM.filter(c => c[0] <= u && c[0] > u - 1.6)) {
        const p = cam([c[1], c[2], 0]);
        fx.dot(p[0], p[1], 6, INK).dot(p[0], p[1], 3.8, BLUE);
      }
      cart(fx, cam, at(TRUE, u), u);
      pin(fx, cam([...at(KAL, u).slice(0, 2), 0]), GREEN);
      if (T > 1.6) d.note(270, 312, far(gapAt(KAL, u)), 27, '*');
    }
    if (b.id === 'use') friends(fx, d, T, b.len);
    if (b.id === 'loop') fx.fade(ease(T / 0.5), () => hook(fx, T - b.len));
  },
};
if (process.argv.includes('--facts')) {
  const E = R => {
      const e = TRUE.map((_, i) => gapAt(R, i * DT));
      return [Math.max(...e).toFixed(2), Math.sqrt(e.reduce((a, q) => a + q * q, 0) / e.length).toFixed(3)];
    },
    C = CAM.map(c => {
      const p = at(TRUE, c[0]);
      return Math.hypot(c[1] - p[0], c[2] - p[1]);
    });
  console.log(
    'worst and usual miss in m | wheels',
    E(WHEEL),
    '| camera',
    Math.max(...C).toFixed(2),
    Math.sqrt(C.reduce((a, q) => a + q * q, 0) / C.length).toFixed(3),
    '| filter',
    E(KAL),
    '| wheels at 5, 10, 17 s',
    [5, 10, 17].map(t => gapAt(WHEEL, t).toFixed(2)).join(' '),
  );
  let top = [0],
    sum = 0,
    sg = 0;
  for (let x = -3; x < 3; x += 0.02)
    for (let y = -3; y < 3; y += 0.02) {
      const p = one(B.out[0] + x, B.out[1] + y) * two(B.out[0] + x, B.out[1] + y);
      sum += p * 4e-4;
      sg += both(B.out[0] + x, B.out[1] + y) * 4e-4;
      if (p > top[0]) top = [p, x, y];
    }
  console.log(
    'hills at',
    B.t.toFixed(1),
    's: guess',
    B.guess.map(q => q.toFixed(2)),
    'look',
    B.look.map(q => q.toFixed(2)),
    'blend',
    B.out.map(q => q.toFixed(2)),
    'truth',
    B.true.slice(0, 2).map(q => q.toFixed(2)),
    '| peaks',
    one(...B.guess).toFixed(2),
    two(...B.look).toFixed(2),
    HI.toFixed(2),
    '| product peaks',
    Math.hypot(top[1], top[2]).toFixed(3),
    'm from the filter, height',
    (top[0] / sum).toFixed(2),
    'volume',
    sg.toFixed(3),
  );
  if (Math.hypot(top[1], top[2]) > 0.03 || Math.abs(top[0] / sum / HI - 1) > 0.02) process.exit(1);
}
