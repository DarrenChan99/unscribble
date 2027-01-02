// A real diffusion model, only a tiny one. We draw 300 cats in code, each a list of dots, and fit the simplest thing that can describe them all: their average, and the ways they differ (a Gaussian).
// For that fit, the best possible guess of "what is under this noise?" has an exact formula, so nothing here is faked or hand-moved: every cat comes out of random numbers, by the same step-by-step clean-up a real image model does.
// It mixes what it saw, so it makes cats that are in none of the 300. --facts prints how far each new cat is from its nearest drawing.
import { CREAM, INK, circle, clamp, ease, lerp, mix, noise, pop } from '../../engine/fx.mjs';
import { measure } from '../../engine/kit.mjs';
const TAU = Math.PI * 2,
  R = Math.PI / 180,
  RED = '#e8503f',
  BLUE = '#2f86d6',
  COATS = ['#8d9db8', '#f3e3c3', '#f79a2e'],
  UNIT = 74; // 74 units on the page is 1 in the model
const dice = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const bell = r => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(TAU * r());

// ---- the drawings. Every cat has the same strokes with the same number of dots, but its own ears, cheeks, belly, tail, eyes, whiskers and color
const PARTS = {};
let count = 0;
const cat = (r, first = false) => {
  const P = [],
    q = (a, b) => lerp(a, b, r()),
    put = (name, pts) => {
      if (first) PARTS[name] = [P.length, P.length + pts.length];
      P.push(...pts);
    };
  const rx = q(66, 92),
    ry = q(56, 74),
    hy = -88,
    eh = q(34, 86),
    lean = q(-9, 15),
    wide = q(62, 112),
    low = 178,
    neck = q(38, 52),
    len = q(60, 178),
    curl = q(-0.2, 1.5),
    eye = q(9, 18),
    whisk = q(26, 62),
    big = q(0.8, 1.35),
    on = (a, k = 1) => [Math.cos(a * R) * rx * k, hy + Math.sin(a * R) * ry * k];
  const seg = (a, b, n) =>
    Array.from({ length: n }, (_, i) => [lerp(a[0], b[0], (i + 0.5) / n), lerp(a[1], b[1], (i + 0.5) / n)]);
  put(
    'body',
    Array.from({ length: 30 }, (_, i) => {
      const u = i / 29,
        side = u < 0.4 ? -1 : u > 0.6 ? 1 : 0,
        v = side < 0 ? u / 0.4 : side > 0 ? (1 - u) / 0.4 : 1;
      if (!side) return [lerp(-wide * 0.86, wide * 0.86, (u - 0.4) / 0.2), low];
      const y = lerp(hy + ry * 0.7, low - 6, v),
        k = Math.sin(Math.PI * 0.5 * Math.min(1, v * 1.25)) ** 1.3;
      return [side * (lerp(neck, wide, k) - (v > 0.9 ? wide * 0.1 * (v - 0.9) * 10 : 0)), y];
    }),
  );
  const tip = a => {
      const m = on(a),
        o = a < 270 ? -1 : 1;
      return [m[0] + o * lean, m[1] - eh];
    },
    HEAD = [];
  for (let i = 0; i <= 18; i++) HEAD.push(on(lerp(-26, 206, i / 18)));
  HEAD.push(...seg(on(206), tip(222), 5), tip(222), ...seg(tip(222), on(248), 5));
  for (let i = 0; i < 4; i++) HEAD.push(on(lerp(250, 290, i / 3)));
  HEAD.push(...seg(on(292), tip(318), 5), tip(318), ...seg(tip(318), on(334), 5));
  put('head', HEAD);
  let x = wide * 0.8,
    y = low - 16,
    a = 12;
  const T = [];
  for (let i = 0; i < 15; i++) {
    T.push([x, y]);
    a -= 11 + curl * 9 * (i > 5 ? 1 : 0.35);
    x += (Math.cos(a * R) * len) / 11;
    y += (Math.sin(a * R) * len) / 11;
  }
  put('tail', T);
  for (const s of [-1, 1])
    put(
      s < 0 ? 'eyeL' : 'eyeR',
      Array.from({ length: 12 }, (_, i) => [
        s * rx * 0.43 + Math.cos((i / 12) * TAU) * eye,
        hy - 4 + Math.sin((i / 12) * TAU) * eye * big,
      ]),
    );
  put('nose', [
    [-7, hy + 18],
    [7, hy + 18],
    [0, hy + 26],
  ]);
  for (const s of [-1, 1])
    put(s < 0 ? 'mouthL' : 'mouthR', [
      [0, hy + 26],
      [s * 4, hy + 34],
      [s * 12, hy + 36],
      [s * 18, hy + 31],
    ]);
  for (const s of [-1, 1])
    for (const k of [0, 1, 2])
      put(
        `w${s}${k}`,
        [0, 0.5, 1].map(u => [s * (rx * 0.55 + u * whisk), hy + 20 + (k - 1) * (7 + 9 * u)]),
      );
  for (const s of [-1, 1])
    put(
      s < 0 ? 'legL' : 'legR',
      Array.from({ length: 6 }, (_, i) => [s * lerp(16, 10, i / 5), lerp(70, low, i / 5)]),
    );
  for (const k of [-1, 0, 1])
    put(
      'm' + k,
      [0, 0.5, 1].map(u => [k * 13, hy - ry * lerp(0.92, 0.56, u) + Math.abs(k) * 3]),
    );
  for (const s of [-1, 1])
    for (const k of [0, 1])
      put(
        `b${s}${k}`,
        [0, 0.5, 1].map(u => [s * (wide * 0.93 - u * wide * 0.3), 96 + k * 32 - u * 5]),
      );
  if (first) count = P.length;
  const c = r();
  return Object.assign([...P.flatMap(p => p.map(v => v / UNIT)), ...[0, 0, 0].map(() => (c - 0.5) * 1.6)], { eh, len });
};
const seedling = dice(20),
  CATS = Array.from({ length: 300 }, (_, i) => cat(seedling, i === 0)),
  D = CATS[0].length,
  EAR = PARTS.head[0] + 24; // the tip of an ear: the dot to follow
