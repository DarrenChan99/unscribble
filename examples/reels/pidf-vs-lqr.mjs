// PIDF and LQR on the same simulated cart (pendulum.mjs): same 12 newton motor, same 30 ms motor lag, same 20 ms late sensors, same tap.
// How the PIDs were tuned: a search over a grid of gains, not by eye. The cart's PID had to land a 40 cm hop fastest with under 2 cm of overshoot. The stick's PID had to hold the lean smallest for the longest. node reels/pidf-vs-lqr.mjs --tune runs both searches again.
// The F is told a cart 10% lighter than it is, on purpose, since nobody knows a weight exactly. It looks 30 ms ahead to cover the motor's lag. Both cart runs compare against where the flag was when the sensor looked.
// Being fair: two PIDs, one for the cart on top of one for the lean, also bring everything home. After 750 tries they score a little better than LQR here, since LQR's math leaves out the lag. --facts prints it. The fall off the table is drawn, not simulated.
import { CREAM, INK, camera, clamp, ease, lerp, mix, pop } from '../../engine/fx.mjs';
import {
  BLUE,
  GOLD,
  RED,
  DEG,
  CART,
  DRAG,
  LIMIT,
  LONG,
  TICK,
  at,
  floor,
  lqr,
  rig,
  robot,
  run,
  sweep,
  tapper,
} from './pendulum.mjs';

// ---- one thing to control: the cart, no stick, under a flag that keeps moving
const SWAY = 0.4,
  W = Math.PI,
  flag = t => SWAY * ease(t) * Math.sin(W * t),
  slope = (f, t) => (f(t + 0.005) - f(t - 0.005)) / 0.01,
  going = t => slope(flag, t),
  pushing = t => slope(going, t),
  BARE = { bob: 0, stick: 1e9 }; // a stick that weighs nothing and can't tip
const KP = 60,
  KI = 0,
  KD = 12,
  pid = (goal, [p, i, d] = [KP, KI, KD]) => {
    let sum = 0;
    return (s, t) => {
      const miss = goal(t) - s[0];
      sum = clamp(sum + i * miss * TICK, -3, 3);
      return p * miss + sum + d * (slope(goal, t) - s[1]);
    };
  };
const seen = t => flag(t - 0.02),
  ahead = t => 0.9 * CART * pushing(t + 0.03) + DRAG * going(t + 0.03),
  fix = pid(seen);
const MISSES = run(pid(seen), { ...BARE, long: 9 }),
  PIDF = run((s, t) => fix(s, t) + ahead(t), { ...BARE, long: 9 }),
  off = R => Math.max(...R.slice(200).map((s, i) => Math.abs(flag((i + 200) * TICK) - s[0])));
// ---- two things tangled together: the same tap for both
const TAP = 1.2,
  KICK = { kicks: [[0, TAP]], long: 6 },
  lean = ([p, i, d]) => {
    let sum = 0;
    return s => {
      sum += i * s[2] * TICK;
      return p * s[2] + d * s[3] + sum;
    };
  },
  ONLY = run(lean([60, 50, 10]), KICK),
  BOTH = run(robot, KICK),
  TABLE = 1,
  EDGE = ONLY.findIndex(s => Math.abs(s[0]) > TABLE) * TICK;
const LONGER = 1,
  FOOLED = run(robot, { ...KICK, stick: LONGER }),
  TOLD = lqr([10, 1, 10, 1], 0.1, LONGER),
  WISE = run(s => -TOLD.K.reduce((a, k, i) => a + k * s[i], 0), { ...KICK, stick: LONGER });
// ---- first and last picture: a stick on a cart that has to go where the flag hops
const HOP = t => (Math.floor(t / 1.7) % 2 ? 0.26 : -0.26),
  hop = t => {
    const k = Math.floor(t / 1.7) * 1.7;
    return lerp(HOP(k - 0.1), HOP(k + 0.1), pop((t - k) / 0.3));
  },
  SHOW = run((s, t) => robot([s[0] - HOP(t), ...s.slice(1)]), { long: 14 }),
  START = 7.7;

const Y = 640,
  S = 460;
