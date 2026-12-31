// A stick on a cart, really simulated: the full cart and pole equations from MIT's Underactuated Robotics (chapter 3), stepped 500 times a second.
// Our machine (example numbers): 1 kg cart, 200 g at the top of a light 50 cm stick, a motor that can push 12 newtons at most and takes 30 ms to respond, a controller that runs 100 times a second and sees everything 20 ms late.
// The robot that works is an LQR: its four gains come from solving the Riccati equation below, not from trying numbers. node reels/pendulum.mjs --facts checks it all.
import { CREAM, INK, circle, clamp, ease, lerp, mix, pop, rnd } from '../../engine/fx.mjs';
export const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  DEG = Math.PI / 180;

// ---- the machine. A state is [cart place, cart speed, lean, lean speed], in meters, seconds and radians. 0 lean is straight up, right is positive
export const G = 9.81,
  CART = 1,
  BOB = 0.2,
  LONG = 0.5,
  DRAG = 0.1,
  LIMIT = 12,
  LAG = 0.03,
  STEP = 0.002,
  TICK = 0.01;
const rate = ([, v, a, w], F, bob, long) => {
  const S = Math.sin(a),
    C = Math.cos(a),
    X = (F - DRAG * v + bob * long * w * w * S - bob * G * S * C) / (CART + bob * S * S);
  return [v, X, w, (G * S - X * C) / long];
};
const step = (s, F, m, l) => {
  const go = (k, h) => s.map((q, i) => q + k[i] * h),
    a = rate(s, F, m, l),
    b = rate(go(a, STEP / 2), F, m, l),
    c = rate(go(b, STEP / 2), F, m, l),
    d = rate(go(c, STEP), F, m, l);
  return s.map((q, i) => q + (STEP / 6) * (a[i] + 2 * b[i] + 2 * c[i] + d[i]));
};
/** Runs the machine. control(state seen, time) gives newtons. kicks: [[time, change of lean speed]], a tap on the top of the stick. Returns the state 100 times a second; it stays down once it has fallen. */
export const run = (control, { from = [0, 0, 0, 0], kicks = [], long = 6, bob = BOB, stick = LONG, late = 2 } = {}) => {
  let s = from,
    F = 0,
    want = 0,
    down = false;
  const out = [],
    seen = [],
    per = Math.round(TICK / STEP),
    K = kicks.map(k => [...k]);
  for (let n = 0; n < Math.round(long / STEP); n++) {
    const t = n * STEP;
    if (K.length && t >= K[0][0] - 1e-9) s = [s[0], s[1], s[2], s[3] + K.shift()[1]];
    if (n % per === 0) {
      seen.push(s);
      out.push([...s, F]);
      want = clamp(control(seen[Math.max(0, seen.length - 1 - late)], t), -LIMIT, LIMIT);
    }
    if (down) continue;
    F += ((want - F) * STEP) / LAG;
    s = step(s, F, bob, stick);
    if (Math.abs(s[2]) >= 90 * DEG) {
      s = [s[0], 0, Math.sign(s[2]) * 90 * DEG, 0];
      F = 0;
      down = true;
      out.fell ??= t;
    }
  }
  return out;
};
/** The state at any time in a run. */
export const at = (R, t) => {
  const i = clamp(t / TICK, 0, R.length - 1.001),
    k = Math.floor(i);
  return R[k].map((q, j) => lerp(q, R[k + 1][j], i - k));
};

// ---- LQR: write down what a miss costs, then solve for the gains that make the whole future cheapest
const mul = (A, B) => A.map(r => B[0].map((_, j) => r.reduce((s, q, k) => s + q * B[k][j], 0))),
  turn = A => A[0].map((_, j) => A.map(r => r[j])),
  add = (A, B, k = 1) => A.map((r, i) => r.map((q, j) => q + k * B[i][j])),
  times = (A, k) => A.map(r => r.map(q => q * k)),
  ONE = [0, 1, 2, 3].map(i => [0, 1, 2, 3].map(j => +(i === j)));
