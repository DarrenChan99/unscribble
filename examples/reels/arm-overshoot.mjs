// Both arms are one simulation, run twice: same arm, same motor, same limit, same controller. Only the order it gets is different.
// The motor turns the arm through a joint that gives a little, as real gears and belts do. The coffee is the first slosh of a round cup, pushed by the cup's real acceleration.
import { CREAM, INK, circle, clamp, ease, lerp, mix, pop, rnd } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  SLATE = '#5d6980',
  COFFEE = '#8a5638',
  DEG = Math.PI / 180;
const FROM = -40,
  TO = 40,
  LONG = 0.4,
  CUP = 0.04,
  ROOM = 0.03,
  MOVE = 1.2,
  END = 4,
  DT = 1 / 4000,
  KEEP = 200; // metres, seconds, degrees. ROOM: from the coffee to the rim

/** The order. slam: be there now. ramp: speed up, cruise, slow down. Returns [angle, speed] in radians. */
const slam = () => [TO * DEG, 0];
const ramp = t => {
  const A = FROM * DEG,
    B = TO * DEG,
    up = MOVE * 0.35,
    v = (B - A) / (MOVE - up);
  if (t <= 0) return [A, 0];
  if (t >= MOVE) return [B, 0];
  if (t < up) return [A + (v * t * t) / 2 / up, (v * t) / up];
  if (t < MOVE - up) return [A + v * (t - up / 2), v];
  const q = MOVE - t;
  return [B - (v * q * q) / 2 / up, (v * q) / up];
};
const simulate = order => {
  const Jm = 0.06,
    Jl = 0.25,
    k = Jl * (2 * Math.PI * 2.6) ** 2,
    c = 2 * 0.03 * Math.sqrt(k * Jl),
    J = Jm + Jl,
    w = 22,
    Kp = J * w * w,
    Kd = 2 * J * w,
    MAX = 15,
    ws = Math.sqrt((9.81 * 1.841) / CUP);
  let m = FROM * DEG,
    md = 0,
    l = m,
    ld = 0,
    p = 0,
    pd = 0;
  const out = [];
  for (let i = 0; i <= END / DT; i++) {
    const t = i * DT,
      [g, gd] = order(t);
    if (i % (1 / DT / KEEP) === 0) out.push({ t, m: m / DEG, l: l / DEG, slope: p, ask: g / DEG });
    const u = clamp(Kp * (g - m) + Kd * (gd - md), -MAX, MAX),
      s = k * (m - l) + c * (md - ld),
      la = s / Jl;
    md += ((u - s) / Jm) * DT;
    m += md * DT;
    ld += la * DT;
    l += ld * DT;
    const ax = LONG * (la * Math.cos(l) - ld * ld * Math.sin(l));
    pd += (-ws * ws * (p + ax / 9.81) - 0.1 * ws * pd) * DT;
    p += pd * DT;
  }
  // over the rim it spills, and the cup is that much emptier after
  let low = ROOM;
  for (const f of out) {
    const h = Math.abs(f.slope) * CUP;
    f.spill = h > low ? Math.sign(f.slope) : 0;
    if (f.spill) low = Math.min(0.085, low + (h - low) * 0.02);
    f.low = low;
  }
  return out;
};
const SLAM = simulate(slam),
  RAMP = simulate(ramp),
  at = (S, t) => S[clamp(Math.round(t * KEEP), 0, S.length - 1)];
const settled = S => S.findLast(f => Math.abs(f.l - TO) > 1).t,
  past = S => Math.max(...S.map(f => f.l)) - TO;

// ---- drawing. L: arm length on the page
const L = 232,
  BASE = [270, 644],
  tip = a => [BASE[0] + Math.sin(a * DEG) * L, BASE[1] - Math.cos(a * DEG) * L];
const mug = (x, y) => [
    [x - 30, y - 78],
    [x + 30, y - 78],
    [x + 26, y - 4],
    [x + 22, y],
    [x - 22, y],
    [x - 26, y - 4],
  ],
  SEAT = -20;
const dash = (fx, P, color, w = 2.6) =>
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.max(1, Math.round(l / 12));
    for (let k = 0; k < n; k++)
      fx.line(
        [
          [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)],
          [lerp(p[0], q[0], (k + 0.5) / n), lerp(p[1], q[1], (k + 0.5) / n)],
        ],
        color,
        w,
      );
  });