const pennant = (fx, x, y, tall = 90) => {
  fx.line(
    [
      [x, y],
      [x, y - tall],
    ],
    INK,
    7,
  ).line(
    [
      [x, y],
      [x, y - tall],
    ],
    '#e9dcc0',
    3.4,
  );
  const P = [
    [x + 2, y - tall],
    [x + 46, y - tall + 15],
    [x + 2, y - tall + 31],
  ];
  fx.poly(P, RED).pen(P, INK, 3, 4, 1, 0.5, true);
};
const arrow = (fx, x, y, l, color, w = 12) => {
  if (Math.abs(l) < 8) return;
  const s = Math.sign(l),
    h = Math.min(20, Math.abs(l) * 0.7),
    b = l - s * h,
    P = [
      [0, -w / 2],
      [b, -w / 2],
      [b, -w],
      [l, 0],
      [b, w],
      [b, w / 2],
      [0, w / 2],
    ].map(p => [x + p[0], y + p[1]]);
  fx.poly(P, color, `stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"`);
};
const hook = (fx, q) => {
  const t = START + q,
    s = at(SHOW, t);
  const x = 270 + hop(t) * S;
  fx.line(
    [
      [x, Y - 4],
      [x, Y + 3],
    ],
    INK,
    5,
  );
  pennant(fx, x, Y, 176);
  floor(fx, Y);
  rig(fx, [270 + s[0] * S, Y], s[2], { S, roll: s[0] * 12 });
};
/** The cart under the flag, with a paper strip running out below that keeps both paths: dashes for the flag, blue for the cart. The red is the miss. */
const strip = (fx, d, R, t, { k = 1, y = 480, arrows = 0 } = {}) => {
  const Z = 390,
    s = at(R, t),
    X = m => 270 + m * Z,
    y0 = y + 24,
    low = 704,
    V = 84,
    A = [],
    B = [];
  for (let u = 0; u < (low - y0) / V && t - u > 0; u += 0.02) {
    A.push([X(flag(t - u)), y0 + u * V]);
    B.push([X(at(R, t - u)[0]), y0 + u * V]);
  }
  fx.fade(k, () => {
    fx.line(B, INK, 9).line(B, BLUE, 5.4);
    if (A.length > 2) fx.poly([...A, ...[...B].reverse()], RED);
    for (let i = 0; i < A.length - 4; i += 7) fx.line(A.slice(i, i + 4), INK, 3);
    pennant(fx, X(flag(t)), y - 40, 104);
    floor(fx, y, 0, Z);
    rig(fx, [X(s[0]), y], 0, {
      S: Z,
      long: 0.0001,
      bob: 0.01,
      roll: s[0] * 12,
      look: clamp((flag(t) - s[0]) * 14, -1, 1),
    });
    if (arrows > 0) {
      const f = ahead(t),
        e = s[4] - f,
        x = X(s[0]);
      fx.fade(arrows, () => {
        arrow(fx, x + Math.sign(f) * 66, y - 48, f * 22, GOLD, 20);
        arrow(fx, x + Math.sign(e) * 66, y - 17, e * 22, RED, 11);
      });
      if (arrows > 0.5 && Math.abs(f) > 1.6) d.note(x + Math.sign(f) * (66 + Math.abs(f) * 10), y - 74, 'F', 27);
    }
  });
};
const EDGED = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
/** A table one meter each way, seen from the side. */
const table = (fx, y, m) => {
  const w = TABLE * m,
    P = [
      [270 - w, y],
      [270 + w, y],
      [270 + w, y + 16],
      [270 - w, y + 16],
    ];
  fx.poly(P, '#e9b872', EDGED);
  for (const q of [-1, 1]) {
    const x = 270 + q * (w - 34),
      L = [
        [x - 8, y + 17],
        [x + 8, y + 17],
        [x + 6, y + 92],
        [x - 6, y + 92],
      ];
    fx.poly(L, '#d39d55', EDGED);
  }
};
// ---- the same tap, with time running away behind the carts
const M = 212,
  PACE = 0.95,
  RACE = 3,
  ribbon = (fx, cam, R, now, end, color) => {
    const dark = mix(color, INK, 0.28),
      pale = mix(color, '#ffffff', 0.3),
      n = 0.05,
      e = Math.min(now, end),
      foot = t => {
        const s = at(R, t);
        return cam([s[0], (now - t) * PACE, 0]);
      },
      top = t => {
        const s = at(R, t);
        return cam([s[0] + Math.sin(s[2]) * LONG, (now - t) * PACE, Math.cos(s[2]) * LONG]);
      };
    const A = [],
      B = [];
    for (let t = 0; t < e; t += n) {
      const u = Math.min(e, t + n),
        P = [foot(t), foot(u), top(u), top(t)],
        w = at(R, u)[3];
      fx.poly(
        P,
        w > 0.12 ? pale : w < -0.12 ? dark : color,
        `stroke="${w > 0.12 ? pale : w < -0.12 ? dark : color}" stroke-width="1"`,
      );
      if (!A.length) {
        A.push(foot(0));
        B.push(top(0));
      }
      A.push(foot(u));
      B.push(top(u));
      if (Math.round(t / n) % 2 === 0) fx.line([foot(t), top(t)], mix(color, INK, 0.62), 1.6);
    }
    if (A.length > 1) fx.line(A, INK, 3).line(B, INK, 7).line(B, RED, 3.6);
  };