export const lqr = (cost, effort, stick = LONG) => {
  const A = [
      [0, 1, 0, 0],
      [0, -DRAG / CART, (-BOB * G) / CART, 0],
      [0, 0, 0, 1],
      [0, DRAG / CART / stick, ((CART + BOB) * G) / CART / stick, 0],
    ],
    B = [[0], [1 / CART], [0], [-1 / CART / stick]],
    Q = cost.map((q, i) => ONE[i].map(z => z * q));
  let D = ONE,
    S = times(ONE, TICK),
    t = ONE;
  for (let n = 1; n < 9; n++) {
    t = times(mul(t, A), TICK / n);
    D = add(D, t);
    S = add(S, times(t, TICK / (n + 1)));
  }
  const E = mul(S, B);
  let P = Q,
    K,
    miss = 1;
  for (let n = 0; n < 3000; n++) {
    const PB = mul(P, E),
      r = effort + mul(turn(E), PB)[0][0];
    K = [mul(turn(PB), D)[0].map(q => q / r)];
    const Z = add(D, mul(E, K), -1),
      N = add(add(mul(mul(turn(Z), P), Z), times(mul(turn(K), K), effort)), Q);
    miss = Math.max(...N.flatMap((r, i) => r.map((q, j) => Math.abs(q - P[i][j]))));
    P = N.map((r, i) => r.map((q, j) => (q + N[j][i]) / 2));
    if (miss < 1e-9) break;
  }
  return { K: K[0], P, miss };
};
export const BEST = lqr([10, 1, 10, 1], 0.1),
  robot = s => -BEST.K.reduce((a, k, i) => a + k * s[i], 0);

// ---- what happens after the same tap
const TAP = 0.6,
  ALONE = run(() => 0, { kicks: [[0, TAP]], long: 3 }),
  CHASE = run(s => 22 * s[2], { kicks: [[0, TAP]], long: 4 }),
  HARD = run(s => 44 * s[2], { kicks: [[0, TAP]], long: 4 }),
  CAUGHT = run(robot, { kicks: [[0, TAP]] });
const SHOW = run(robot, {
    long: 16,
    kicks: Array.from({ length: 14 }, (_, i) => [i * 1.12, (i % 2 ? -1 : 1) * [0.8, 1.05, 0.9][i % 3]]),
  }),
  START = 6.1; // first and last picture: taps that keep coming
// every kind of wobble, once with the motor off and once with the robot on
const DOTS = Array.from({ length: 40 }, (_, i) => {
    const q = ((i + 0.5) / 40) * Math.PI * 2;
    return [0, 0, Math.cos(q) * 13 * DEG, Math.sin(q) * 1.5];
  }),
  OFF = DOTS.map(from => run(() => 0, { from, long: 1.2 })),
  ON = DOTS.map(from => run(robot, { from, long: 4 }));