const ghost = (fx, a, color = '#7d776c') => {
  const p = tip(a);
  dash(fx, mug(p[0], p[1] + SEAT), color);
  const s = [Math.cos(a * DEG) * 9, Math.sin(a * DEG) * 9];
  dash(
    fx,
    [
      [BASE[0] - s[0], BASE[1] - s[1]],
      [p[0] - s[0], p[1] - s[1]],
      [p[0] + s[0], p[1] + s[1]],
      [BASE[0] + s[0], BASE[1] + s[1]],
    ],
    color,
  );
};
/** Coffee in the air: each drop leaves the rim when the cup really is too full, at the cup's own speed. */
const drops = (fx, S, t, flip = 1) => {
  let n = 0;
  for (let i = 2; i < S.length && S[i].t < t; i += 3) {
    const f = S[i];
    if (!f.spill || f.low > 0.083) continue;
    n++;
    const a = tip(f.l),
      b = tip(S[i - 2].l),
      dt = 2 / KEEP,
      r = q => rnd(i, q),
      vx = ((a[0] - b[0]) / dt) * (0.12 + 0.3 * r(1)) + f.spill * 60 * r(2),
      vy = ((a[1] - b[1]) / dt) * 0.4 - 130 - 230 * r(3),
      s = t - f.t,
      x = a[0] + f.spill * 30 + vx * s,
      y = a[1] + SEAT - 78 + vy * s + 0.5 * 1500 * s * s,
      R = 3.5 + 4.5 * r(4);
    if (x < 18 || x > 522 || y < 262) continue;
    if (y > 684) {
      fx.poly(
        circle(x, 685, R * 1.7, 10).map(q => [q[0], 685 + (q[1] - 685) * 0.4]),
        COFFEE,
      );
      continue;
    }
    const v = Math.atan2(vy + 1500 * s, vx),
      c = Math.cos(v),
      z = Math.sin(v);
    fx.poly(
      [
        [x - c * R * 2.3, y - z * R * 2.3],
        ...Array.from({ length: 9 }, (_, j) => {
          const q = v + (j / 8 - 0.5) * 3.6;
          return [x + Math.cos(q) * R, y + Math.sin(q) * R];
        }),
      ],
      COFFEE,
      `stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"`,
    );
  }
  return n;
};
const robot = (fx, f, { spill = null, t = 0, floor = true } = {}) => {
  if (floor)
    fx.pen(
      [
        [40, 690],
        [500, 690],
      ],
      INK,
      3,
      3,
      1,
      0.6,
    );
  const [x, y] = BASE,
    p = tip(f.l),
    mid = [x + Math.sin(f.m * DEG) * L * 0.5, y - Math.cos(f.m * DEG) * L * 0.5],
    C = Array.from({ length: 13 }, (_, i) => {
      const u = i / 12,
        q = 1 - u;
      return [q * q * x + 2 * q * u * mid[0] + u * u * p[0], q * q * y + 2 * q * u * mid[1] + u * u * p[1]];
    }),
    side = g =>
      C.map((c, i) => {
        const a = C[Math.max(0, i - 1)],
          b = C[Math.min(12, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          w = lerp(19, 11, i / 12) * g;
        return [c[0] - ((b[1] - a[1]) / l) * w, c[1] + ((b[0] - a[0]) / l) * w];
      }),
    arm = [...side(1), ...side(-1).reverse()];
  const ped = [
    [x - 58, 690],
    [x - 44, 658],
    [x + 44, 658],
    [x + 58, 690],
  ];
  fx.poly(ped, SLATE).pen(ped, INK, 3.2, 4, 1, 0.4, true);
  fx.poly(arm, GOLD).pen(arm, INK, 3.2, 5, 1, 0.3, true);
  fx.line(C.slice(2, 11), mix(GOLD, INK, 0.25), 2.4);
  fx.dot(x, y, 33, SLATE)
    .pen(circle(x, y, 33, 22), INK, 3.2, 6, 1, 0.5, true)
    .dot(x, y, 13, CREAM)
    .pen(circle(x, y, 13, 14), INK, 2.8, 7, 1, 0.3, true);
  const s = f.m * DEG;
  fx.line(
    [
      [x, y],
      [x + Math.sin(s) * 13, y - Math.cos(s) * 13],
    ],
    INK,
    4,
  );
  const [cx, cy] = [p[0], p[1] + SEAT],
    M = mug(cx, cy); // the cup stays level
  fx.pen(
    [
      [cx + 28, cy - 62],
      [cx + 48, cy - 58],
      [cx + 46, cy - 28],
      [cx + 27, cy - 24],
    ],
    INK,
    9,
    8,
    1,
    0.3,
  ).pen(
    [
      [cx + 28, cy - 62],
      [cx + 48, cy - 58],
      [cx + 46, cy - 28],
      [cx + 27, cy - 24],
    ],
    CREAM,
    4,
    8,
    1,
    0.3,
  );
  fx.poly(M, CREAM);
  const deep = (f.low / 0.1) * 78,
    k = clamp(f.slope * 30, -78, 78),
    hi = q => clamp(cy - 78 + deep + q * k, cy - 78, cy - 6);
  fx.inside(M, () =>
    fx
      .poly(
        [
          [cx - 32, hi(1)],
          [cx + 32, hi(-1)],
          [cx + 32, cy + 4],
          [cx - 32, cy + 4],
        ],
        COFFEE,
      )
      .line(
        [
          [cx - 32, hi(1)],
          [cx + 32, hi(-1)],
        ],
        mix(COFFEE, INK, 0.5),
        2.6,
      ),
  );
  fx.pen(M, INK, 3.2, 9, 1, 0.3, true);
  fx.line(
    [
      [cx - 27, cy + 3],
      [cx + 27, cy + 3],
    ],
    INK,
    8,
  )
    .line(
      [
        [cx - 26, cy + 3],
        [cx + 26, cy + 3],
      ],
      '#c9ced8',
      3.4,
    )
    .line([p, [cx, cy + 6]], INK, 9);
  fx.dot(p[0], p[1], 14, SLATE)
    .pen(circle(p[0], p[1], 14, 14), INK, 3, 10, 1, 0.3, true)
    .dot(p[0], p[1], 4, CREAM);
  if (spill) drops(fx, spill, t);
};
const small = (fx, x, y, z, fn) =>
  fx.group(`transform="translate(${(x - 270 * z).toFixed(1)} ${(y - 690 * z).toFixed(1)}) scale(${z})"`, fn);
const SLOW = 0.5,
  START = 0.45,
  hook = (fx, q) => {
    const t = Math.max(0, (q - START) * 0.8);
    ghost(fx, TO);
    robot(fx, at(SLAM, t), { spill: SLAM, t });
  };
/** A small graph with an axis along the bottom. */
const axes = (fx, l, t, r, b) =>
  fx
    .pen(
      [
        [l, t],
        [l, b],
      ],
      INK,
      3,
      3,
      1,
      0.4,
    )
    .pen(
      [
        [l, b],
        [r, b],
      ],
      INK,
      3,
      4,
      1,
      0.4,
    );

export default {
  still: true,
  title: 'Why does a robot arm overshoot?',
  source: 'https://hades.mech.northwestern.edu/images/7/7f/MR.pdf',
  caption: `The gentle arm finishes first. Same arm, same motor, same controller.\n\nTell an arm "be there now" and it uses full power, then can't stop in time. Give it a moving target that speeds up, cruises and slows down, and it can keep up the whole way. That plan is called a motion profile.\n\nThis is a real simulation of one 40 cm arm turning 80 degrees, with a joint that gives a little. The sudden order swings ${past(SLAM).toFixed(0)} degrees past and takes ${settled(SLAM).toFixed(1)} s to stay within 1 degree. The ramp takes ${settled(RAMP).toFixed(1)} s and goes ${past(RAMP).toFixed(1)} degrees past. The slam does reach the spot sooner. It just can't stay there. We play it slowed down, the cup is drawn a bit large, and how far the drops fly is a rough guess.\n\nWhat did your robot knock over?\n\nSource: Modern Robotics, Lynch and Park, chapter 9.`,
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'Why does a robot arm overshoot?',
      show: 'Why does a robot arm\n*overshoot?*',
      size: 52,
      hold: 0.5,
    },
    {
      id: 'ask',
      say: 'You told it to be there right now, so it slams to full power.',
      show: 'The order:\n*"Now!"*',
      hold: 0.3,
    },
    { id: 'past', say: "But it's heavy, so it can't stop in time!", show: "It can't *stop*\nin time", hold: 0.4 },
    {
      id: 'wobble',
      say: 'It swings back and forth, and there goes your coffee!',
      show: 'Bye bye,\n*coffee*',
      hold: 0.5,
    },
    {
      id: 'ramp',
      say: "So don't yell. Give it a speed hill, where it speeds up, cruises, and slows down.",
      show: 'Give it a\n*speed hill*',
      hold: 0.5,
    },
    {
      id: 'both',
      say: "It's the same arm and the same motor, but the gentle one finishes first!",
      show: 'Gentle\nfinishes *first*',
      hold: 2.4,
    },
    {
      id: 'name',
      say: 'That speed hill is called a motion profile.',
      name: ['motion profile', 0.55],
      show: 'Plan the\n*speed*, too',
      hold: 0.5,
    },
    {
      id: 'use',
      say: "If your robot is jerky, don't just turn it down. Ramp it up, then ramp it down.",
      show: '*Ramp* up,\nramp down',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      arrow = (P, c) => {
        const a = P.at(-2),
          e = P.at(-1),
          q = Math.atan2(e[1] - a[1], e[0] - a[0]);
        fx.line(P, INK, 9).line(P, c, 5);
        fx.poly(
          [
            [e[0] + Math.cos(q) * 16, e[1] + Math.sin(q) * 16],
            [e[0] - Math.sin(q) * 11, e[1] + Math.cos(q) * 11],
            [e[0] + Math.sin(q) * 11, e[1] - Math.cos(q) * 11],
          ],
          c,
          `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`,
        );
      };
    const swing = (a, z, r, c) =>
      arrow(
        Array.from({ length: 14 }, (_, i) => {
          const w = lerp(a, z, i / 13) * DEG;
          return [BASE[0] + Math.sin(w) * r, BASE[1] - Math.cos(w) * r];
        }),
        c,
      );
    const hit = SLAM.findIndex(f => f.l > TO) / KEEP,
      top = SLAM.reduce((s, f) => (f.l > s.l ? f : s)).t;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'ask') {
      const k = ease(T / 0.35),
        g = b.len - 1.15,
        q = Math.max(0, T - g),
        t2 = Math.min(hit, q * 0.24);
      fx.fade(1 - k, () => hook(fx, 2.4));
      fx.fade(k, () => {
        if (T > 0.5) ghost(fx, TO, RED);
        robot(fx, at(SLAM, t2), { spill: SLAM, t: t2 });
        if (T > 0.8 && t2 <= 0) d.note(tip(TO)[0], 340, '"Now!"', 32, '*');
        if (q > 0 && q < 0.9) fx.shine(...BASE, 44, RED, T, { n: 14, long: 0.5, width: 4 });
      });
      if (q > 0) d.note(408, 640, 'full power', 28);
    }
    if (b.id === 'past') {
      const s = lerp(1.15 * 0.24, top, ease(T / 1.7));
      ghost(fx, TO);
      robot(fx, at(SLAM, s), { spill: SLAM, t: s });
      if (s > top * 0.97) {
        swing(TO, at(SLAM, top).l - 4, 150, RED);
        (d.note(142, 470, `${past(SLAM).toFixed(0)} degrees`, 30, '*'), d.note(142, 506, 'too far', 30, '*'));
      }
    }
    if (b.id === 'wobble') {
      const s = top + T * 0.62;
      ghost(fx, TO);
      robot(fx, at(SLAM, s), { spill: SLAM, t: s });
    }
    if (b.id === 'ramp') {
      const k = ease(T / 0.5),
        g = 0.4 + b.len * 0.42,
        s = clamp((T - g) / (b.len - g - 0.5)) * MOVE * 1.12,
        z = lerp(1, 0.74, k),
        X = q => lerp(120, 430, q / 1.35),
        Y = q => lerp(424, 296, q);
      small(fx, 270, lerp(690, 700, k), z, () => {
        ghost(fx, at(RAMP, s).ask, BLUE);
        robot(fx, at(RAMP, s));
      });
      if (k >= 1) {
        axes(fx, 110, 280, 450, 426);
        d.note(78, 300, 'speed', 25);
        d.note(438, 452, 'time', 25);
        const H = [
            [0, 0],
            [MOVE * 0.35, 1],
            [MOVE * 0.65, 1],
            [MOVE, 0],
            [1.3, 0],
          ].map(([a, c]) => [X(a), Y(c)]),
          u = clamp((T - 0.6) / (g - 0.7)) * 4,
          P = H.slice(0, Math.floor(u) + 1);
        if (u < 4) {
          const i = Math.floor(u);
          P.push([lerp(H[i][0], H[i + 1][0], u - i), lerp(H[i][1], H[i + 1][1], u - i)]);
        }
        if (P.length > 1) {
          fx.poly([...P, [P.at(-1)[0], Y(0)], [P[0][0], Y(0)]], '#cfe6f7');
          fx.line(P, INK, 9).line(P, BLUE, 5);
          axes(fx, 110, 280, 450, 426);
        }
        if (s > 0) {
          const sp = Math.abs(ramp(s)[1]) / Math.abs(ramp(MOVE / 2)[1]);
          fx.ball(X(Math.min(1.3, s)), Y(sp), 10, RED, 4);
        }
      }
    }
    if (b.id === 'both') {
      const s = Math.min(END, Math.max(0, T - 0.5) * SLOW),
        X = q => lerp(72, 500, q / 2.3),
        Y = a => lerp(468, 280, (a + 40) / 100);
      for (const [S, x, name, c, sp] of [
        [SLAM, 146, 'slam', RED, true],
        [RAMP, 394, 'ramp', BLUE, false],
      ]) {
        small(fx, x, 672, 0.45, () => {
          ghost(fx, TO);
          robot(fx, at(S, s), { spill: sp ? S : null, t: s, floor: false });
        });
        d.note(x, 702, name, 28);
        const P = S.filter(f => f.t <= Math.min(s, 2.3))
          .filter((_, i) => i % 3 === 0)
          .map(f => [X(f.t), Y(f.l)]);
        if (P.length > 1) fx.line(P, INK, 8).line(P, c, 4.6);
        if (s > settled(S)) {
          const p = [X(settled(S)), Y(TO)];
          fx.dot(...p, 8, c).pen(circle(...p, 8, 12), INK, 2.6, 4, 1, 0.3, true);
          d.note(sp ? 428 : p[0] + 10, 366, `${settled(S).toFixed(1)} s`, 30, sp ? undefined : '*');
        }
      }
      dash(
        fx,
        [
          [72, Y(TO)],
          [500, Y(TO)],
          [500, Y(TO)],
        ],
        INK,
        2,
      );
      axes(fx, 66, 262, 500, 470);
      d.note(470, 308, 'goal', 25);
    }
    if (b.id === 'name') {
      const Y = q => lerp(640, 420, q),
        X = q => lerp(126, 455, q / 1.35),
        k = clamp(T / 0.9),
        H = [
          [0, 0],
          [MOVE * 0.35, 1],
          [MOVE * 0.65, 1],
          [MOVE, 0],
        ].map(([a, c]) => [X(a), Y(c * ease(k))]);
      fx.poly(H, '#cfe6f7');
      fx.line([...H, [X(1.32), Y(0)]], INK, 12).line([...H, [X(1.32), Y(0)]], BLUE, 7);
      axes(fx, 96, 340, 474, 642);
      d.note(86, 326, 'speed', 27);
      d.note(440, 686, 'time', 27);
      if (k >= 1) {
        const s = ((T - 0.9) * 0.5) % 1.35,
          sp = s > MOVE ? 0 : ramp(s)[1] / ramp(MOVE / 2)[1];
        fx.ball(X(s), Y(sp), 15, RED, 4);
        for (const [w, x, y] of [
          ['speed up', 152, 436],
          ['cruise', 272, 396],
          ['slow down', 424, 470],
        ])
          d.note(x, y, w, 26);
      }
    }
    if (b.id === 'use') {
      const lap = MOVE + 0.7,
        q = Math.max(0, T - 0.4) * 0.85,
        n = Math.floor(q / lap),
        s = q % lap,
        f = { ...at(RAMP, s) };
      if (n % 2) for (const k of ['l', 'm', 'slope', 'ask']) f[k] *= -1;
      ghost(fx, f.ask, BLUE);
      robot(fx, f);
      if (T > 0.4)
        d.note(
          270,
          296,
          s < MOVE * 0.35 ? 'speed up' : s < MOVE * 0.65 ? 'cruise' : s < MOVE ? 'slow down' : 'steady!',
          30,
          '*',
        );
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(1 - k, () => robot(fx, at(RAMP, 3)));
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts'))
  for (const [n, S] of [
    ['slam', SLAM],
    ['ramp', RAMP],
  ])
    console.log(
      n,
      'past',
      past(S).toFixed(1),
      'settled',
      settled(S).toFixed(2),
      'first there',
      (S.findIndex(f => f.l > TO - 1) / KEEP).toFixed(2),
      'worst slosh cm',
      (Math.max(...S.map(f => Math.abs(f.slope))) * CUP * 100).toFixed(1),
      'room',
      ROOM * 100,
      'spilled',
      S.some(f => f.spill),
    );