const race = (fx, now, k = 1) => {
  const cam = camera({ at: [258, 652], scale: M, yaw: -9, pitch: 35, persp: 7 }),
    far = RACE * PACE + 0.15,
    T = [
      [-TABLE, -0.18, 0],
      [TABLE, -0.18, 0],
      [TABLE, far, 0],
      [-TABLE, far, 0],
    ].map(cam),
    low = [
      [-TABLE, -0.18, -0.09],
      [TABLE, -0.18, -0.09],
      [TABLE, -0.18, 0],
      [-TABLE, -0.18, 0],
    ].map(cam),
    L = [
      [-TABLE, -0.18, -0.09],
      [-TABLE, far, -0.09],
      [-TABLE, far, 0],
      [-TABLE, -0.18, 0],
    ].map(cam);
  fx.fade(k, () => {
    fx.poly(L, '#d39d55', EDGED).poly(T, '#f3dcae', EDGED).poly(low, '#d39d55', EDGED);
    for (let x = -0.75; x < 1; x += 0.25) fx.line([cam([x, -0.18, 0]), cam([x, far, 0])], '#d9b878', 1.6);
    for (let y = -0.1; y < far; y += 0.24) fx.line([cam([0, y, 0]), cam([0, Math.min(far, y + 0.13), 0])], INK, 3.4); // home
    ribbon(fx, cam, BOTH, now, 9, BLUE);
    ribbon(fx, cam, ONLY, now, EDGE, GOLD);
    const put = (R, t, o = {}, dy = 0, spin = 0) => {
      const s = at(R, t),
        p = cam([s[0], (now - t) * PACE, 0]);
      fx.group(spin ? `transform="rotate(${spin.toFixed(1)} ${p[0].toFixed(1)} ${(p[1] + dy).toFixed(1)})"` : '', () =>
        rig(fx, [p[0], p[1] + dy + 6], s[2], { S: M, k: 0.56, ...o }),
      );
    };
    put(BOTH, now, { color: BLUE });
    if (now < EDGE + 0.5) {
      const f = Math.max(0, now - EDGE);
      fx.fade(1 - ease((f - 0.3) / 0.2), () =>
        put(ONLY, Math.min(now, EDGE + f * 0.3), { color: GOLD, sad: f > 0 }, f * f * 700, f * 160),
      );
    }
  });
  if (now > EDGE + 0.1) {
    const p = cam([TABLE, (now - EDGE) * PACE, 0]),
      z = 15 * pop((now - EDGE - 0.1) / 0.15);
    for (const [c, w] of [
      [INK, 11],
      [RED, 6],
    ])
      fx.line(
        [
          [p[0] - z, p[1] - z],
          [p[0] + z, p[1] + z],
        ],
        c,
        w,
      ).line(
        [
          [p[0] + z, p[1] - z],
          [p[0] - z, p[1] + z],
        ],
        c,
        w,
      );
  }
  if (now > RACE - 0.25) {
    const p = cam([at(BOTH, now)[0], 0, 0.28]);
    fx.shine(p[0], p[1], 66, BLUE, now * 3, { n: 16, long: 0.3, width: 4 });
  }
  return cam;
};

