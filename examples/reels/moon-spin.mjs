// The Moon, with its real dark plains in their real places (longitude, latitude, size in degrees), and one red pin in the side that faces us.
// lap: how far it has gone around Earth. turn: how far it has turned on its own axis. Two separate numbers, so the wrong idea can be shown failing.
import { CREAM, INK, circle, clamp, ease, lerp, noise, pop, rnd } from '../../engine/fx.mjs';
import { WINDOW } from '../../engine/back.mjs';
const rad = Math.PI / 180,
  RED = '#e8503f',
  STONE = '#e9dfc6',
  DARK = '#8f8a9c';
const PLAINS = [
  [-16, 33, 18],
  [18, 28, 11],
  [31, 8, 14],
  [59, 17, 8],
  [51, -6, 11],
  [35, -15, 7],
  [-17, -20, 11],
  [-39, -24, 7],
  [-57, 22, 15],
  [-52, 4, 15],
  [-34, 6, 12],
  [4, 13, 6],
  [-18, 56, 6],
  [2, 57, 6],
  [22, 56, 6],
  /* the back has hardly any */ [147, 27, 6],
  [-93, -19, 6],
  [163, -34, 5],
  [129, -20, 4],
];
const PITS = [
  [-11, -43, 5],
  [-20, 10, 3.4],
  [15, -30, 4],
  [-2, -52, 6],
  [24, -42, 5],
  [40, -48, 4],
  [-30, -60, 5],
  [2, -14, 4],
  [60, 48, 4],
  [-66, -50, 5],
  [68, -32, 5],
  ...(() => {
    const P = [];
    for (let i = 0; P.length < 58 && i < 900; i++) {
      const p = [98 + 164 * rnd(i, 61), Math.asin(1.9 * rnd(i, 62) - 0.95) / rad, 3 + 10 * rnd(i, 63) ** 2.2];
      if (P.every(q => Math.hypot((q[0] - p[0]) * Math.cos(p[1] * rad), q[1] - p[1]) > (q[2] + p[2]) * 1.02)) P.push(p);
    }
    return P;
  })(),
];
/** The Moon at (x, y). face: the way its front points, seen from above; -90 is toward us. pitch: how far above it we are. pin: 0 to 1, long: how far it sticks out. */
const moon = (fx, x, y, r, { face = -90, pitch = 0, pin = 0, long = 0.36, seed = 2 } = {}) => {
  const cp = Math.cos(pitch * rad),
    sp = Math.sin(pitch * rad),
    at = (lo, la, h = 1) => {
      const a = (lo + face) * rad,
        b = la * rad,
        X = h * Math.cos(b) * Math.cos(a),
        Y = h * Math.cos(b) * Math.sin(a),
        Z = h * Math.sin(b);
      return [X, Z * cp + Y * sp, Y * cp - Z * sp];
    },
    page = p => [x + p[0] * r, y - p[1] * r],
    K = clamp(r / 110, 0.35, 1.6);
  const blob = (lo, la, s, i, rough, n = 22) => {
    const P = Array.from({ length: n }, (_, k) => {
      const q = (k / n) * 6.2832,
        w = s * (1 + rough * noise(k * 0.9, i));
      return at(lo + (Math.cos(q) * w) / Math.cos(la * rad), la + Math.sin(q) * w);
    });
    if (!P.some(p => p[2] < 0)) return null;
    return P.map(p => {
      if (p[2] <= 0) return page(p);
      const l = Math.hypot(p[0], p[1]) || 1;
      return page([p[0] / l, p[1] / l]);
    });
  };
  const tip = at(0, 0, 1 + long),
    stick = () => {
      if (pin < 0.02) return;
      const a = page(at(0, 0, 0.98)),
        b = page(at(0, 0, 1 + long * pin)),
        z = Math.max(6, r * 0.13) * Math.min(1, pin * 1.4);
      fx.line([a, b], INK, Math.max(4.5, r * 0.07))
        .line([a, b], '#d8dce2', Math.max(2, r * 0.035))
        .ball(...b, z, RED, 7);
    };
  if (tip[2] > 0.02) stick();
  fx.dot(x, y, r, STONE);
  const P = PLAINS.map((p, i) => blob(...p, i, 0.22)).filter(Boolean);
  for (const p of P) fx.poly(p, INK, `stroke="${INK}" stroke-width="${(3.4 * K).toFixed(1)}" stroke-linejoin="round"`);
  for (const p of P) fx.poly(p, DARK);
  PITS.forEach(([lo, la, s], i) => {
    if (s * r < 170) return;
    const p = blob(lo, la, s, i + 40, 0.08, 14);
    if (!p) return;
    fx.poly(p, i % 3 ? '#cfc3ab' : '#b9ae9c').pen(p, INK, clamp((s * r) / 420, 1.1, 2.4), i, 1, 0.5, true);
    const q = blob(lo + s * 0.12, la - s * 0.12, s * 0.62, i + 40, 0.08, 10);
    if (q && s * r > 420) fx.line(q.slice(5, 10), INK, 1.3, 0.7);
  });
  const h = { gap: 6.4 * K, width: 1.5 * K, turn: -46 };
  fx.hatch(x, y, r, '#4a4356', { ...h, from: 0.4 })
    .hatch(x, y, r, '#4a4356', { ...h, from: 0.7, turn: 24, seed: 4 })
    .pen(circle(x, y, r), INK, 3.2 * K, seed, 1, K, true);
  if (tip[2] <= 0.02) stick();
};
const FAR = 152,
  TOP = [270, 380],
  SPOT = a => [TOP[0] + FAR * Math.cos(a * rad), TOP[1] - FAR * Math.sin(a * rad) * 0.6],
  SMALL = { pitch: 50, pin: 1, long: 0.62 }; // seen from high enough that the pin always shows
