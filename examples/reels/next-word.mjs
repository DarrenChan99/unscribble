// A real language model, only a tiny one: it counts which word follows which in one nursery rhyme, "The House That Jack Built" (public domain; Randolph Caldecott's picture book is from 1878, and we say rooster).
// Every slice, bar and branch is a real count. The picks come from a real random number generator with a fixed seed, and the knob is the real temperature formula.
import { CREAM, INK, circle, clamp, ease, lerp, mix, noise, pop, rnd } from '../../engine/fx.mjs';
import { measure } from '../../engine/kit.mjs';
const PARTS = [
  'house that Jack built',
  'malt that lay in',
  'rat that ate',
  'cat that killed',
  'dog that worried',
  'cow with the crumpled horn that tossed',
  'maiden all forlorn that milked',
  'man all tattered and torn that kissed',
  'priest all shaven and shorn that married',
  'rooster that crowed in the morn that waked',
  'farmer sowing his corn that kept',
];
const VERSES = PARTS.map((_, n) =>
  `This is ${PARTS.slice(0, n + 1)
    .reverse()
    .map(p => 'the ' + p)
    .join(' ')} .`.split(' '),
);
const NEXT = {};
for (const v of VERSES)
  v.forEach((w, i) => {
    const x = v[i + 1];
    if (x) (NEXT[w] ??= {})[x] = (NEXT[w][x] || 0) + 1;
  });
/** The words that ever followed w, and the chance of each. heat is the temperature: softmax(log(count) / heat), which is count^(1/heat) made to add up to 1. */
export const odds = (w, heat = 1) => {
  const e = Object.entries(NEXT[w]).sort((a, b) => b[1] - a[1]),
    s = e.map(x => x[1] ** (1 / heat)),
    sum = s.reduce((a, b) => a + b);
  let c = 0;
  return e.map(([t, n], i) => {
    const p = s[i] / sum,
      from = c;
    c += p;
    return { t, n, p, from };
  });
};
const dice = s => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const roll = dice(1391),
  PATH = [];
for (let w = 'the'; w !== '.';) {
  const f = roll(),
    got = odds(w).find(o => f < o.from + o.p);
  PATH.push({ after: w, f, t: got.t });
  w = got.t;
}
export const SENTENCE =
  'This is the ' +
  PATH.slice(0, -1)
    .map(p => p.t)
    .join(' '); // This is the rat that kissed the house that Jack built
const HOT = 3;
const ODD = (() => {
  const r = dice(2178);
  for (;;) {
    const f = r(),
      o = odds('the', HOT).find(o => f < o.from + o.p);
    return { f, t: o.t };
  }
})();
/** How many different next stretches of this many words the rhyme's counts allow. */
export const ways = (w, n) => (n === 0 || w === '.' ? 1 : Object.keys(NEXT[w]).reduce((s, x) => s + ways(x, n - 1), 0));

/** A box with round corners. */
const slip = (l, t, r, b, c = 12) =>
  [
    [r - c, t, -90],
    [r - c, b - c * 2, 0],
    [l + c, b - c * 2, 90],
    [l + c, t, 180],
  ].flatMap(([x, y, q]) =>
    Array.from({ length: 5 }, (_, i) => {
      const a = ((q + i * 22.5) * Math.PI) / 180;
      return [x + Math.cos(a) * c, y + c + Math.sin(a) * c];
    }),
  );
const GOLD = '#ffc933',
  RED = '#e03131',
  BLUES = ['#5aa9ec', '#b9dcf7'],
  TAU = Math.PI * 2,
  C = [270, 532],
  R = 158;
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
/** A handwritten word at any angle. side: start, middle or end. */
const word = (fx, x, y, t, z, { turn = 0, side = 'middle', color = INK, a = 1, halo = false } = {}) => {
  if (a <= 0.02 || z < 2) return;
  const o = `x="0" y="${(z * 0.32).toFixed(1)}" font-size="${z.toFixed(1)}" text-anchor="${side}" stroke-linejoin="round"`;
  fx.put(
    `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(2)})"${a < 0.99 ? ` opacity="${a.toFixed(2)}"` : ''}>${halo ? `<text ${o} fill="${CREAM}" stroke="${CREAM}" stroke-width="${(z * 0.34).toFixed(1)}">${esc(t)}</text>` : ''}<text ${o} fill="${color}" stroke="${color}" stroke-width="${(z * 0.035).toFixed(2)}">${esc(t)}</text></g>`,
  );
};
const shade = (i, n) =>
  i % 2 ? mix(BLUES[0], BLUES[1], 0.35 + (0.65 * i) / n) : mix(BLUES[0], BLUES[1], (i / n) * 0.55);