export default {
  still: true,
  title: "What's the smartest way to control a robot?",
  source:
    'https://docs.wpilib.org/en/stable/docs/software/advanced-controls/introduction/picking-control-strategy.html', // LQR: https://underactuated.csail.mit.edu/lqr.html. Models against tuning: https://docs.wpilib.org/en/stable/docs/software/advanced-controls/state-space/state-space-intro.html
  caption:
    'The smartest controller is the simplest one that does the job.\n\nAll of this is simulated, slowed down in places: a 1 kg cart, 200 g on a 50 cm stick, a motor that pushes 12 newtons at most, and the same tap for everyone. Fixing misses alone left the cart up to 6.4 cm off its flag. Adding the push ahead, called feedforward, cut that to 0.7 cm, even with the weight 10% wrong. (It can only plan for moves you know about, not a surprise tap.) On the stick, one PID that sees only the lean lets the cart roll off a 2 m table. LQR (linear quadratic regulator) uses a model to work out all its gains at once. To be fair to PID: two of them stacked did just as well here, after we searched 750 sets of gains. And with the secretly longer stick, LQR fell while the simple PID kept it up. Our numbers are examples, and PIDF gains were found by search too.\n\nWhat would you put a controller on first?',
  beats: [
    {
      id: 'hook',
      say: "What's the smartest way to control a robot?",
      show: 'The *smartest* way\nto control a robot?',
      size: 50,
      hold: 0.15,
    },
    {
      id: 'miss',
      say: 'Keep this cart under the flag. If you only fix misses, it has to miss first!',
      show: 'It has to\n*miss* first',
      hold: 0.4,
    },
    {
      id: 'ahead',
      say: "So push before the miss! That's PIDF, and F does most of the work.",
      show: 'Push *before*\nthe miss',
      name: ['PIDF', 0.42],
      hold: 0.7,
    },
    {
      id: 'table',
      say: 'Now add a stick, and tap it. The stick is saved, but the cart rolls off the table!',
      show: 'It only sees\nthe *stick*',
      hold: 0.6,
    },
    {
      id: 'both',
      say: 'LQR weighs stick and cart together. With the same tap, everything comes home!',
      show: 'Watch both,\nsave *both*',
      name: ['LQR', 0.04],
      hold: 2,
    },
    {
      id: 'fooled',
      say: 'But LQR trusts your math. Swap in a longer stick, and down it goes.',
      show: 'Wrong math?\n*Down* it goes',
      hold: 0.5,
    },
    {
      id: 'pick',
      say: 'To control one thing, use PIDF. For several things tangled together, use LQR.',
      show: 'One, or\n*tangled?*',
      hold: 0.7,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'miss') {
      strip(fx, d, MISSES, 1.2 + T * 0.8, { k: ease(T / 0.4) });
      if (T > 2.6) d.note(270, 290, `off by ${(off(MISSES) * 100).toFixed(1)} cm`, 28, '*');
    }
    if (b.id === 'ahead') {
      strip(fx, d, PIDF, 2.5 + T * 0.8, { k: ease(T / 0.3), arrows: ease((T - 1.2) / 0.4) });
      if (T > 3.2) d.note(270, 316, `off by ${(off(PIDF) * 100).toFixed(1)} cm`, 28, '*');
    }
    if (b.id === 'table') {
      const m = 205,
        y = 590,
        tap = 1.7,
        u = Math.max(0, ((T - tap) * EDGE) / (b.len - 0.72 - tap)),
        f = Math.max(0, u - EDGE),
        s = at(ONLY, Math.min(u, EDGE + f * 0.4)),
        x = 270 + s[0] * m,
        k = ease(T / 0.4);
      fx.fade(k, () => {
        table(fx, y, m);
        fx.fade(1 - ease((f - 0.36) / 0.1), () => {
          let tip;
          fx.group(
            f ? `transform="rotate(${(f * 190).toFixed(1)} ${x.toFixed(1)} ${(y - 10 + f * f * 900).toFixed(1)})"` : '',
            () => {
              tip = rig(fx, [x, y + f * f * 900], s[2], {
                S: m,
                k: 0.72,
                roll: s[0] * 12,
                sad: f > 0,
                look: f ? -1 : Math.sin(s[2]) * 4,
              });
            },
          );
          tapper(fx, tip, (T - tap) * 0.8);
        });
      });
    }
    if (b.id === 'both') {
      const now = clamp(((T - 1.2) * RACE) / (b.len - 2.6), 0, RACE);
      race(fx, now, ease(T / 0.4));
    }
    if (b.id === 'fooled') {
      const m = 290,
        u = Math.max(0, (T - 2.6) * 0.42),
        s = at(FOOLED, u),
        x = 270 - 135 * Math.sin(s[2]) ** 3 + 50 * Math.tanh((s[0] * m) / 50) * Math.cos(s[2]),
        y = 650,
        l = lerp(LONG, LONGER, pop((T - 1.3) / 0.5)),
        top = y - 76 * 0.72;
      fx.fade(ease(T / 0.4), () => {
        floor(fx, y, s[0] * m, m);
        if (T > 1.3) {
          const tip = [x, top - LONG * m];
          for (let q = 0; q < 1; q += 0.14)
            fx.line(
              [
                [x + 34, lerp(top, tip[1], q)],
                [x + 34, lerp(top, tip[1], Math.min(1, q + 0.08))],
              ],
              INK,
              3,
            );
          fx.line(
            [
              [x + 26, tip[1]],
              [x + 42, tip[1]],
            ],
            INK,
            3,
          );
        }
        const tip = rig(fx, [x, y], s[2], { S: m, k: 0.72, long: l, roll: s[0] * 12, sad: Math.abs(s[2]) > 0.7 });
        tapper(fx, tip, (T - 2.6) * 0.8);
      });
      if (T > 1.5 && Math.abs(s[2]) < 0.6) d.note(x + 108, top - LONG * m + 8, 'it was told', 24);
    }
    if (b.id === 'pick') {
      const a = ease(T / 0.35),
        c = ease((T - b.len * 0.42) / 0.35),
        s = at(PIDF, 3 + T * 0.8),
        q = at(SHOW, START + T);
      fx.fade(a, () => {
        const y = 432,
          X = m => 322 + m * 280;
        pennant(fx, X(flag(3 + T * 0.8)), y - 30, 84);
        floor(fx, y, 0, 280, [150, 494]);
        rig(fx, [X(s[0]), y], 0, { S: 280, long: 0.0001, bob: 0.01, roll: s[0] * 12, k: 0.74 });
      });
      fx.fade(c, () => {
        const y = 676;
        floor(fx, y, 0, 280, [150, 494]);
        rig(fx, [322 + q[0] * 280, y], q[2], { S: 270, k: 0.7, roll: q[0] * 12 });
      });
      if (a > 0.6) d.note(92, 404, 'PIDF', 36, '*');
      if (c > 0.6) d.note(92, 646, 'LQR', 36, '*');
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts') || process.argv.includes('--tune')) {
  const cost = R =>
      R.reduce((a, s) => a + (10 * s[0] ** 2 + s[1] ** 2 + 10 * s[2] ** 2 + s[3] ** 2 + 0.1 * s[4] ** 2) * TICK, 0),
    stack =
      ([p, d, q, r]) =>
      s =>
        p * (s[2] + q * s[0] + r * s[1]) + d * s[3],
    TWO = run(stack([40, 10, 0.12, 0.14]), KICK),
    rms = f => Math.sqrt(Array.from({ length: 600 }, (_, i) => f(i + 200) ** 2).reduce((a, c) => a + c) / 600);
  console.log(
    'cart under the flag: worst miss',
    (off(MISSES) * 100).toFixed(1),
    'cm, with F',
    (off(PIDF) * 100).toFixed(1),
    'cm | push from F',
    rms(i => ahead(i * TICK)).toFixed(2),
    'N, from fixing',
    rms(i => PIDF[i][4] - ahead(i * TICK)).toFixed(2),
    'N',
  );
  console.log(
    'lean PID: off the table at',
    EDGE.toFixed(2),
    's, worst lean',
    (Math.max(...ONLY.map(s => Math.abs(s[2]))) / DEG).toFixed(1),
    'deg | LQR: farthest',
    Math.max(...BOTH.map(s => s[0])).toFixed(2),
    'm, at 3 s',
    at(BOTH, 3)[0].toFixed(3),
    'm, worst lean',
    (Math.max(...BOTH.map(s => Math.abs(s[2]))) / DEG).toFixed(1),
  );
  console.log(
    'score, lower is better: LQR',
    cost(BOTH).toFixed(2),
    'two PIDs',
    cost(TWO).toFixed(2),
    '| 1 m stick: LQR told 0.5 m falls at',
    FOOLED.fell?.toFixed(2),
    's, told the truth',
    WISE.fell ?? 'stands',
    ', lean PID',
    run(lean([60, 50, 10]), { ...KICK, stick: LONGER }).fell ?? 'stands',
  );
  if (process.argv.includes('--tune')) {
    let a = [1e9],
      c = [1e9];
    for (const p of [10, 20, 30, 40, 60, 80, 100, 140])
      for (const i of [0, 10, 30])
        for (const e of [2, 4, 6, 8, 10, 12, 15, 20]) {
          const R = run(
              pid(() => 0.4, [p, i, e]),
              { ...BARE, long: 2.5 },
            ),
            j = R.reduce((z, s, n) => z + n * TICK * Math.abs(0.4 - s[0]) * TICK, 0);
          if (Math.max(...R.map(s => s[0])) < 0.42 && j < a[0]) a = [j, p, i, e];
        }
    for (const p of [30, 40, 50, 60, 80, 100])
      for (const i of [0, 50])
        for (const e of [4, 6, 8, 10, 14, 18]) {
          const R = run(lean([p, i, e]), KICK),
            j = R.fell ? 1e9 : R.reduce((z, s, n) => z + n * TICK * Math.abs(s[2]) * TICK, 0);
          if (j < c[0]) c = [j, p, i, e];
        }
    console.log('best for the cart', a.slice(1), 'best for the lean', c.slice(1));
  }
  if (BOTH.fell || WISE.fell || !FOOLED.fell || !(EDGE > 0) || off(PIDF) > off(MISSES) / 3) process.exit(1);
}