// ---- drawing the machine
/** A cart with a stick on it. at: where the middle of its axle line is. S: pixels in a meter. look: which way its eyes point. */
export const rig = (
  fx,
  [x, y],
  a,
  { S = 400, long = LONG, look = Math.sin(a), roll = 0, color = BLUE, sad = false, bob = 17, k = S / 400 } = {},
) => {
  const top = y - 76 * k,
    tip = [x + Math.sin(a) * long * S, top - Math.cos(a) * long * S],
    w = 62 * k,
    box = [
      [x - w + 8 * k, top + 6 * k],
      [x + w - 8 * k, top + 6 * k],
      [x + w, top + 14 * k],
      [x + w, y - 18 * k],
      [x - w, y - 18 * k],
      [x - w, top + 14 * k],
    ];
  for (const s of [-1, 1]) {
    const c = [x + s * 36 * k, y - 15 * k],
      r = 15 * k;
    fx.dot(...c, r, '#4b5468')
      .pen(circle(...c, r, 16), INK, 3 * k, 4 + s, 1, 0.4, true)
      .dot(...c, 4 * k, CREAM);
    for (const q of [0, 2.1, 4.2])
      fx.line(
        [
          [c[0] + Math.cos(roll + q) * 6 * k, c[1] + Math.sin(roll + q) * 6 * k],
          [c[0] + Math.cos(roll + q) * 11 * k, c[1] + Math.sin(roll + q) * 11 * k],
        ],
        CREAM,
        2 * k,
      );
  }
  fx.poly(box, color)
    .inside(box, () =>
      fx.hatch(x + 30 * k, y - 34 * k, 60 * k, mix(color, INK, 0.5), { gap: 6 * k, from: 0.25, width: 1.3 * k }),
    )
    .pen(box, INK, 3.2 * k, 3, 1, 0.5, true);
  for (const s of [-1, 1])
    fx.dot(x + s * 17 * k, top + 28 * k, 9.5 * k, '#ffffff')
      .line(
        circle(x + s * 17 * k, top + 28 * k, 9.5 * k, 14).concat([[x + s * 17 * k + 9.5 * k, top + 28 * k]]),
        INK,
        2 * k,
      )
      .dot(x + s * 17 * k + clamp(look * 9, -4.5, 4.5) * k, top + (sad ? 31 : 25) * k, 4.4 * k, INK);
  const m = sad ? -1 : 1;
  fx.line(
    [-1, -0.5, 0, 0.5, 1].map(u => [x + u * 9 * k, top + (45 + m * 3 * (1 - u * u) + (sad ? 2 : 0)) * k]),
    INK,
    2.6 * k,
  );
  fx.line([[x, top], tip], INK, 11 * k)
    .line([[x, top], tip], GOLD, 6.4 * k)
    .dot(x, top + 3 * k, 8 * k, INK)
    .dot(x, top + 3 * k, 4.6 * k, CREAM);
  fx.ball(...tip, bob * k, RED, 4);
  return tip;
};
/** The floor, with a mark every 10 cm. pan: how far the view has slid, in pixels. */
export const floor = (fx, y, pan = 0, S = 400, [l, r] = [34, 506]) => {
  fx.pen(
    [
      [l, y],
      [r, y],
    ],
    INK,
    3,
    2,
    1,
    0.5,
  );
  for (let i = Math.ceil((l + pan - 270) / (S * 0.1)); 270 + i * S * 0.1 - pan < r - 6; i++) {
    const x = 270 + i * S * 0.1 - pan;
    if (x > l + 6)
      fx.line(
        [
          [x, y + 5],
          [x - 7, y + 14],
        ],
        '#8f897d',
        2.2,
      );
  }
};
const FLOOR = 640,
  S = 460;