/** Turned so that this number between 0 and 1 is at the pointer. */
const aim = f => -Math.PI / 2 - TAU * f;
/** Slices as wide as their chances. flat: 1 lays them out as a row of bars instead. win: the word that came up. */
const BARS = { x: 176, y: 366, step: 25.6, wide: 1780 };
const wheel = (fx, O, turn, { at = C, r = R, win = null, flat = 0, grow = 1, words = 1 } = {}) => {
  const n = O.length,
    small = r / R,
    items = O.map((o, i) => {
      const a0 = turn + TAU * o.from,
        a1 = a0 + TAU * o.p,
        m = Math.max(3, Math.ceil(o.p * 40)),
        k = ease(clamp(flat * 1.5 - (1 - i / n) * 0.5)),
        y = BARS.y + i * BARS.step,
        w = o.p * BARS.wide * pop(grow * 2 - i / n);
      const wedge = [
          at,
          at,
          ...Array.from({ length: m + 1 }, (_, j) => {
            const q = lerp(a0, a1, j / m);
            return [at[0] + Math.cos(q) * r, at[1] + Math.sin(q) * r];
          }),
        ],
        bar = [
          [BARS.x, y + 9],
          [BARS.x, y - 9],
          ...Array.from({ length: m + 1 }, (_, j) => [BARS.x + w, y - 9 + (18 * j) / m]),
        ],
        P = wedge.map((p, j) => [lerp(p[0], bar[j][0], k), lerp(p[1], bar[j][1], k)]),
        mid = (a0 + a1) / 2;
      return { o, i, k, P, mid, y, w };
    });
  if (flat === 0) fx.dot(at[0], at[1], r + 5 * small, INK);
  for (const { o, i, P, k } of items) {
    const c = o.t === win ? GOLD : shade(i, n);
    if (n === 1) fx.dot(at[0], at[1], r, c);
    else
      fx.poly(
        P,
        c,
        `stroke="${INK}" stroke-width="${(2.2 * Math.max(0.5, small)).toFixed(1)}" stroke-linejoin="round"`,
      );
  }
  if (flat === 0 && r > 60) {
    fx.hatch(at[0], at[1], r, '#1f5f9c', { gap: 8, from: 0.5, width: 1.3, a: 0.7 });
    fx.pen(circle(...at, r + 2, 40), INK, 3.4, 2, 1, 1, true);
  }
  if (words)
    for (const { o, k, mid, y, w } of items) {
      const z = Math.min(25, TAU * o.p * r * 0.74 * 0.95),
        deg = (mid * 180) / Math.PI,
        far = [at[0] + Math.cos(mid) * r * 0.93, at[1] + Math.sin(mid) * r * 0.93];
      if (k < 0.5 && z > 6) word(fx, ...far, o.t, Math.max(10.5, z), { turn: deg, side: 'end', a: 1 - k * 2 });
      if (k > 0.5) {
        word(fx, BARS.x - 12, y, o.t, 22, { side: 'end', a: k * 2 - 1 });
        word(fx, BARS.x + w + 10, y, `${Math.round(o.p * 100)}%`, 19, {
          side: 'start',
          a: (k * 2 - 1) * clamp(grow * 3 - 1.6),
        });
      }
    }
  if (flat === 0) fx.ball(at[0], at[1], 13 * small, CREAM, 3);
};
const pointer = (fx, kick = 0, top = 350, tip = 384) => {
  const x = C[0] + kick * 7,
    P = [
      [C[0] - 17, top],
      [C[0] + 17, top],
      [x, tip],
    ];
  fx.poly(P, RED).pen(P, INK, 2.8, 4, 1, 0.5, true);
};
/** The chatbot's speech bubble: what is written so far, and an empty box for the next word. */
const bubble = (fx, text, T, { box = 1, last = null, y = 321, z = 34 } = {}) => {
  const w = measure(text, z),
    bw = box ? 72 : 0,
    all = w + (box ? 12 + bw : 0),
    x = 270 - all / 2,
    L = Math.min(x - 24, 120),
    Q = 540 - L,
    t = y - 38,
    b = y + 22,
    P = slip(L, t, Q, b, 15);
  fx.poly(P, '#fffdf6').pen(P, INK, 3, 9, 1, 0.5, true);
  if (last) {
    const lw = measure(last, z),
      lx = x + w - lw;
    fx.poly(
      [
        [lx - 5, y - 24],
        [lx + lw + 5, y - 26],
        [lx + lw + 6, y + 8],
        [lx - 6, y + 9],
      ],
      GOLD,
    );
  }
  word(fx, 270 - all / 2, y - z * 0.32, text, z, { side: 'start' });
  if (box) {
    const X = x + w + 12,
      B = slip(X, y - 27, X + bw, y + 9, 7);
    fx.pen(B, INK, 2.2, 5, 1, 0.5, true);
    if ((((T * 1.7) % 1) + 1) % 1 < 0.55)
      fx.line(
        [
          [X + 12, y - 19],
          [X + 12, y + 2],
        ],
        RED,
        3.4,
      );
    return [X + bw / 2, y - 9];
  }
};
/** A spin: fast, then slower and slower, landing on f. Returns the angle, and how hard the pointer is being knocked. */
const spin = (T, from, len, f, laps = 4) => {
  const u = clamp((T - from) / len),
    back = laps * TAU * (1 - u) ** 2.6;
  return [aim(f) - back, u > 0 && u < 1 ? Math.abs(Math.sin(back * 9)) * clamp((1 - u) * 4) : 0];
};