/** The average of these drawings, and the directions they vary in with how much (principal components, by power iteration). */
const fit = (X, K = 14) => {
  const mean = Array.from({ length: D }, (_, j) => X.reduce((s, x) => s + x[j], 0) / X.length),
    Z = X.map(x => Float64Array.from(mean, (m, j) => x[j] - m)),
    ways = [],
    r = dice(5);
  for (let k = 0; k < K; k++) {
    let v = Float64Array.from({ length: D }, () => bell(r)),
      l = 0;
    for (let n = 0; n < 40; n++) {
      const w = new Float64Array(D);
      for (const z of Z) {
        let s = 0;
        for (let j = 0; j < D; j++) s += z[j] * v[j];
        for (let j = 0; j < D; j++) w[j] += s * z[j];
      }
      l = Math.hypot(...w);
      v = w.map(q => q / l);
    }
    ways.push({ v, l: l / X.length });
    for (const z of Z) {
      let s = 0;
      for (let j = 0; j < D; j++) s += z[j] * v[j];
      for (let j = 0; j < D; j++) z[j] -= s * v[j];
    }
  }
  return { mean, ways };
};
const ALL = fit(CATS);
/** The best guess at the clean drawing under x, when the noise has size s. Exact, for this fit. */
const guess = (F, x, s) => {
  const out = Float64Array.from(F.mean);
  for (const { v, l } of F.ways) {
    let c = 0;
    for (let j = 0; j < D; j++) c += (x[j] - F.mean[j]) * v[j];
    c *= l / (l + s * s);
    for (let j = 0; j < D; j++) out[j] += c * v[j];
  }
  return out;
};
const STEPS = 50,
  MOST = 30,
  LEAST = 0.004,
  NOISE = Array.from({ length: STEPS + 1 }, (_, i) =>
    i === STEPS ? 0 : (MOST ** 0.25 + (i / (STEPS - 1)) * (LEAST ** 0.25 - MOST ** 0.25)) ** 4,
  );