/** From above: Earth, the path, the Moon. Below it, the same Moon as seen from Earth. */
const orbit = (fx, d, lap, turn, t, { ghosts = [], line = true } = {}) => {
  const p = SPOT(lap),
    back = Math.sin(lap * rad) > 0,
    it = () => moon(fx, ...p, 36, { face: turn, ...SMALL }),
    old = g => {
      /* where it was: a pencil outline and its pin */ const q = SPOT(g),
        c = Math.cos(g * rad),
        z = Math.sin(g * rad) * 0.77,
        e = k => [q[0] - c * 36 * k, q[1] + z * 36 * k];
      fx.pen(circle(...q, 33), '#c9d6f0', 2, g, 1, 0.6, true)
        .line([e(1), e(1.6)], '#c9d6f0', 2.4)
        .ball(...e(1.62), 6, RED, 7);
    };
  for (let i = 0; i < 48; i += 2) fx.line([SPOT(i * 7.5), SPOT(i * 7.5 + 7.5)], '#a9c1ea', 2.2);
  if (line)
    for (let i = 0; i < 9; i += 2)
      fx.line(
        [
          [lerp(TOP[0], p[0], i / 9), lerp(TOP[1], p[1], i / 9)],
          [lerp(TOP[0], p[0], (i + 1) / 9), lerp(TOP[1], p[1], (i + 1) / 9)],
        ],
        '#ffc933',
        2.6,
      );
  for (const g of ghosts) if (Math.sin(g * rad) > 0) old(g);
  if (back) it();
  fx.globe(...TOP, 50, 72 + t * 40);
  for (const g of ghosts) if (Math.sin(g * rad) <= 0.01) old(g);
  if (!back) it();
  moon(fx, 270, 602, 84, { face: turn - lap - 270, pin: 1 });
  d.note(112, 654, 'what we', 25, 'cream');
  d.note(112, 682, 'see', 25, 'cream');
};
/** The first and the last picture: the side we know, rocking a little as it really does, and an arrow around to the side we don't. */
const asks = (fx, d, t, ask = true) => {
  const arc = q => [270 + 214 * Math.cos(q * rad), 500 + 52 * Math.sin(q * rad)],
    path = (a, b) => Array.from({ length: 16 }, (_, i) => arc(lerp(a, b, i / 15))),
    draw = (P, more = 0) => fx.line(P, INK, 10 + more).line(P, '#ffc933', 5.5),
    w = (((t * 0.8) % 1) + 1) % 1;
  draw(path(-28, -76));
  moon(fx, 270, 474, 166, { face: -90 + 7 * Math.sin(t * 2.1), pitch: 4 * Math.sin(t * 1.3) }); // the far half of the arrow goes behind it
  for (let q = 100 - w * 24; q > -24; q -= 24) {
    const a = Math.min(92, q),
      e = Math.max(-26, q - 14);
    if (a > e) draw(path(a, e));
  }
  if (ask) d.note(462, 372 + 5 * Math.sin(t * 2.6), '?', 78, 'cream');
};
/** Standing at the pin. Everything in the sky slides by except Earth. */
const ground = (fx, t) =>
  fx.inside(WINDOW, () => {
    for (let i = 0; i < 34; i++) {
      const x = ((((rnd(i, 80) * 560 - t * 26) % 560) + 560) % 560) - 10;
      fx.spark(x, 246 + 300 * rnd(i, 81), 3 + 5 * rnd(i, 82), i % 4 ? CREAM : '#ffd98a');
    }
    fx.shine(270, 396, 104, '#8cc4ef', t, { n: 30, long: 0.1, width: 2 }).globe(270, 396, 92, 72 + t * 60);
    const top = (x, h, a, s) => h + noise(x * 0.012, s) * a + noise(x * 0.06, s) * a * 0.12,
      hill = (h, a, s, c) => {
        const P = Array.from({ length: 56 }, (_, i) => [i * 10 - 5, top(i * 10 - 5, h, a, s)]);
        fx.poly([[-20, 900], ...P, [580, 900]], c).pen(P, INK, 2.8, s);
      };
    hill(566, 26, 3, '#a59eac');
    for (let i = 0; i < 44; i++) {
      const x = i * 13 - 8,
        y = top(x, 566, 26, 3) + 7;
      fx.line(
        [
          [x, y],
          [x - 10, y + 16 + 20 * rnd(i, 83)],
        ],
        '#5d5668',
        1.5,
      );
    }
    hill(618, 12, 6, STONE);
    for (const [x, y, w] of [
      [96, 664, 40],
      [420, 672, 52],
      [352, 640, 20],
      [180, 690, 22],
      [470, 636, 16],
    ]) {
      const P = circle(x, y, w).map(p => [p[0], y + (p[1] - y) * 0.3]);
      fx.poly(P, '#b9ae9c')
        .pen(P, INK, 2, x, 1, 0.7, true)
        .line(
          P.slice(13, 23).map(p => [p[0], p[1] + 4]),
          INK,
          1.4,
          0.6,
        );
    }
    fx.line(
      [
        [318, 650],
        [318, 566],
      ],
      INK,
      9,
    )
      .line(
        [
          [318, 650],
          [318, 566],
        ],
        '#d8dce2',
        5,
      )
      .ball(318, 556, 22, RED, 7);
    {
      const x = 236,
        y = 652,
        S = '#f6f3ea';
      for (const [A, w] of [
        [
          [
            [x - 9, y - 30],
            [x - 12, y],
          ],
          15,
        ],
        [
          [
            [x + 9, y - 30],
            [x + 12, y],
          ],
          15,
        ],
        [
          [
            [x + 14, y - 62],
            [x + 36, y - 92 + 2 * noise(t * 3, 2)],
          ],
          13,
        ],
        [
          [
            [x - 14, y - 62],
            [x - 26, y - 38],
          ],
          13,
        ],
      ])
        fx.line(A, INK, w + 4).line(A, S, w);
      const B = [
        [x - 18, y - 28],
        [x - 20, y - 70],
        [x + 20, y - 70],
        [x + 18, y - 28],
      ];
      fx.poly(B, S)
        .pen(B, INK, 2.4, 4, 1, 0.5, true)
        .ball(x, y - 86, 21, S, 3)
        .poly(circle(x + 3, y - 87, 13), '#22386b')
        .pen(circle(x + 3, y - 87, 13), INK, 2, 5, 1, 0.4, true)
        .line(
          [
            [x - 3, y - 92],
            [x + 3, y - 96],
          ],
          CREAM,
          3,
        );
      fx.line(
        [
          [x - 8, y - 48],
          [x + 8, y - 48],
        ],
        RED,
        5,
      );
    }
  });