// ---- the page of the rhyme: its last verse, which has every line in it
const PAGE = (() => {
  const z = 23,
    gap = measure(' ', z) + 1.5,
    rows = [[]];
  let w = 0;
  for (const t of VERSES[10].slice(0, -1)) {
    const l = measure(t, z);
    if (w + l > 440) {
      rows.push([]);
      w = 0;
    }
    rows.at(-1).push({ t, x: w, w: l });
    w += l + gap;
  }
  const out = [];
  rows.forEach((r, i) => {
    const l = r.at(-1).x + r.at(-1).w;
    for (const q of r) out.push({ ...q, x: q.x + 270 - l / 2, y: 288 + i * 40 });
  });
  return Object.assign(out, { z });
})();
const PAIRS = PAGE.map((q, i) => (i && PAGE[i - 1].t === 'the' ? i : 0)).filter(Boolean);
const THE = odds('the');
// ---- every sentence it could have said, as branches growing out of the wheel. Each word is one ring further out; a branch is as thick as its chance
const ROOT = [270, 474],
  HUB = 38,
  STEPS = PATH.length - 1,
  TILT = aim(THE.find(o => o.t === PATH[0].t).from + THE.find(o => o.t === PATH[0].t).p * 0.5) - 0.06; // the path it took goes straight up