export const mess = seed => {
  const r = dice(seed);
  return Float64Array.from({ length: D }, () => bell(r));
};
/** Clean up this mess in 50 steps. Keeps every step: what it was, and what the model guessed was under it. */
export const clean = (seed, F = ALL) => {
  let x = mess(seed).map(v => v * MOST);
  const steps = [];
  for (let i = 0; i < STEPS; i++) {
    const s = NOISE[i],
      g = guess(F, x, s);
    steps.push({ x, g, s });
    x = x.map((v, j) => g[j] + ((v - g[j]) * NOISE[i + 1]) / s);
  }
  steps.push({ x, g: x, s: 0 });
  return steps;
};
const shrink = s => 1 / Math.sqrt(1 + s * s); // drawn the way these models store it: picture and noise trade places, so the mess always fits the page
/** The dots at step k (which may lie between two), and how much noise is in them. */
const at = (S, k) => {
  k = clamp(k, 0, STEPS);
  const i = Math.min(STEPS - 1, Math.floor(k)),
    u = k - i,
    a = S[i],
    b = S[i + 1],
    ka = shrink(a.s),
    kb = shrink(b.s);
  return { x: a.x.map((v, j) => lerp(v * ka, b.x[j] * kb, u)), g: a.g, s: lerp(a.s, b.s, u) };
};

// ---- drawing one. C: middle and size on the page
const STROKES = () => Object.entries(PARTS),
  SHUT = n => n === 'head' || n.startsWith('eye') || n === 'nose',
  HERO = [270, 474, 1];
/** x: a list of dots, tidy or not. ink, paint: how much of the pen and the color is there. thread: a faint pencil line from dot to dot. life: seconds, for a tail that sways and eyes that blink. */
const show = (fx, x, [cx, cy, k], { ink = 1, paint = 1, dots = 0, thread = 0, life = null, red = 1, big = 1 } = {}) => {
  const P = Array.from({ length: count }, (_, i) => [x[i * 2] * UNIT, x[i * 2 + 1] * UNIT]),
    part = n => P.slice(...PARTS[n]),
    page = Q => Q.map(p => [cx + p[0] * k, cy + p[1] * k]),
    W = Math.max(0.55, k);
  if (life !== null) {
    const [a, b] = PARTS.tail;
    for (let i = a; i < b; i++) {
      const u = (i - a) / (b - a);
      P[i][0] += 13 * u * u * Math.sin(life * 2.4);
      P[i][1] += 5 * u * u * Math.cos(life * 2.4);
    }
    const shut = clamp(1 - Math.abs(((((life + 1.1) % 2.6) + 2.6) % 2.6) - 1.9) * 9);
    for (const n of ['eyeL', 'eyeR']) {
      const [c, e] = PARTS[n],
        m = P.slice(c, e).reduce((s, p) => s + p[1], 0) / 12;
      for (let i = c; i < e; i++) P[i][1] = lerp(P[i][1], m, shut * 0.9);
    }
  }
  const hue = clamp((x[D - 1] + x[D - 2] + x[D - 3]) / 3 / 1.6 + 0.5) * 2,
    color = hue < 1 ? mix(COATS[0], COATS[1], hue) : mix(COATS[1], COATS[2], hue - 1),
    tail = page(part('tail')),
    dark = mix(color, INK, 0.45);
  if (thread > 0.02)
    for (const [n] of STROKES())
      fx.line(page(SHUT(n) ? [...part(n), part(n)[0]] : part(n)), '#8b8579', 1.3 * W, thread);
  const both = (a, w) =>
    fx.fade(a, () => {
      if (w) {
        fx.line(tail, INK, 27 * k + 5 * W).line(tail, color, 27 * k);
        const B = page(part('body'));
        fx.poly(B, color);
        fx.line(page(part('body')), INK, 3.2 * W);
        const H = page(part('head'));
        fx.poly(H, color);
        const h = part('head'),
          ear = (a, t, b) => {
            const m = [(h[a][0] + h[b][0]) / 2, (h[a][1] + h[b][1]) / 2];
            return page(
              [[h[a][0], h[a][1]], h[t], [h[b][0], h[b][1]]].map(p => [
                lerp(p[0], lerp(m[0], h[t][0], 0.3), 0.42),
                lerp(p[1], lerp(m[1], h[t][1], 0.3), 0.42),
              ]),
            );
          };
        for (const E of [ear(19, 24, 29), ear(35, 39, 44)]) fx.poly(E, '#f7b9ae');
        const no = part('nose')[2],
          M = page(circle(no[0], no[1] + 4, 25).map(p => [p[0], no[1] + 4 + (p[1] - no[1] - 4) * 0.72]));
        fx.poly(M, CREAM);
        for (const n of ['eyeL', 'eyeR']) {
          const E = part(n),
            ys = E.map(p => p[1]),
            tall = Math.max(...ys) - Math.min(...ys),
            m = E.reduce((s, p) => [s[0] + p[0] / 12, s[1] + p[1] / 12], [0, 0]);
          fx.poly(page(E), '#d8f0a0');
          if (tall > 8)
            fx.poly(
              page(
                circle(m[0], m[1], 1, 12).map(p => [
                  m[0] + (p[0] - m[0]) * tall * 0.24,
                  m[1] + (p[1] - m[1]) * tall * 0.38,
                ]),
              ),
              INK,
            ).dot(...page([[m[0] - tall * 0.1, m[1] - tall * 0.16]])[0], tall * 0.09 * k, '#ffffff');
        }
        fx.poly(page(part('nose')), '#e8705f');
      }
    });
  both(paint, true);
  if (ink > 0.02)
    fx.fade(ink, () =>
      STROKES().forEach(([n], i) => {
        if (n === 'tail' && paint > 0.5) return;
        const Q = page(part(n)),
          thin = /^(w|m|b|leg|nose|eye)/.test(n);
        if (/^[mb]-?\d/.test(n)) fx.line(Q, dark, 5 * W);
        else if (thin) fx.line(SHUT(n) ? [...Q, Q[0]] : Q, INK, 2.3 * W);
        else if (n !== 'body' || paint < 0.5) fx.pen(Q, INK, 3.4 * W, i + 2, 1, 0.35 * k, SHUT(n));
      }),
    );
  if (dots > 0.02)
    for (let i = 0; i < count; i++)
      if (i !== EAR) {
        const p = page([P[i]])[0];
        fx.dot(p[0], p[1], 3.5 * W * big * Math.min(1, dots * 1.2), INK, dots);
      }
  if (red) fx.ball(...page([P[EAR]])[0], 9 * Math.max(0.6, k) * red, RED, 7);
};
/** Small arrows from each dot toward where the model thinks it belongs. */
const arrows = (fx, x, to, [cx, cy, k], a, { most = 34, color = BLUE } = {}) => {
  if (a < 0.03) return;
  for (let i = 0; i < count; i++) {
    const p = [cx + x[i * 2] * UNIT * k, cy + x[i * 2 + 1] * UNIT * k],
      q = [cx + to[i * 2] * UNIT * k, cy + to[i * 2 + 1] * UNIT * k],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.min(l, most) * a;
    if (n < 6) continue;
    const d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      e = [p[0] + d[0] * n, p[1] + d[1] * n],
      h = Math.min(7, n * 0.4);
    fx.line([p, e], color, 2.2).line(
      [
        [e[0] - d[0] * h - d[1] * h * 0.7, e[1] - d[1] * h + d[0] * h * 0.7],
        e,
        [e[0] - d[0] * h + d[1] * h * 0.7, e[1] - d[1] * h - d[0] * h * 0.7],
      ],
      color,
      2.2,
    );
  }
};
/** A cat on its way out of the noise: dots, then pencil, then pen, then color, all set by how much noise is left. */
const growing = (fx, S, k, C, o = {}) => {
  const n = at(S, k),
    s = n.s;
  show(fx, n.x, C, {
    dots: 1 - ease((0.09 - s) / 0.07),
    thread: 0.75 * ease((1.6 - s) / 1.2) * (1 - ease((0.08 - s) / 0.06)),
    ink: ease((0.12 - s) / 0.1),
    paint: ease((0.05 - s) / 0.045),
    ...o,
  });
  return n;
};

