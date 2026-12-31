// The cat really is a sum of spinning circles. We take its outline, 1,024 points along one closed line, and work out its Fourier series when the file loads.
// Every circle's size, start and speed comes from that. Nothing is nudged to look better. Only the face is added by hand.
import { CREAM, INK, circle, clamp, ease, lerp, mix, pop } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  TAU = Math.PI * 2,
  N = 1024;

/** A smooth closed line through points. A third number of 1 marks a sharp corner. */
const smooth = P =>
  P.flatMap((p, i) => {
    const n = P.length,
      q = P[(i + 1) % n],
      a = p[2] ? p : P[(i - 1 + n) % n],
      b = q[2] ? q : P[(i + 2) % n];
    return Array.from({ length: 24 }, (_, k) => {
      const t = k / 24,
        f = j =>
          0.5 *
          (2 * p[j] +
            (q[j] - a[j]) * t +
            (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * t * t +
            (3 * p[j] - a[j] - 3 * q[j] + b[j]) * t ** 3);
      return [f(0), f(1)];
    });
  });
/** The same line, walked at an even pace. */
const even = P => {
  const L = [0];
  P.forEach((p, i) => {
    const q = P[(i + 1) % P.length];
    L.push(L[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  let j = 0;
  return Array.from({ length: N }, (_, i) => {
    const s = (i / N) * L.at(-1);
    while (L[j + 1] < s) j++;
    const u = (s - L[j]) / (L[j + 1] - L[j]),
      p = P[j],
      q = P[(j + 1) % P.length];
    return [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
  });
};
/** The Fourier series of a closed line: a middle, and its circles, biggest first. Each circle: turns per lap, size, start angle. */
const series = pts => {
  const all = [];
  for (let k = -N / 4; k < N / 4; k++) {
    let re = 0,
      im = 0;
    pts.forEach(([x, y], n) => {
      const a = (-TAU * k * n) / N,
        c = Math.cos(a),
        s = Math.sin(a);
      re += x * c - y * s;
      im += x * s + y * c;
    });
    all.push({ k, r: Math.hypot(re, im) / N, a: Math.atan2(im, re) });
  }
  const mid = all.find(c => c.k === 0);
  return { mid: [mid.r * Math.cos(mid.a), mid.r * Math.sin(mid.a)], c: all.filter(c => c.k).sort((p, q) => q.r - p.r) };
};
const CATLINE = [
  [-62, -192, 1],
  [-79, -128],
  [-82, -92],
  [-68, -60],
  [-50, -42],
  [-62, 8],
  [-80, 76],
  [-86, 128],
  [-94, 164],
  [-72, 178],
  [0, 178],
  [76, 178],
  [128, 168],
  [166, 128],
  [170, 72],
  [142, 42],
  [118, 56],
  [134, 84],
  [130, 122],
  [92, 142, 1],
  [80, 76],
  [62, 8],
  [50, -42],
  [68, -60],
  [82, -92],
  [79, -128],
  [62, -192, 1],
  [30, -141],
  [0, -146],
  [-30, -141],
].map(p => [p[0] - 38, p[1] + 7, p[2]]);
const STAR = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5,
    r = i % 2 ? 44 : 100;
  return [Math.cos(a) * r, Math.sin(a) * r, 1];
});
const FISH = [
  [-112, 0],
  [-76, -42],
  [-18, -56],
  [36, -34],
  [66, -8],
  [112, -48, 1],
  [98, 0],
  [112, 50, 1],
  [66, 10],
  [36, 36],
  [-18, 56],
  [-76, 42],
];
const CAT = series(even(smooth(CATLINE))),
  F_STAR = series(
    even(
      STAR.flatMap((p, i) =>
        Array.from({ length: 24 }, (_, k) => {
          const q = STAR[(i + 1) % 10];
          return [lerp(p[0], q[0], k / 24), lerp(p[1], q[1], k / 24)];
        }),
      ),
    ),
  ),
  F_FISH = series(even(smooth(FISH)));

/** Where the pen is after s laps with n circles (n may stop part way through one). chain: every joint on the way. */
const chain = (S, n, s) => {
  let x = S.mid[0],
    y = S.mid[1];
  const J = [[x, y, 0]];
  for (let i = 0; i < Math.min(S.c.length, Math.ceil(n)); i++) {
    const c = S.c[i],
      g = clamp(n - i),
      a = c.a + TAU * c.k * s;
    x += Math.cos(a) * c.r * g;
    y += Math.sin(a) * c.r * g;
    J.push([x, y, c.r * g]);
  }
  return J;
};
const place =
  (at, z) =>
  ([x, y]) => [at[0] + x * z, at[1] + y * z];
/** The line the pen leaves between two moments. Made once for each, then kept. */
const KEEP = new Map(),
  lap = (S, n) => {
    const id = S === CAT ? 'c' : S === F_STAR ? 's' : 'f',
      key = id + n.toFixed(2);
    if (!KEEP.has(key)) {
      if (KEEP.size > 60) KEEP.clear();
      KEEP.set(
        key,
        Array.from({ length: 520 }, (_, i) => chain(S, n, i / 520).at(-1)),
      );
    }
    return KEEP.get(key);
  };
const trail = (S, n, s0, s1) => {
  const L = lap(S, n),
    P = [chain(S, n, s0).at(-1)];
  for (let i = Math.ceil(s0 * 520 + 0.01); i < s1 * 520; i++) P.push(L[((i % 520) + 520) % 520]);
  P.push(chain(S, n, s1).at(-1));
  return P;
};
const draw = (fx, P, z = 1, color = INK, w = 5) => fx.line(P, color, w * z);
const wheels = (fx, S, n, s, map, z, { ball = 11, light = false } = {}) => {
  const J = chain(S, n, s).map(q => [...map(q), q[2] * z]);
  for (let i = 1; i < J.length; i++) {
    const [x, y] = J[i - 1],
      r = J[i][2];
    if (r > 1.4)
      fx.pen(
        circle(x, y, r, r > 30 ? 40 : 18),
        i % 2 ? BLUE : '#2f7fc4',
        clamp(r / 22, 1.3, light ? 2.6 : 3.4),
        i,
        1,
        clamp(r / 60, 0.1, 0.7),
        true,
      );
  }
  for (let i = 1; i < J.length; i++)
    if (J[i][2] > 0.8)
      fx.line([J[i - 1], J[i]], INK, clamp(J[i][2] / 14, 1.6, 6)).line(
        [J[i - 1], J[i]],
        GOLD,
        clamp(J[i][2] / 24, 0.8, 3.2),
      );
  for (let i = 1; i < J.length; i++) if (J[i][2] > 12) fx.dot(J[i - 1][0], J[i - 1][1], 4, INK);
  const e = J.at(-1);
  fx.ball(e[0], e[1], ball, RED, 4);
};
/** The face, by hand. */
const face = (fx, map, z, a = 1) =>
  fx.fade(a, () => {
    const p = (x, y) => map([x - 38, y + 7]);
    for (const s of [-1, 1]) {
      const e = p(s * 32, -98);
      fx.dot(...e, 12 * z, '#b7d25a').pen(circle(...e, 12 * z, 16), INK, 2.6 * z, 3, 1, 0.3, true);
      fx.poly(
        circle(...e, 1, 14).map(q => [e[0] + (q[0] - e[0]) * 4 * z, e[1] + (q[1] - e[1]) * 9 * z]),
        INK,
      );
      for (const w of [-1, 0, 1]) fx.pen([p(s * 24, -74 + w * 3), p(s * 74, -76 + w * 11)], INK, 2 * z, 5 + w, 1, 0.5);
    }
    fx.poly(
      [p(-7, -80), p(7, -80), p(0, -72)],
      RED,
      `stroke="${INK}" stroke-width="${2 * z}" stroke-linejoin="round"`,
    ).pen([p(-14, -64), p(-6, -60), p(0, -71), p(6, -60), p(14, -64)], INK, 2.6 * z, 6, 1, 0.4);
    for (const x of [-12, 12]) fx.pen([p(x, 110), p(x, 176)], INK, 3 * z, 7, 1, 0.5);
  });
const ORANGE = '#f7a041',
  paint = (fx, P, a = 1) => fx.fade(a, () => fx.poly(P, ORANGE));

/** A box whose corners stay sharp under a pen. */
const box = (l, t, r, b) =>
  [
    [l, t],
    [r, t],
    [r, b],
    [l, b],
  ].flatMap((p, i, P) => {
    const q = P[(i + 1) % 4];
    return [0, 0.02, 0.25, 0.5, 0.75, 0.98].map(u => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)]);
  });
const AT = [270, 468],
  Z = 1.03,
  MAP = place(AT, Z);
/** First and last picture: the pen half way round. */
const hook = (fx, q) => {
  const s = 0.87 + q * 0.042;
  draw(fx, trail(CAT, 100, 0, s).map(MAP));
  wheels(fx, CAT, 100, s, MAP, Z);
};

export default {
  still: true,
  title: 'How can circles draw a cat?',
  source: 'https://see.stanford.edu/materials/lsoftaee261/book-fall-07.pdf',
  caption:
    "This cat is 100 spinning circles, stacked edge to edge. Nothing else moves the pen.\n\nEach circle turns at its own steady speed. The big slow ones set the rough shape, and the tiny fast ones sharpen the corners. Add up spinning circles like this and you have a Fourier series. Any closed line you can draw without lifting the pen gets as close as you like, if you add enough circles.\n\nThe circles are really worked out from 1,024 points on the cat's outline, then sorted by size. We drew the face and the color by hand. A JPEG photo uses flat waves instead of circles, but the trade is the same: squeeze hard and the fine, fast ones go first, so edges turn mushy.\n\nWhat should the circles draw next?\n\nSource: The Fourier Transform and its Applications, Brad Osgood, Stanford.",
  vars: {},
  beats: [
    { id: 'hook', say: 'How can circles draw a cat?', show: 'How can *circles*\ndraw a cat?', size: 54, hold: 0.3 },
    {
      id: 'one',
      say: 'Put a pen on one spinning circle, and you just get a circle.',
      show: 'One circle\ndraws *a circle*',
      hold: 0.3,
    },
    {
      id: 'two',
      say: 'But put a smaller one on its edge, and now you get an egg!',
      show: 'Two make\nan *egg*',
      hold: 0.8,
    },
    { id: 'ten', say: 'Ten circles make a lumpy ghost.', show: 'Ten make a\n*lumpy ghost*', hold: 0.8 },
    { id: 'all', say: 'Now use a hundred, and watch the pen go!', show: 'Now a\n*hundred*', hold: 4 },
    {
      id: 'why',
      say: 'The big slow circles make the body, and the tiny fast ones sharpen the ears.',
      show: 'Tiny ones make\nit *sharp*',
      hold: 0.6,
    },
    {
      id: 'name',
      say: "Any loop you draw splits into circles like this. That's a Fourier series.",
      name: ['Fourier series', 0.66],
      show: 'Any loop is\n*circles*',
      hold: 0.5,
    },
    {
      id: 'use',
      say: 'So when a squeezed photo turns mushy, you know why. The tiny ones went first!',
      show: 'Drop the tiny ones,\nget *mush*',
      hold: 0.5,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      count = (n, y = 698, how) => d.note(270, y, `${n} circle${n === 1 ? '' : 's'}`, 28, how);
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'one' || b.id === 'two') {
      const n = b.id === 'one' ? 1 : 1 + ease((T - 0.3) / 0.8),
        z = 1.1,
        map = place([275, 452], z),
        k = b.id === 'one' ? ease(T / 0.4) : 1,
        s = b.id === 'one' ? T * 0.3 : 3 * 0.3 + T * 0.32,
        from = b.id === 'one' ? 0 : Math.max(0, 1.1 * 0.32 + 0.9);
      fx.fade(1 - k, () => hook(fx, 2.7));
      fx.fade(k, () => {
        if (b.id === 'one' || T < 1.1) draw(fx, trail(CAT, 1, Math.max(0, s - 1), s).map(map));
        else draw(fx, trail(CAT, 2, Math.max(from, s - 1), s).map(map));
        wheels(fx, CAT, n, s, map, z, { ball: 13 });
      });
      if (k > 0.9) count(b.id === 'one' ? 1 : 2);
    }
    if (b.id === 'ten') {
      const n = 10,
        s = T * 0.5;
      paint(fx, trail(CAT, n, 0, 1).map(MAP), ease((s - 1) / 0.15));
      draw(fx, trail(CAT, n, Math.max(0, s - 1), s).map(MAP));
      wheels(fx, CAT, n, s, MAP, Z);
      count(10);
    }
    if (b.id === 'all') {
      const st = 0.4,
        go = clamp((T - st) / (b.len - st - 1.5)),
        s = go < 1 ? go : 1,
        done = T - (b.len - 1.5);
      if (done > 0) paint(fx, trail(CAT, 100, 0, 1).map(MAP), ease(done / 0.3));
      draw(fx, trail(CAT, 100, 0, Math.max(0.002, s)).map(MAP));
      if (done < 0.3) fx.fade(1 - clamp(done / 0.3), () => wheels(fx, CAT, 100, s, MAP, Z));
      if (done > 0.3) face(fx, MAP, Z, clamp((done - 0.3) / 0.2));
      count(100, 698, done > 0 ? '*' : undefined);
    }
    if (b.id === 'why') {
      const h = b.len * 0.5,
        g = ease((T - h + 0.3) / 0.7),
        n = T < h ? lerp(1, 6, ease((T - 0.2) / (h - 0.7))) : 6 + 94 * clamp((T - h - 0.2) / (b.len - h - 1)) ** 2,
        z = lerp(Z, 1.9, g),
        map = place([lerp(270, 270 + 38 * 1.9, g), lerp(456, 468 + 116 * 1.9, g)], z),
        P = trail(CAT, n, 0, 1).map(map),
        clip = box(32, 256, 508, 672);
      fx.inside(clip, () => {
        fx.line(trail(CAT, 250, 0, 1).map(map), '#b9b2a5', 2.4);
        paint(fx, P);
        draw(fx, P);
        const k = 0.15 * T,
          J = chain(CAT, n, k);
        wheels(fx, CAT, n, T < h ? k : 0.965 + 0.05 * Math.sin(T * 1.2), map, z, { light: true });
      });
      fx.fade(g, () => fx.pen(clip, INK, 3.4, 4, 1, 0.5, true));
      count(Math.round(n));
    }
    if (b.id === 'name') {
      const s = clamp(T / (b.len * 0.55));
      for (const [S, x, y, z, c, k] of [
        [F_STAR, 270, 398, 1.02, GOLD, 0],
        [F_FISH, 270, 590, 1.0, BLUE, 0.08],
      ]) {
        const map = place([x, y + 6], z),
          q = clamp((T - 0.2 - k) / (b.len * 0.62));
        if (q >= 1) paint2(fx, trail(S, 60, 0, 1).map(map), c);
        draw(fx, trail(S, 60, 0, Math.max(0.002, q)).map(map));
        if (q < 1) wheels(fx, S, 60, q, map, z, { ball: 9 });
      }
    }
    if (b.id === 'use') {
      const k = ease(T / 0.4),
        n = lerp(100, 12, ease((T - 0.8) / (b.len - 2))),
        z = 0.82,
        map = place([270, 456], z),
        F = box(66, 256, 474, 656),
        P = trail(CAT, n, 0, 1).map(map);
      fx.fade(k, () => {
        fx.poly(F, '#d9ecf7');
        fx.inside(F, () => {
          fx.poly(
            [
              [60, 588],
              [480, 588],
              [480, 660],
              [60, 660],
            ],
            '#9fce8c',
          ).line(
            [
              [60, 588],
              [480, 588],
            ],
            INK,
            2.6,
          );
          paint(fx, P);
          draw(fx, P);
        });
        face(fx, map, z, clamp((n - 12) / 40));
        fx.pen(F, INK, 13, 2, 1, 0.5, true).pen(F, CREAM, 7, 2, 1, 0.5, true);
      });
      d.note(270, 698, `${Math.round(n)} circles kept`, 28, n < 13 ? '*' : undefined);
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(1 - k, () => {
        const map = place([270, 456], 0.82),
          P = trail(CAT, 12, 0, 1).map(map);
        paint(fx, P);
        draw(fx, P);
      });
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
const paint2 = (fx, P, c) => fx.poly(P, c);
if (process.argv.includes('--facts')) {
  console.log(
    CAT.c
      .slice(0, 12)
      .map(c => `${c.k}:${c.r.toFixed(1)}`)
      .join(' '),
  );
  const real = even(smooth(CATLINE));
  for (const n of [2, 6, 10, 30, 100]) {
    let m = 0,
      a = 0;
    real.forEach((p, i) => {
      const q = chain(CAT, n, i / N).at(-1),
        e = Math.hypot(p[0] - q[0], p[1] - q[1]);
      m = Math.max(m, e);
      a += e / N;
    });
    console.log(n, 'circles: off by', a.toFixed(2), 'on average,', m.toFixed(1), 'at worst, cat 370 tall');
  }
}