/** Luna 3: a drum with stubby aerials. */
const probe = (fx, x, y, r, lean) =>
  fx.group(`transform="rotate(${lean} ${x.toFixed(1)} ${y.toFixed(1)})"`, () => {
    for (const s of [-1, 1])
      for (const k of [-0.5, 0.5])
        fx.line(
          [
            [x + k * r, y + s * r * 0.8],
            [x + k * r * 2.6, y + s * r * 2],
          ],
          CREAM,
          2.6,
        );
    const B = [
      [x - r * 0.6, y - r],
      [x + r * 0.6, y - r],
      [x + r * 0.6, y + r],
      [x - r * 0.6, y + r],
    ];
    fx.poly(B, '#ffc933');
    for (const k of [-0.55, 0, 0.55])
      fx.poly(
        [
          [x - r * 0.6, y + k * r - 3],
          [x + r * 0.6, y + k * r - 3],
          [x + r * 0.6, y + k * r + 3],
          [x - r * 0.6, y + k * r + 3],
        ],
        '#2f6fae',
      );
    fx.pen(B, INK, 2.6, 4, 1, 0.5, true).ball(x, y - r * 1.25, r * 0.4, '#d8dce2', 4);
  });
/** Try it at home, from straight above: a chair, and you walking around it with your nose (the red pin) always toward it. */
const walk = (fx, u, t) =>
  fx.inside(WINDOW, () => {
    fx.poly(WINDOW, '#d9b98c');
    for (let i = 0; i < 12; i++)
      fx.line(
        [
          [0, 250 + i * 42],
          [540, 252 + i * 42],
        ],
        '#b08f63',
        2,
      );
    const O = [270, 476],
      P = q => [O[0] + 158 * Math.cos(q * rad), O[1] + 158 * Math.sin(q * rad)];
    fx.dot(...O, 98, '#7fae9b').pen(circle(...O, 98), INK, 3, 3, 1, 0.8, true);
    for (let i = 0; i < 48; i += 2) fx.line([P(i * 7.5), P(i * 7.5 + 7.5)], INK, 2.4);
    const box = (l, t, r, b, c) =>
      fx.poly(
        [
          [l, t],
          [r, t + 1],
          [r - 1, b],
          [l + 1, b - 1],
        ],
        c,
        `stroke="${INK}" stroke-width="3.2" stroke-linejoin="round"`,
      );
    box(234, 444, 306, 514, '#e0a04a');
    box(230, 430, 310, 446, '#b9763a');
    const you = (q, a) =>
      fx.fade(a, () => {
        const p = P(q);
        fx.group(`transform="translate(${p[0].toFixed(1)} ${p[1].toFixed(1)}) rotate(${(q - 90).toFixed(1)})"`, () => {
          const S = circle(0, 0, 40, 26).map(([x, y]) => [x, y * 0.46]);
          for (const s of [-1, 1]) fx.ball(s * 14, -13 + 9 * s * Math.sin(t * 9) * (a === 1 ? 1 : 0), 8, INK, 3);
          fx.poly(S, '#4a9fe0')
            .pen(S, INK, 3.2, 4, 1, 0.5, true)
            .ball(0, 0, 21, '#6b4a36', 5)
            .ball(0, -24, 7.5, RED, 7);
        });
      });
    for (const g of [90, 180, 270, 360]) if (u * 360 > g - 90 + 40 && !(g === 90 && u > 0.9)) you(g, 0.42);
    you(90 + 360 * u, 1); // the nose points at the chair, so it has pointed every way there is
  });