const FIRST = clean(104),
  MODEL = CATS[7],
  RUIN = mess(533),
  WORDS = 'draw me a cat',
  MORE = [104, 116, 94, 468].map(s => clean(s)); // the first starts from the very same mess as the big one, so it is the very same cat
// What goes wrong: the same 300 cats, but every second one has its tail on the left. The fit blends the two sides, so some new cats get a tail in between, folded away behind the body. Real image models do this too, and it is one way fingers go missing: https://arxiv.org/abs/2406.09358
const flip = c => {
    const o = Object.assign([...c], { eh: c.eh, len: c.len });
    for (let i = PARTS.tail[0]; i < PARTS.tail[1]; i++) o[i * 2] *= -1;
    return o;
  },
  SIDES = fit(CATS.map((c, i) => (i % 2 ? flip(c) : c))),
  LEFT = flip(CATS[11]),
  RIGHT = CATS[4];
/** How far the tail sticks out: about 1 is a whole tail on the right, -1 on the left, 0 is none. */
export const tail = x => {
  let s = 0,
    m = 0;
  for (let i = PARTS.tail[0]; i < PARTS.tail[1]; i++) {
    s += x[i * 2];
    m += Math.abs(ALL.mean[i * 2]);
  }
  return s / m;
};
const NONE = clean(70, SIDES),
  FIXED = clean(105, SIDES);