const TREE = (() => {
  const all = [],
    place = (q, k) => [ROOT[0] + Math.cos(q) * (HUB + k * 24.2), ROOT[1] + Math.sin(q) * (HUB + k * 24.2)];
  const grow = (w, a, b, k, chance, p, on) => {
    if (k > STEPS) return;
    const O = odds(w).filter(o => o.t !== '.');
    if (!O.length) return;
    const s = O.map(o => (k === 1 ? o.p : o.p ** 0.7)),
      S = s.reduce((x, y) => x + y, 0);
    let c = a;
    O.forEach((o, i) => {
      const e = c + ((b - a) * s[i]) / S,
        q = (c + e) / 2 + (e - c) * 0.3 * noise(all.length * 0.7, 3) * (k > 1),
        mine = on && PATH[k - 1].t === o.t,
        pp = chance * o.p,
        to = place(q, k);
      if (pp > 1.6e-4 || mine) {
        all.push({ k, p, to, chance: pp, on: mine, t: o.t });
        grow(o.t, c, e, k + 1, pp, to, mine);
      }
      c = e;
    });
  };
  grow('the', TILT, TILT + TAU, 1, 1, null, true);
  for (const e of all)
    if (!e.p) {
      const q = Math.atan2(e.to[1] - ROOT[1], e.to[0] - ROOT[0]);
      e.p = [ROOT[0] + Math.cos(q) * HUB, ROOT[1] + Math.sin(q) * HUB];
    }
  return all;
})();
const GOLDEN = TREE.filter(e => e.on),
  THICK = c => clamp(9 * c ** 0.34, 0.8, 6.5);