const NIGHT = { mood: 'space', seed: 7 };
export default {
  still: true,
  back: NIGHT,
  title: 'Why do we never see the back of the Moon?',
  source: 'https://science.nasa.gov/moon/tidal-locking/', // far side: https://science.nasa.gov/resource/first-photo-of-the-lunar-far-side/ and https://svs.gsfc.nasa.gov/4109. 27 days and 59%: https://svs.gsfc.nasa.gov/10836. Earth never sets: NASA LRO, https://www.nasa.gov/image-article/nasa-releases-new-high-resolution-earthrise-image-2/
  caption:
    "The Moon spins. We never see it happen, and that is why we never see its back.\n\nOne turn and one trip around Earth both take about 27 days, so the same side always faces us. This is called tidal locking. It also rocks a little, so over time we get to see about 59% of it. Nobody saw the back until Luna 3 flew behind it in October 1959. Sizes and distances here are not to scale.\n\nTry it: walk around a chair, always facing it. By the time you're back, you've turned once too.\n\nIf you stood at the red pin, Earth would hang in almost the same spot all year. Would you get bored of that view?",
  vars: { lap: 180 },
  beats: [
    {
      id: 'hook',
      say: 'Why do we never see the back of the Moon?',
      show: 'Why do we never see\nthe *back* of the Moon?',
      size: 50,
      hold: 0.2,
    },
    { id: 'pin', say: 'Stick a red pin in the side facing us.', show: 'Follow the\n*red pin*', hold: 0.5 },
    {
      id: 'still',
      say: "If the Moon didn't spin, half a lap later, we'd see its back!",
      show: "If it *didn't*\nspin...",
      from: { lap: 180 },
      to: { lap: 360 },
      steady: true,
      hold: 0.9,
    },
    {
      id: 'spin',
      say: 'So it must be spinning. Every quarter lap, it makes a quarter turn.',
      show: '¼ lap,\n*¼ turn*',
      from: { lap: 180 },
      to: { lap: 270 },
      hold: 0.3,
    },
    {
      id: 'lock',
      say: "One lap takes exactly one spin, because Earth's gravity locked it that way. That's called tidal locking.",
      name: ['tidal locking', 0.68],
      show: 'One lap.\n*One spin.*',
      to: { lap: 540 },
      dur: 4,
      hold: 0.5,
    },
    {
      id: 'look',
      say: "So what's back there? In 1959, a spacecraft took a look.",
      show: "So what's\n*back there?*",
      hold: 0.2,
    },
    {
      id: 'back',
      say: 'There are hardly any dark patches, just craters everywhere!',
      show: 'It has a\n*different* face',
      hold: 1.7,
    },
    { id: 'ground', say: 'From our pin, Earth never sets.', show: 'From here, Earth\n*never sets*', hold: 0.9 },
    {
      id: 'try',
      say: "Try it! Walk around a chair while you face it, and you'll spin once too.",
      show: 'Circle a chair.\nYou *spin once*',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len;
    if (b.id === 'hook') asks(fx, d, T);
    if (b.id === 'pin') {
      const g = pop((T - 1) / 0.35),
        k = ease((T - b.len + 0.7) / 0.7),
        r = lerp(168, 84, k),
        y = lerp(474, 602, k);
      if (k > 0) fx.fade(k, () => orbit(fx, d, 180, 0, t));
      moon(fx, 270, y, r, { face: -90 + 7 * Math.sin((T + 2) * 2.1) * (1 - ease(T / 0.8)), pin: g });
      fx.burst(270, 474, (T - 1.1) / 0.6, 120);
    }
    if (b.id === 'still') {
      orbit(fx, d, v.lap, 0, t);
      if (T > b.len - 1.3) {
        fx.shine(270, 602, 92, RED, T, { n: 22, long: 0.16, width: 3.4 });
        d.note(430, 612, 'the back!', 26, '*');
      }
    }
    if (b.id === 'spin') orbit(fx, d, v.lap, v.lap + 180, t, { ghosts: v.lap > 200 ? [180] : [] });
    if (b.id === 'lock') {
      orbit(fx, d, v.lap, v.lap + 180, t, {
        ghosts: [180, 270, 360, 450].filter(g => v.lap > g + 26 && v.lap < g + 334 && (g !== 450 || T < b.len * 0.6)),
      });
      if (T > b.len * 0.5) fx.shine(270, 602, 92, '#ffc933', T, { n: 22, long: 0.14, width: 3 });
    }
    if (b.id === 'look') {
      // the camera goes along with the spacecraft, around to the other side
      const k = ease(T / 0.7),
        w = ease((T - 1.5) / (b.len - 1.6)),
        r = lerp(lerp(84, 168, k), 206, w);
      fx.fade(1 - k * 1.4, () => orbit(fx, d, 180, 0, t));
      moon(fx, 270, lerp(lerp(602, 474, k), 476, w), r, {
        face: -90 - 180 * w,
        pin: 1,
        long: lerp(0.36, 0.16, w * 4 > 1 ? 1 : w * 4),
      });
      const q = clamp((T - 1.2) / (b.len - 1.2));
      if (q > 0) {
        const s = ease(q),
          x = lerp(560, 404, pop(q * 1.6)) - 40 * s,
          y = lerp(660, 330, s);
        probe(fx, x, y, 21, -40 + 30 * s);
      }
    }
    if (b.id === 'back') {
      const k = ease((T - 1) / 1.2);
      moon(fx, 270, 476, lerp(206, 218, k), { face: -270 + 9 * k, pin: 1 });
      if (T < 1.3) probe(fx, 364 - 260 * ease(T / 1.3), 330 - 130 * ease(T / 1.3) ** 2, 21, -10 - 50 * T);
      fx.burst(364, 318, T / 0.5, 110);
    }
    if (b.id === 'ground') {
      const k = ease(T / 0.6);
      if (k < 1) moon(fx, 270, 476, 218, { face: -261 });
      iris(fx, k, () => {
        if (k < 1) fx.poly(WINDOW, '#22386b');
        ground(fx, T);
      });
    }
    if (b.id === 'try') {
      const k = ease(T / 0.5);
      if (k < 1) ground(fx, T + 5);
      fx.fade(k, () => walk(fx, ease((T - 0.9) / (b.len - 1.5)), T));
      if (k >= 1) d.note(270, 486, 'chair', 24);
    }
    if (b.id === 'loop') {
      const g = ease((u - 0.3) / 0.5);
      if (g < 1) walk(fx, 1, 0);
      iris(fx, g, () => {
        if (g < 1) fx.poly(WINDOW, '#22386b');
        asks(fx, d, T - b.len, g >= 1);
      });
    }
  },
};
/** The next picture opens inside a hand-cut hole. */
const iris = (fx, g, fn) => {
  if (g <= 0) return;
  if (g >= 1) return fn();
  fx.inside(
    circle(270, 476, 420 * g, 40).map((p, i) => [p[0] + 9 * noise(i, 3), p[1] + 9 * noise(i, 4)]),
    fn,
  );
};