/** Where the cart is drawn, and how far the view slides so it never leaves the page. */
const follow = (x, a = 0, S = 460, room = 80) => {
  const p = room * Math.tanh((x * S) / room) * Math.cos(a) - (118 * Math.sin(a) ** 3 * S) / 460;
  return [270 + p, x * S - p];
};
/** The stick at earlier moments, like a photo with many flashes. */
const flashes = (fx, R, t, { every = 0.07, back = 9, color = GOLD, y = FLOOR } = {}) => {
  const w = at(R, t),
    pan = follow(w[0], w[2])[1],
    n = Math.floor(t / every);
  for (let i = Math.max(0, n - back); i <= n; i++) {
    const s = at(R, i * every),
      x = 270 + s[0] * S - pan,
      top = y - (76 * S) / 400,
      u = (i - n + back + 1) / (back + 1),
      tip = [x + Math.sin(s[2]) * LONG * S, top - Math.cos(s[2]) * LONG * S];
    if (i * every > t - 0.02 || tip[0] < 34 || tip[0] > 506) continue;
    fx.line([[x, top], tip], mix(CREAM, color, 0.2 + 0.5 * u), 4).dot(...tip, 7, mix(CREAM, RED, 0.2 + 0.5 * u));
  }
};
const scene = (fx, R, t, o = {}) => {
  const s = at(R, t),
    [x, pan] = follow(s[0], s[2]);
  floor(fx, FLOOR, pan, S);
  if (o.ghost) flashes(fx, R, t, o.ghost);
  return rig(fx, [x, FLOOR], s[2], { S, roll: s[0] * 12, ...o });
};
/** A bent arrow showing which way the top is going, longer when it goes faster. */
export const sweep = (fx, hub, r, a, w, color = RED, k = 1) => {
  const e = clamp(w * 0.2, -0.75, 0.75) * k;
  if (Math.abs(e) < 0.05) return;
  const P = Array.from({ length: 12 }, (_, i) => {
      const q = a + Math.sign(e) * 0.13 + (e * i) / 11;
      return [hub[0] + Math.sin(q) * r, hub[1] - Math.cos(q) * r];
    }),
    p = P.at(-1),
    q = P.at(-3),
    h = Math.atan2(p[1] - q[1], p[0] - q[0]),
    T = [
      [p[0] + Math.cos(h) * 17, p[1] + Math.sin(h) * 17],
      [p[0] + Math.cos(h + 2.1) * 14, p[1] + Math.sin(h + 2.1) * 14],
      [p[0] + Math.cos(h - 2.1) * 14, p[1] + Math.sin(h - 2.1) * 14],
    ];
  fx.line(P, INK, 12)
    .poly(T, INK, `stroke="${INK}" stroke-width="6" stroke-linejoin="round"`)
    .line(P, color, 7)
    .poly(T, color);
};
/** The tap: a little ball that hits the top and bounces off. u: seconds since the hit, dir: which way it pushes. */
export const tapper = (fx, tip, u, dir = 1) => {
  if (u < -0.6 || u > 0.5) return;
  const d = u < 0 ? -u * 330 : u * 260,
    x = tip[0] - dir * (29 + d),
    y = tip[1] - 2 + (u > 0 ? 420 * u * u - 90 * u : 0);
  if (x > 24 && x < 516) fx.ball(x, y, 11, '#7cc06c', 6);
  if (u > 0 && u < 0.2)
    for (const q of [-0.9, 0, 0.9])
      fx.line(
        [
          [tip[0] - dir * (24 + 10 * Math.cos(q)), tip[1] - 30 * Math.sin(q)],
          [tip[0] - dir * (24 + 26 * Math.cos(q)), tip[1] - 52 * Math.sin(q)],
        ],
        INK,
        3.4,
      );
};
const hook = (fx, q) => scene(fx, SHOW, START + q * 0.8, { ghost: { every: 0.06, back: 7 } });

// ---- the map: lean across, speed of the lean up
const MID = [270, 492],
  WIDE = 192,
  HIGH = 176,
  FAR = Math.max(...ON.flatMap(R => R.map(s => Math.abs(s[2])))) * 1.03,
  FAST = Math.max(...ON.flatMap(R => R.map(s => Math.abs(s[3])))) * 1.03;
const place = (s, [x, y, k, zoom = 1] = [...MID, 1]) => [
  x + (s[2] / FAR) * WIDE * k * zoom,
  y - (s[3] / FAST) * HIGH * k * zoom,
];
const axes = (fx, M = [...MID, 1], a = 1) => {
  const [x, y, k] = M;
  fx.line(
    [
      [x - 204 * k, y],
      [x + 204 * k, y],
    ],
    '#9a948a',
    2.4,
    a,
  ).line(
    [
      [x, y - 190 * k],
      [x, y + 190 * k],
    ],
    '#9a948a',
    2.4,
    a,
  );
};
const tint = i => (DOTS[i][2] > 0 ? BLUE : GOLD);
const inMap = p => p[0] > 30 && p[0] < 510 && p[1] > 282 && p[1] < 690;
const trail = (fx, R, t, color, { width = 3, tail = 9, n = 1, M } = {}) => {
  const P = [],
    e = Math.min(R.length - 1, Math.floor(t / TICK)),
    b = Math.max(0, Math.floor((t - tail) / TICK));
  for (let i = b; i <= e; i += n) {
    const p = place(R[i], M);
    if (!inMap(p)) break;
    P.push(p);
  }
  if (P.length > 1) fx.line(P, INK, width + 2.2).line(P, color, width);
};
const dots = (fx, runs, t, r = 6.5) =>
  runs.forEach((R, i) => {
    const p = place(at(R, t));
    if (inMap(p)) fx.dot(...p, r, INK).dot(...p, r - 2, tint(i));
  });