const ruined = s => Float64Array.from(MODEL, (v, j) => (v + RUIN[j] * s) * shrink(s));
const HERE = [
  [152, 366, 0.5],
  [378, 366, 0.5],
  [152, 598, 0.5],
  [378, 598, 0.5],
];
export default {
  still: true,
  title: 'Why does AI never draw the same cat twice?',
  source: 'https://arxiv.org/abs/2006.11239', // the exact best guess for a simple fit, and how close real models are to it: https://arxiv.org/abs/2412.09726. The seed sets the starting noise: https://arxiv.org/abs/2405.14828. Blending that loses fingers: https://arxiv.org/abs/2406.09358
  caption:
    'Same words, new cat, every time. The secret is the mess it starts from.\n\nAn image AI starts from random noise and cleans it up step by step. That is called diffusion. Give it the same mess and it makes the same cat. Give it a new mess (a new "seed") and you get a new one. It also blends what it has seen, and sometimes lands in between, which is one way fingers go missing. Ours really works, but it is tiny: it studied 300 cats we drew in code and moves about 170 dots in 50 steps, with an exact formula instead of a neural network. For the missing tail, half of its cats had the tail on the left. Newer image makers slip up less, but trying again is still the cheapest fix.\n\nWhat is the strangest thing an AI ever drew for you?',
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'Why does AI never draw the same cat twice?',
      show: 'Why never the\n*same cat* twice?',
      size: 54,
      hold: 0.2,
    },
    {
      id: 'mess',
      say: "It doesn't start with a cat. It starts with a mess!",
      show: 'It starts\nas a *mess*',
      hold: 0.5,
    },
    {
      id: 'ruin',
      say: "It's seen real drawings get wrecked, and practiced undoing it.",
      show: 'Practice:\n*undo* the damage',
      hold: 0.7,
    },
    { id: 'back', say: 'So it cleans up, a tiny bit at a time.', show: 'Clean up,\n*bit by bit*', hold: 0.5 },
    {
      id: 'cat',
      say: "And out comes a cat! That's called diffusion.",
      name: ['diffusion', 0.62],
      show: 'And out comes\na *cat*',
      hold: 1.2,
    },
    {
      id: 'more',
      say: 'The same mess makes the same cat, and a new mess makes a new cat!',
      show: 'New mess,\n*new* cat',
      hold: 1.9,
    },
    {
      id: 'blend',
      say: 'But sometimes it blends too much. Left tails plus right tails makes no tail!',
      show: 'Left + right =\n*no tail*',
      hold: 1,
    },
    {
      id: 'again',
      say: 'So when a picture comes out wrong, keep your words, and try again. A new mess means new luck!',
      show: 'Keep the words.\n*Try again*',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.3 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      left = b.len - T,
      label = (k, y = 700) => d.note(270, y, `step ${Math.round(k)} of ${STEPS}`, 27, k >= STEPS ? '*' : undefined),
      end = FIRST[STEPS].x,
      C = [270, 502, 0.86],
      z = 30,
      w = measure(WORDS, z) / 2 + 18;
    const slip = () => {
        fx.poly(
          [
            [270 - w, 246],
            [270 + w, 244],
            [270 + w + 2, 290],
            [270 - w - 2, 291],
          ],
          '#fffdf6',
          `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`,
        );
        d.note(270, 277, WORDS, z);
      },
      to = k => HERO.map((h, i) => lerp(C[i], h, ease(k)));
    if (b.id === 'hook') {
      const at = T / 0.52,
        i = Math.floor(at),
        S = [FIRST, MORE[1], MORE[2], MORE[3]][i % 4],
        g = i ? pop((at - i) / 0.45) : 1;
      slip();
      show(fx, S[STEPS].x, [C[0], C[1], C[2] * lerp(0.82, 1, g)], { life: T });
    } // the words stay, the cat keeps changing
    if (b.id === 'mess') {
      const i = 3,
        S = MORE[i],
        u = ease((T - 0.5) / 1.5),
        k = STEPS * (1 - u),
        P = to((T - 0.1) / 0.5);
      fx.fade(1 - ease(T / 0.3), slip);
      if (T < 0.5) {
        const q = ease(T / 0.4);
        show(fx, q < 0.5 ? S[STEPS].x : end, P, { life: 0 });
      } else growing(fx, FIRST, k, P);
      fx.burst(270, 474, (T - 0.5) / 0.6, 190);
      if (T > 2.1) {
        const n = at(FIRST, 0).x;
        fx.shine(270 + n[EAR * 2] * UNIT, 474 + n[EAR * 2 + 1] * UNIT, 17, RED, T, { n: 10, long: 0.7, width: 3 });
      }
    }
    if (b.id === 'ruin') {
      const g = ease(T / 0.45),
        turn = b.len * 0.52,
        f =
          T < turn
            ? 3 * ease((T - 0.9) / (turn - 1.1)) ** 2
            : 3 * (1 - ease((T - turn - 0.5) / (b.len - turn - 1.2))) ** 2;
      fx.fade(1 - g, () => growing(fx, FIRST, 0, HERO));
      fx.fade(g, () =>
        show(fx, ruined(f), HERO, {
          dots: ease(f / 0.05),
          thread: 0.75 * ease(f / 0.06) * (1 - ease((f - 0.5) / 1.2)),
          ink: 1 - ease(f / 0.1),
          paint: 1 - ease(f / 0.07),
        }),
      );
      arrows(
        fx,
        ruined(3),
        guess(
          ALL,
          ruined(3).map(q => q / shrink(3)),
          3,
        ),
        HERO,
        pop((T - turn) / 0.4) * (1 - ease((T - turn - 0.5) / 0.5)),
        { most: 46 },
      );
    }
    if (b.id === 'back') {
      const g = ease(T / 0.4),
        k = clamp((T - 0.8) / (b.len - 0.8)) * 37;
      fx.fade(1 - g, () => show(fx, MODEL, HERO, {}));
      fx.fade(g, () => {
        const n = growing(fx, FIRST, k, HERO);
        arrows(fx, n.x, n.g, HERO, pop((T - 0.5) / 0.5) * (1 - 0.35 * ((k % 4) / 4)), { most: 38 });
      });
      label(k);
    }
    if (b.id === 'cat') {
      const k = 37 + 13 * clamp(T / 1.5) ** 1.15,
        done = T > 1.5,
        n = at(FIRST, k),
        P = [270, lerp(474, 490, ease((T - 1.6) / 0.4)), lerp(1, 0.92, ease((T - 1.6) / 0.4))];
      if (done) {
        fx.shine(270, 490, 204, '#ffc933', T, { n: 34, long: 0.1, width: 3.4 });
        show(fx, end, P, { life: T - 1.5 });
      } else {
        growing(fx, FIRST, k, HERO);
        arrows(fx, n.x, n.g, HERO, 0.65 * (1 - ease(T / 0.8)), { most: 38 });
      }
      label(k);
      fx.burst(270, 474, (T - 1.5) / 0.6, 170);
    }
    if (b.id === 'more') {
      const g = ease(T / 0.4);
      if (g < 1) fx.fade(1 - g, () => show(fx, end, [270, 490, 0.92], { life: 1.3 }));
      fx.fade(g, () =>
        MORE.forEach((S, i) => {
          const k = STEPS * ease((T - (i ? 2.1 + i * 0.2 : 0.3)) / 1.5) ** 0.8;
          if (k >= STEPS) show(fx, S[STEPS].x, HERE[i], { life: T + i * 0.7 });
          else growing(fx, S, k, HERE[i], { big: 0.8 });
        }),
      );
      if (T > 1.7) d.note(HERE[0][0], 474, 'same mess', 24, '*');
      if (T > 3.6) for (const i of [1, 2, 3]) d.note(HERE[i][0], HERE[i][1] + 108, 'new mess', 24);
    }
    if (b.id === 'blend') {
      const g = ease(T / 0.4),
        A = [146, 372, 0.4],
        B = [394, 372, 0.4],
        M = [270, 594, 0.46],
        k = STEPS * ease((T - b.len * 0.5) / 1.8) ** 0.8,
        a = pop((T - b.len * 0.3) / 0.3),
        c = pop((T - b.len * 0.3 - 0.6) / 0.3);
      if (g < 1) fx.fade(1 - g, () => MORE.forEach((S, i) => show(fx, S[STEPS].x, HERE[i], { life: T + i * 0.7 }))); // two it studied on top, what it makes of them below
      if (a > 0) show(fx, LEFT, [A[0], A[1], A[2] * a], { life: T, red: 0 });
      if (c > 0) {
        show(fx, RIGHT, [B[0], B[1], B[2] * c], { life: T + 1, red: 0 });
        d.note(270, 392, '+', 54 * c);
      }
      if (T > b.len * 0.5) {
        if (k >= STEPS) {
          show(fx, NONE[STEPS].x, M, { life: T, red: 0 });
          const q = pop((T - b.len * 0.5 - 1.8) / 0.3);
          d.note(420, 616, 'no tail!', 32 * q, '*');
          fx.pen(
            [
              [384, 640],
              [358, 660],
              [332, 662],
            ],
            INK,
            3,
            3,
          ).pen(
            [
              [343, 651],
              [331, 662],
              [344, 672],
            ],
            INK,
            3,
            4,
          );
        } else growing(fx, NONE, k, M, { big: 0.8, red: 0 });
      }
    }
    if (b.id === 'again') {
      const g = ease(T / 0.5),
        mess = 1.6,
        k1 = STEPS * (1 - ease((T - mess) / 0.9)),
        k2 = STEPS * ease((T - mess - 1.1) / 1.9) ** 0.8;
      if (g < 1)
        fx.fade(1 - g, () => {
          show(fx, LEFT, [146, 372, 0.4], { red: 0 });
          show(fx, RIGHT, [394, 372, 0.4], { red: 0 });
        });
      fx.fade(g, slip);
      const P = [270, lerp(594, C[1], g), lerp(0.46, C[2], g)];
      if (T < mess) show(fx, NONE[STEPS].x, P, { life: T, red: 0 });
      else if (T < mess + 0.95) growing(fx, NONE, k1, P, { red: 0 });
      else if (T < mess + 1.1) growing(fx, FIXED, 0, P, { red: 0 });
      else if (k2 < STEPS) growing(fx, FIXED, k2, P, { red: 0 });
      else show(fx, FIXED[STEPS].x, P, { life: T, red: 0 });
      fx.burst(270, 500, (T - mess - 3) / 0.6, 170);
    }
    if (b.id === 'loop') {
      const g = ease(T / 0.35),
        k = STEPS * ease((T - 0.1) / (b.len - 0.35));
      slip();
      if (g < 1) fx.fade(1 - g, () => show(fx, FIXED[STEPS].x, C, { red: 0 }));
      fx.fade(g, () => {
        if (k >= STEPS) show(fx, end, C, { life: -left });
        else growing(fx, FIRST, k, C);
      });
    }
  },
};
if (process.argv.includes('--facts')) {
  const away = x =>
    Math.min(
      ...CATS.map(
        c =>
          Math.sqrt(
            Array.from(
              { length: count },
              (_, i) => (c[i * 2] - x[i * 2]) ** 2 + (c[i * 2 + 1] - x[i * 2 + 1]) ** 2,
            ).reduce((a, q) => a + q) / count,
          ) * UNIT,
      ),
    );
  const near = CATS.slice(0, 60)
    .map(c => {
      const o = CATS.filter(e => e !== c);
      return Math.min(
        ...o.map(
          e =>
            Math.sqrt(Array.from({ length: count * 2 }, (_, i) => (c[i] - e[i]) ** 2).reduce((a, q) => a + q) / count) *
            UNIT,
        ),
      );
    })
    .sort((a, q) => a - q);
  console.log(
    'tails:',
    tail(NONE[STEPS].x).toFixed(2),
    tail(FIXED[STEPS].x).toFixed(2),
    '| tailless out of 200:',
    Array.from({ length: 200 }, (_, i) => clean(i, SIDES)[STEPS].x).filter(x => Math.abs(tail(x)) < 0.3).length,
  );
  console.log(
    'dots',
    count,
    '| share of the variety kept',
    (
      ALL.ways.reduce((a, w) => a + w.l, 0) /
      (CATS.reduce((a, c) => a + c.reduce((q, z, j) => q + (z - ALL.mean[j]) ** 2, 0), 0) / 300)
    ).toFixed(4),
    '| page units to the nearest drawing:',
    [FIRST, NONE, FIXED, ...MORE].map(S => away(S[STEPS].x).toFixed(1)).join(' '),
    '| between two drawings, median',
    near[30].toFixed(1),
  );
}