const tree = (fx, { climb = STEPS, bloom = 1, a = 1, labels = 1 }) =>
  fx.fade(a, () => {
    const bins = new Map(),
      curve = (e, u) => {
        const rr = Math.hypot(e.p[0] - ROOT[0], e.p[1] - ROOT[1]),
          m = [ROOT[0] + ((e.p[0] - ROOT[0]) * (rr + 12)) / rr, ROOT[1] + ((e.p[1] - ROOT[1]) * (rr + 12)) / rr],
          q = u < 1 ? [lerp(e.p[0], e.to[0], u), lerp(e.p[1], e.to[1], u)] : e.to;
        return `M${e.p[0].toFixed(1)} ${e.p[1].toFixed(1)}Q${m[0].toFixed(1)} ${m[1].toFixed(1)} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
      };
    for (const e of TREE) {
      if (e.on) continue;
      const near = e.k === 1 || GOLDEN[e.k - 1].p === e.p,
        u = clamp(Math.max(near ? (climb - e.k + 1) * 1.6 : 0, bloom * (STEPS + 1.5) - e.k));
      if (u <= 0) continue;
      const w = THICK(e.chance),
        c = Math.min(4, Math.floor(w / 1.1)),
        key = c + ':' + (e.k % 2);
      if (!bins.has(key)) bins.set(key, ['', w]);
      bins.get(key)[0] += curve(e, u);
    }
    for (const [key, [D, w]] of [...bins].sort())
      fx.put(
        `<path d="${D}" fill="none" stroke="${mix('#5fa8e4', '#22689f', +key[0] / 4 + (key[2] === '1' ? 0.2 : 0))}" stroke-width="${w.toFixed(2)}" stroke-linecap="round"/>`,
      );
    for (const pass of [0, 1])
      for (const e of GOLDEN) {
        const u = clamp(climb - e.k + 1);
        if (u <= 0) continue;
        const D = curve(e, u);
        fx.put(
          `<path d="${D}" fill="none" stroke="${pass ? GOLD : INK}" stroke-width="${pass ? 5.5 : 10}" stroke-linecap="round"/>`,
        );
      }
    if (labels)
      for (const e of GOLDEN) {
        const g = pop((climb - e.k + 0.35) / 0.5);
        if (g > 0) {
          fx.ball(...e.to, 5.5 * g, GOLD, e.k);
          word(fx, e.to[0] + 12, e.to[1], e.t, 23 * g, { side: 'start', halo: true });
        }
      }
  });
/** A turning knob. k: 0 cold, 1 hot. */
const knob = (fx, x, y, r, k) => {
  const q0 = (-215 * Math.PI) / 180,
    q1 = (35 * Math.PI) / 180,
    at = (u, m) => {
      const q = lerp(q0, q1, u);
      return [x + Math.cos(q) * m, y + Math.sin(q) * m];
    };
  for (let i = 0; i <= 10; i++)
    fx.line([at(i / 10, r + 8), at(i / 10, r + (i % 5 ? 14 : 18))], i / 10 <= k + 0.01 ? RED : INK, 3);
  fx.ball(x, y, r, '#e9e2d2', 6)
    .line([at(k, r * 0.2), at(k, r * 0.82)], INK, 9)
    .line([at(k, r * 0.2), at(k, r * 0.82)], RED, 5);
};
// ---- a trained network, for scale: it sets the slices
const NET = [7, 9, 9, 7].map((n, k) =>
  Array.from({ length: n }, (_, i) => [270 + (i - (n - 1) / 2) * (k === 3 ? 44 : 50), 262 + k * 52]),
);
const network = (fx, T) => {
  for (let k = 0; k < 3; k++)
    NET[k].forEach((p, i) =>
      NET[k + 1].forEach((q, j) => {
        const w = noise(i * 3.1 + j * 7.7 + k * 13, 8),
          s = Math.abs(w);
        fx.line([p, q], mix(CREAM, w > 0 ? '#f5a300' : '#2f86d6', 0.35 + 0.6 * s), 0.7 + 3 * s);
        const u = ((T * 1.5) % 1.35) * 3.2 - k;
        if (u > 0 && u < 1 && s > 0.42) fx.dot(lerp(p[0], q[0], u), lerp(p[1], q[1], u), 4.4, INK);
      }),
    );
  NET.forEach((L, k) =>
    L.forEach((p, i) => fx.ball(...p, 11, noise(i * 5 + k * 3 + Math.floor(T * 1.5), 4) > 0 ? GOLD : '#74b9f0', i + k)),
  );
};

const THAT = odds('that'),
  START = 'This is the',
  idle = t =>
    aim(0.055) + 0.5 * t + (t > 0 ? (1.1 * t * t) / (1 + t * 0.6) : 0); /* one slow frame where the loop joins */
export default {
  still: true,
  title: 'How does a chatbot know what to say next?',
  source: 'https://developers.google.com/machine-learning/resources/intro-llms', // sampling and temperature: https://huggingface.co/blog/how-to-generate
  caption: `A chatbot doesn't have its answer ready. It rolls for it, one small piece at a time.\n\nThis one is real, but tiny. It only counts which word follows which in one old nursery rhyme, "The House That Jack Built". Every slice and branch is a real count from all 11 verses (you see the last one), and the sentence came from a real random roll. A real chatbot gets its scores from a huge trained network that looks at everything written so far, and its pieces, called tokens, are often parts of words. The picking step is called sampling, and the knob is called temperature.\n\nAsk the same question twice and the wording usually changes. With the knob at zero, it mostly won\'t.\n\nWhat would you turn the knob up for?`,
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How does a chatbot know what to say next?',
      show: 'How does it know\nwhat to say *next?*',
      size: 50,
      hold: 0.15,
    },
    {
      id: 'read',
      say: 'This tiny one read a nursery rhyme, and counted which word follows which.',
      show: 'It read *one*\nnursery rhyme',
      hold: 0.3,
    },
    {
      id: 'score',
      say: 'After "the", likely words score high, and rare ones score low.',
      show: 'Every word\ngets a *score*',
      hold: 0.5,
    },
    {
      id: 'spin',
      say: "Then it spins a wheel! Likely words get bigger slices. That's called sampling.",
      name: ['sampling', 0.74],
      show: 'Then it\n*spins*',
      hold: 0.5,
    },
    { id: 'add', say: 'The winner joins the sentence. Then it spins again.', show: 'Add it.\nSpin *again*', hold: 0.5 },
    {
      id: 'again',
      say: 'It does that again and again, and takes one path out of thousands.',
      show: 'One path, out\nof *thousands*',
      hold: 2,
    },
    {
      id: 'knob',
      say: "Turn one knob, and the slices even out. Strange words win more! That's temperature.",
      name: ['temperature', 0.8],
      show: 'Turn up the\n*strange*',
      hold: 0.5,
    },
    {
      id: 'real',
      say: "Real chatbots usually spin too. So ask yours twice, and you'll often get a new answer!",
      show: 'Ask *twice.*\nIt spins again',
      hold: 0.4,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len;
    if (b.id === 'hook' || b.id === 'loop') {
      const q = b.id === 'hook' ? T : T - b.len;
      if (b.id === 'loop' && T < 0.4) {
        const g = ease(T / 0.4);
        fx.fade(1 - g, () => network(fx, T));
      }
      wheel(fx, THE, idle(q));
      pointer(fx, Math.abs(Math.sin(q * 9)) * 0.5);
      bubble(fx, START, q);
    }
    if (b.id === 'read') {
      fx.fade(1 - ease(T / 0.35), () => {
        wheel(fx, THE, idle(t));
        pointer(fx);
        bubble(fx, START, t);
      });
      PAGE.forEach((q, i) => {
        const g = pop((T - 0.15 - i * 0.012) / 0.3);
        if (g <= 0) return;
        const n = PAIRS.indexOf(i),
          m = PAIRS.indexOf(i + 1),
          lit = clamp((T - 2 - Math.max(n, m) * 0.16) / 0.2);
        if (n >= 0 && lit > 0)
          fx.poly(
            [
              [q.x - 4, q.y - 18],
              [q.x - 4 + (q.w + 8) * lit, q.y - 20],
              [q.x - 4 + (q.w + 8) * lit, q.y + 7],
              [q.x - 5, q.y + 8],
            ],
            GOLD,
          );
        if (m >= 0 && lit > 0)
          fx.line(
            [
              [q.x, q.y + 6],
              [q.x + q.w * lit, q.y + 5],
            ],
            '#2f86d6',
            4,
          );
        word(fx, q.x, q.y - PAGE.z * 0.32, q.t, PAGE.z, { side: 'start', a: g });
      });
    }
    if (b.id === 'score') {
      fx.fade(1 - ease(T / 0.45), () =>
        PAGE.forEach((q, i) => {
          if (!PAIRS.includes(i)) word(fx, q.x, q.y - PAGE.z * 0.32, q.t, PAGE.z, { side: 'start' });
        }),
      );
      const g = clamp((T - 0.7) / 1.5);
      if (T > 0.3) fx.fade(ease((T - 0.3) / 0.3), () => bubble(fx, START, T));
      if (T < 0.9)
        THE.forEach((o, i) => {
          const q = PAGE[PAIRS.find(k => PAGE[k].t === o.t)],
            k = ease((T - i * 0.015) / 0.7);
          word(
            fx,
            lerp(q.x + q.w / 2, BARS.x - 12 - measure(o.t, 22) / 2, k),
            lerp(q.y - 7, BARS.y + i * BARS.step, k),
            o.t,
            22,
          );
        });
      else wheel(fx, THE, 0, { flat: 1, grow: g });
    }
    if (b.id === 'spin') {
      const k = 1 - ease(T / 0.9),
        [q, kick] = spin(T, 0.9, b.len - 1.5, PATH[0].f),
        done = T > b.len - 0.55;
      wheel(fx, THE, k > 0 ? spin(0, 0.9, 1, PATH[0].f)[0] : q, {
        flat: k < 0.002 ? 0 : k,
        win: done ? PATH[0].t : null,
      });
      if (k < 0.4) pointer(fx, kick);
      bubble(fx, START, T);
      if (done) fx.shine(270, 532, 172, '#f08c00', T, { n: 30, long: 0.09, width: 3 });
    }
    if (b.id === 'add') {
      const [w0, w1, w2] = PATH,
        fly = ease((T - 0.15) / 0.55),
        A = 1.25,
        B = 2,
        [q, kick] = spin(T, B, b.len - B - 0.5, w2.f, 3),
        end = T > b.len - 0.45,
        text = T > B ? `${START} ${w0.t} that` : T > 0.7 ? `${START} ${w0.t}` : START;
      if (T < A) wheel(fx, THE, aim(w0.f), { win: w0.t });
      else if (T < B) {
        const g = pop((T - A) / 0.3);
        wheel(fx, odds(w0.t), aim(0.5) + (1 - g), { win: T > A + 0.35 ? 'that' : null });
      } else wheel(fx, THAT, q, { win: end ? w2.t : null });
      pointer(fx, kick);
      bubble(fx, text, T, { last: T > B ? 'that' : T > 0.7 ? w0.t : null, z: 30 });
      if (fly > 0 && fly < 1) word(fx, 270 + 150 * fly, lerp(430, 308, fly), w0.t, 34, { halo: true });
    }
    if (b.id === 'again') {
      const g = ease(T / 0.5),
        climb = T < 0.3 ? 0 : clamp((T - 0.3) / 2.3) * STEPS,
        i = Math.min(STEPS - 1, Math.floor(climb)),
        O = odds(PATH[i].after),
        at = [270, lerp(C[1], ROOT[1], g)],
        r = lerp(R, HUB, g),
        over = climb >= STEPS,
        side = TILT; // once all is said, the first wheel sits in the middle, its slices under their branches
      const near = lerp(1, clamp(225 / (HUB + 24.2 * (climb + 0.8)), 1, 1.9), g);
      fx.group(
        `transform="translate(${(at[0] * (1 - near)).toFixed(2)} ${(at[1] * (1 - near)).toFixed(2)}) scale(${near.toFixed(4)})"`,
        () => {
          /* starts close, backs away as it grows */ wheel(
            fx,
            g < 1 ? THAT : over ? THE : O,
            g < 1 ? aim(PATH[2].f) : over ? side : aim(PATH[i].f) - (1 - (climb - i)) ** 2 * 5,
            { at, r, words: g < 0.3 ? 1 : 0, win: over ? PATH[0].t : climb - i > 0.7 ? PATH[i].t : null },
          );
          tree(fx, { climb, bloom: ease((T - 2.3) / 1.7) });
          word(fx, 270, ROOT[1] + 17, START, 24 * pop((T - 0.5) / 0.3), { halo: true });
        },
      );
      if (g < 0.4) fx.fade(1 - g * 2.5, () => bubble(fx, `${START} rat that`, T, { z: 30, last: 'that' }));
    }
    if (b.id === 'knob') {
      const g = ease(T / 0.5);
      fx.fade(1 - ease(T / 0.35), () => tree(fx, {}));
      const k = ease((T - 0.7) / 1.5),
        heat = 1 + (HOT - 1) * k,
        O = odds('the', heat),
        at = [270, 468],
        [q, kick] = spin(T, 2.3, b.len - 3.4, ODD.f, 3),
        done = T > b.len - 1.05;
      fx.fade(g, () => {
        wheel(fx, O, q, { at, r: 138, win: done ? ODD.t : null });
        fx.group('transform="translate(0 -44)"', () => pointer(fx, kick, 346, 380));
        knob(fx, 270, 668, 25, lerp(0.25, 1, k));
        word(fx, 170, 668, 'safe', 27);
        word(fx, 386, 668, 'strange', 27);
      });
      if (done) fx.shine(...at, 151, '#f08c00', T, { n: 30, long: 0.09, width: 3 });
    }
    if (b.id === 'real') {
      const g = ease(T / 0.5),
        r = 112,
        at = [270, 574];
      network(fx, T);
      wheel(fx, odds('the', 1 + (1.4 * (1 + Math.sin(T * 2.2))) / 2), idle(T) * 1, {
        at: [270, lerp(468, 574, g)],
        r: lerp(138, r, g),
      });
      NET[3].forEach((p, i) => {
        if (g > 0.9) {
          const q = Math.atan2(p[1] - at[1], p[0] - at[0]);
          fx.line([p, [at[0] + Math.cos(q) * (r + 6), at[1] + Math.sin(q) * (r + 6)]], INK, 2);
        }
      });
    }
  },
};
if (process.argv.includes('--facts'))
  console.log(
    SENTENCE,
    '| said in the rhyme:',
    VERSES.some(v => v.join(' ').includes(SENTENCE)),
    '| ways:',
    ways('the', STEPS),
    '| drawn:',
    TREE.length,
    '| hot pick:',
    ODD.t,
    THE.map(o => o.t + ' ' + (o.p * 100).toFixed(1)).join(', '),
    '| hot:',
    odds('the', HOT)
      .map(o => (o.p * 100).toFixed(1))
      .join(' '),
  );