const signs = (d, a = 1) => {
  if (a < 0.5) return;
  d.note(495, 482, 'lean', 24);
  d.note(312, 312, 'speed', 24);
};

// ---- the broom
const broom = (fx, a, x) => {
  const p = [x, 566],
    turnTo = ([u, v]) => [p[0] + u * Math.cos(a) + v * Math.sin(a), p[1] + u * Math.sin(a) - v * Math.cos(a)],
    draw = (P, c, s) => {
      const Q = P.map(turnTo);
      fx.poly(Q, c).pen(Q, INK, 3, s, 1, 0.5, true);
    };
  draw(
    [
      [-5, 0],
      [5, 0],
      [5, 214],
      [-5, 214],
    ],
    GOLD,
    3,
  );
  draw(
    [
      [-15, 208],
      [15, 208],
      [44, 286],
      [-44, 286],
    ],
    '#e9b872',
    5,
  );
  for (const u of [-26, -13, 0, 13, 26])
    fx.line(
      [
        [u * 0.5, 222],
        [u, 278],
      ].map(turnTo),
      '#8a5a3c',
      2,
    );
  draw(
    [
      [-17, 202],
      [17, 202],
      [19, 220],
      [-19, 220],
    ],
    RED,
    6,
  );
  const at = ([u, v]) => [x + u, 566 + v],
    hand = [
      [-74, 4],
      [-66, -7],
      [-50, -5],
      [-30, 3],
      [26, 3],
      [44, -4],
      [62, -24],
      [75, -27],
      [79, -16],
      [66, 12],
      [46, 34],
      [40, 52],
      [-34, 52],
      [-42, 32],
      [-70, 16],
    ].map(at),
    sleeve = [
      [-42, 50],
      [48, 50],
      [58, 116],
      [-52, 116],
    ].map(at);
  fx.poly(sleeve, BLUE)
    .pen(sleeve, INK, 3, 8, 1, 0.5, true)
    .poly(hand, '#ffdcb8')
    .pen(hand, INK, 3.2, 9, 1, 0.4, true)
    .line(
      [
        [-28, 15],
        [6, 21],
        [32, 14],
      ].map(at),
      INK,
      2,
    );
  return turnTo([0, 250]);
};

export default {
  still: true,
  title: 'How does a robot balance a stick?',
  source: 'https://underactuated.csail.mit.edu/acrobot.html', // the controller: https://underactuated.csail.mit.edu/lqr.html. States as a map: https://docs.wpilib.org/en/stable/docs/software/advanced-controls/state-space/state-space-intro.html
  caption:
    'A stick that is standing straight up can still be about to fall. What matters is where it is heading.\n\nEverything here is a real simulation, slowed down so you can see it: a 1 kg cart, 200 g on top of a 50 cm stick, and a motor that pushes 12 newtons at most and reacts a little late. Those are our example numbers. After the same tap, doing nothing drops it in 0.7 seconds. Chasing only the lean makes it swing wider until it falls, and chasing twice as hard just drops it sooner. The robot that works watches four numbers: where the cart is, how fast it rolls, how far the stick leans and how fast it tips. The map shows two of the four, for 40 different starts. The gains come from a method called LQR. A push too big for the motor would still win.\n\nHow long can you balance a broom on your hand?',
  beats: [
    {
      id: 'hook',
      say: 'How does a robot balance a stick?',
      show: 'How does a robot\n*balance* a stick?',
      size: 52,
      hold: 0.15,
    },
    {
      id: 'alone',
      say: 'Do nothing, and one tap drops it in under a second.',
      show: "One tap,\nand it's *down*",
      hold: 0.4,
    },
    {
      id: 'chase',
      say: 'So you chase it, but it swings wider and wider, and then it falls.',
      show: 'Leans right?\n*Drive* right',
      hold: 0.9,
    },
    {
      id: 'why',
      say: "That's because straight up isn't safe. It's still moving fast!",
      show: "Straight up\n*isn't* safe",
      hold: 0.5,
    },
    {
      id: 'fix',
      say: 'So the robot watches the speed too, and brakes early. It caught it!',
      show: 'Watch the\n*speed* too',
      hold: 0.5,
    },
    {
      id: 'map',
      say: "Draw every lean and speed as a dot on a map. That's called state space.",
      show: 'Every wobble\nis a *dot*',
      name: ['state space', 0.74],
      hold: 0.4,
    },
    {
      id: 'spiral',
      say: 'With the robot off, the dots fly away. With it on, they all spiral home!',
      show: 'Off: lost.\nOn: all *home*',
      hold: 2.4,
    },
    {
      id: 'broom',
      say: "Try it with a broom. Don't chase where it is. Chase where it's heading.",
      show: "Chase where\nit's *heading*",
      hold: 0.5,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'alone') {
      const u = (T - 0.9) * 0.42,
        tip = scene(fx, ALONE, Math.max(0, u), { ghost: u > 0 && { back: 12, every: 0.055 }, sad: u > 0.3 });
      tapper(fx, tip, (T - 0.9) * 0.8);
      if (u > ALONE.fell) d.note(270, 292, `${ALONE.fell.toFixed(2)} seconds`, 30, '*');
    }
    if (b.id === 'chase') {
      const u = (T - 0.7) * 0.5,
        s = at(CHASE, Math.max(0, u));
      scene(fx, CHASE, Math.max(0, u), { ghost: u > 0 && { back: 10, every: 0.055 }, sad: u > CHASE.fell });
    }
    if (b.id === 'why') {
      // the same swing, seen from the cart, stopped just as it passes straight up
      const u = CROSS + Math.min(0, (T - 1.5) * 0.16),
        s = at(CHASE, u),
        x = 270,
        top = FLOOR - (76 * S) / 400;
      floor(fx, FLOOR, s[0] * S, S);
      for (let i = 9; i > 0; i--) {
        const q = at(CHASE, u - i * 0.035)[2],
          tip = [x + Math.sin(q) * LONG * S, top - Math.cos(q) * LONG * S],
          k = 1 - i / 11;
        fx.line([[x, top], tip], mix(CREAM, GOLD, 0.15 + 0.55 * k), 4).dot(...tip, 7, mix(CREAM, RED, 0.15 + 0.55 * k));
      }
      rig(fx, [x, FLOOR], s[2], { S, roll: s[0] * 12 });
      sweep(fx, [x, top], LONG * S + 38, s[2], s[3], RED, pop((T - 1.4) / 0.4));
    }
    if (b.id === 'fix') {
      const u = Math.max(0, (T - 0.5) * 0.5),
        s = at(CAUGHT, u),
        [x] = follow(s[0], s[2]);
      scene(fx, CAUGHT, u, { ghost: u > 0 && { back: 6, every: 0.055 } });
      const top = FLOOR - (76 * S) / 400;
      sweep(fx, [x, top], LONG * S + 38, s[2], s[3], RED, 2.6);
    }
    if (b.id === 'map') {
      // the same wobble twice: as a stick, and as a dot
      const k = ease((T - 0.2) / 0.7),
        u = Math.max(0, (T - 0.9) * 0.42),
        s = at(CAUGHT, u),
        M = [270, 592, 0.6, 2.6],
        x = 270 + s[0] * 200,
        y = 462;
      fx.fade(k, () => {
        floor(fx, y, 0, 200, [130, 410]);
        rig(fx, [x, y], s[2], { S: 200, roll: s[0] * 12 });
        axes(fx, M);
        trail(fx, CAUGHT, u, RED, { M: M, width: 3.4 });
        const p = place(s, M);
        fx.ball(...p, 10, RED, 4);
      });
      if (k > 0.5) {
        d.note(436, 600, 'lean', 24);
        d.note(312, 500, 'speed', 24);
      }
    }
    if (b.id === 'spiral') {
      const k = ease(T / 0.4),
        sw = 2.15,
        off = Math.max(0, (T - 0.5) * 0.2),
        on = Math.max(0, (T - sw - 0.35) * 0.45);
      axes(fx);
      if (T < sw) {
        fx.fade(k, () => {
          OFF.forEach((R, i) => trail(fx, R, off, RED, { width: 2 }));
          dots(fx, OFF, off);
        });
      } else
        fx.fade(ease((T - sw) / 0.3), () => {
          ON.forEach((R, i) => trail(fx, R, Math.min(on, 1.3), tint(i), { width: 2.4 }));
          dots(fx, ON, on);
          const m = clamp((on - 1.25) / 0.15);
          if (m > 0) {
            fx.shine(...MID, 26, RED, T, { n: 14, long: 0.6, width: 3.6, a: m });
            fx.ball(...MID, 15 * pop(m), RED, 4);
          }
        });
      signs(d, k);
    }
    if (b.id === 'broom') {
      const s = at(SHOW, START + T * 0.5),
        x = 270 + clamp(s[0] * 260, -70, 70),
        tip = broom(fx, s[2] * 0.8, x);
      sweep(fx, [x, 566], 306, s[2] * 0.8, s[3], RED, 1.8);
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      if (k < 1)
        fx.fade(1 - k, () => {
          const s = at(SHOW, START + 2);
          broom(fx, s[2] * 0.8, 270 + clamp(s[0] * 260, -70, 70));
        });
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
/** The last moment when the chased stick passes straight up, going fast. */
const CROSS = (() => {
  for (let i = Math.round(CHASE.fell / TICK) - 2; i > 1; i--) if (CHASE[i - 1][2] * CHASE[i][2] <= 0) return i * TICK;
})();
if (process.argv.includes('--facts') && /pendulum/.test(process.argv[1])) {
  const max = (R, j) => Math.max(...R.map(s => Math.abs(s[j])));
  console.log('Riccati left over', BEST.miss.toExponential(1), 'gains', BEST.K.map(q => q.toFixed(1)).join(' '));
  console.log(
    'falls after: alone',
    ALONE.fell.toFixed(2),
    'chase',
    CHASE.fell.toFixed(2),
    'chase twice as hard',
    HARD.fell.toFixed(2),
    's; crossing at',
    CROSS,
    'going',
    (at(CHASE, CROSS)[3] / DEG).toFixed(0),
    'deg/s',
  );
  console.log(
    'caught: worst lean',
    (max(CAUGHT, 2) / DEG).toFixed(1),
    'deg, cart',
    max(CAUGHT, 0).toFixed(2),
    'm, push',
    max(CAUGHT, 4).toFixed(1),
    'N; after 4 s',
    at(CAUGHT, 4)
      .slice(0, 4)
      .map(q => q.toFixed(4))
      .join(' '),
  );
  console.log(
    'dots that came home:',
    ON.filter(R => !R.fell && Math.abs(R.at(-1)[2]) < DEG).length,
    'of',
    ON.length,
    '| map edge',
    (FAR / DEG).toFixed(0),
    'deg',
    (FAST / DEG).toFixed(0),
    'deg/s',
  );
  if (CAUGHT.fell || !CHASE.fell || ON.some(R => R.fell)) process.exit(1);
}
