// The cuts and the numbers are those of OpenAI's o200k_base tokenizer (GPT-4o): st 302, raw 1618, berry 19772, and 101830 for the whole word after a space. Read from the source below, not run here.
// The gluing is run here for real: byte pair encoding on seven short words, which happens to find the same three pieces.
import { CREAM, INK, clamp, ease, lerp, noise, pop, rnd } from '../../engine/fx.mjs';
import { measure } from '../../engine/kit.mjs';
const GOLD = '#ffc933',
  BLUE = '#8cc8f2',
  RED = '#e03131',
  WHITE = '#fffdf6',
  WORD = [...'strawberry'],
  CUTS = ['st', 'raw', 'berry'],
  NUMBERS = ['302', '1618', '19772'],
  WHOLE = '101830';
const WORDS = ['strawberry', 'blueberry', 'berry', 'raw', 'draw', 'stop', 'best'];
/** Glue the pair that shows up most, again and again, until no pair shows up twice. Keeps every step. */
export const GLUE = (() => {
  let rows = WORDS.map(w => [...w]);
  const steps = [{ rows, pair: null, n: 0 }];
  for (;;) {
    const c = new Map();
    for (const r of rows)
      for (let i = 0; i < r.length - 1; i++) {
        const k = r[i] + ' ' + r[i + 1];
        c.set(k, (c.get(k) || 0) + 1);
      }
    const [k, n] = [...c].reduce((a, b) => (b[1] > a[1] ? b : a));
    if (n < 2) return steps;
    const [a, z] = k.split(' ');
    rows = rows.map(r => {
      const o = [];
      for (let i = 0; i < r.length; i++)
        if (r[i] === a && r[i + 1] === z) {
          o.push(a + z);
          i++;
        } else o.push(r[i]);
      return o;
    });
    steps.push({ rows, pair: [a, z], n });
  }
})();
const paperBox = (fx, l, t, r, b, c, w = 3, s = 1) =>
  fx.poly(
    [
      [l, t + noise(s, 3)],
      [r, t - noise(s, 5)],
      [r + noise(s, 6), b],
      [l - noise(s, 7), b + noise(s, 8)],
    ],
    c,
    `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`,
  );
const letter = (fx, x, y, c, z, turn = 0) => fx.word(x, y, c, z, { turn, color: c === 'r' ? RED : INK }); // the three r's are the ones to follow
/** One piece of the word, a cell of width w for each letter. */
const piece = (fx, x, y, t, w, h, color) => {
  const l = t.length * w;
  paperBox(fx, x, y - h / 2, x + l, y + h / 2, color, Math.max(2, w * 0.07), t.length + x * 0.01);
  for (let i = 1; i < t.length; i++)
    fx.line(
      [
        [x + i * w, y - h * 0.3],
        [x + i * w, y + h * 0.3],
      ],
      '#c9bfa9',
      1.4,
    );
  [...t].forEach((c, i) => letter(fx, x + (i + 0.5) * w, y, c, w * 1.02));
};
const shade = i => (i % 2 ? BLUE : GOLD);
/** The word in its three chunks, pulled apart by gap. */
const chunks = (fx, y, w, h, gap, color = 1) => {
  let x = 270 - (10 * w + 2 * gap) / 2;
  return CUTS.map((t, i) => {
    piece(fx, x, y, t, w, h, color ? shade(i) : WHITE);
    const m = x + (t.length * w) / 2;
    x += t.length * w + gap;
    return m;
  });
};
const fruit = (fx, x, y, k, t = 0) =>
  fx.group(
    `transform="translate(${x} ${y}) rotate(${(4 * Math.sin(t * 2.2)).toFixed(2)}) scale(${k.toFixed(3)})"`,
    () => {
      const half = [
          [0, -62],
          [34, -74],
          [70, -62],
          [84, -28],
          [76, 12],
          [50, 58],
          [22, 92],
          [0, 104],
        ],
        P = [
          ...half,
          ...half
            .slice(1, -1)
            .reverse()
            .map(([a, b]) => [-a, b]),
        ],
        Q = P.flatMap((p, i) => {
          const n = P[(i + 1) % P.length],
            o = P[(i + P.length - 1) % P.length],
            m = P[(i + 2) % P.length];
          return [
            p,
            [(p[0] + n[0]) * 0.5625 - (o[0] + m[0]) * 0.0625, (p[1] + n[1]) * 0.5625 - (o[1] + m[1]) * 0.0625],
          ];
        });
      fx.poly(Q, '#ef4b45');
      fx.inside(Q, () => {
        for (let i = 0; i < 12; i++)
          fx.line(
            [
              [18 + i * 9, 104 - i * 3],
              [58 + i * 9, 34 - i * 3],
            ],
            '#b3261f',
            2,
          );
      });
      fx.pen(Q, INK, 4, 3, 1, 0.5, true).line(
        [
          [-62, -30],
          [-58, -48],
          [-44, -57],
        ],
        '#ffffff',
        6,
      );
      for (const [a, b] of [
        [-46, -14],
        [-16, -30],
        [18, -28],
        [48, -16],
        [-32, 16],
        [0, 4],
        [32, 16],
        [-16, 42],
        [16, 44],
        [0, 74],
      ])
        fx.line(
          [
            [a, b - 4],
            [a, b + 4],
          ],
          INK,
          7,
        ).line(
          [
            [a, b - 4],
            [a, b + 4],
          ],
          '#ffe08a',
          4,
        );
      const L = Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (1 - i / 10),
          r = i % 2 ? 26 : 64;
        return [Math.cos(a) * r, -66 + Math.sin(a) * r * 0.55 - (i % 2 ? 0 : 4)];
      });
      L.push([22, -80], [-22, -80]);
      fx.poly(L, '#6fb35a')
        .pen(L, INK, 3.6, 5, 1, 0.4, true)
        .line(
          [
            [0, -78],
            [6, -108],
          ],
          INK,
          12,
        )
        .line(
          [
            [0, -78],
            [6, -108],
          ],
          '#6fb35a',
          6,
        );
    },
  );
/** Scissors, points up at (x, y). open: degrees each blade leans. */
const scissors = (fx, x, y, open) => {
  for (const s of [-1, 1])
    fx.group(`transform="translate(${x.toFixed(1)} ${(y + 92).toFixed(1)}) rotate(${(s * open).toFixed(1)})"`, () => {
      const B = [
        [-s * 7, 8],
        [s * 5, 6],
        [s * 2, -92],
      ];
      fx.poly(B, '#dfe5ec', `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`)
        .line(
          [
            [0, 6],
            [-s * 14, 44],
          ],
          INK,
          10,
        )
        .line(
          [
            [0, 6],
            [-s * 14, 44],
          ],
          RED,
          5,
        )
        .put(
          `<ellipse cx="${-s * 22}" cy="62" rx="14" ry="20" fill="none" stroke="${INK}" stroke-width="11"/><ellipse cx="${-s * 22}" cy="62" rx="14" ry="20" fill="none" stroke="${RED}" stroke-width="5.5"/>`,
        );
    });
  fx.dot(x, y + 92, 4.5, INK);
};
const BOX = [270, 556];
/** The AI: a box with a slot on top. bright: eyes wide. back: only the part behind the slot. */
const machine = (fx, t, { bright = 0, back = false, at = BOX, sees = 0 } = {}) => {
  const [x, y] = at;
  if (back) {
    fx.poly(
      [
        [x - 92, y - 90],
        [x - 74, y - 114],
        [x + 74, y - 114],
        [x + 92, y - 90],
      ],
      '#2c3242',
      `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`,
    );
    return;
  }
  for (const s of [-1, 1]) paperBox(fx, x + s * 74 - 16, y + 88, x + s * 74 + 16, y + 112, '#4b5468', 3, s + 3);
  paperBox(fx, x - 116, y - 92, x + 116, y + 92, '#7d8aa5', 3.6, 2);
  fx.inside(
    [
      [x - 114, y - 90],
      [x + 114, y - 90],
      [x + 114, y + 90],
      [x - 114, y + 90],
    ],
    () => {
      for (let i = 0; i < 9; i++)
        fx.line(
          [
            [x + 58 + i * 12, y + 92],
            [x + 116 + i * 12, y + 10],
          ],
          '#55617b',
          2,
        );
    },
  );
  const shut = Math.abs(((t + 0.4) % 2.8) - 1.4) < 0.06;
  for (const s of [-1, 1]) {
    fx.ball(x + s * 46, y - 26, 27 + 3 * bright, CREAM, 4 + s);
    if (shut)
      fx.line(
        [
          [x + s * 46 - 14, y - 26],
          [x + s * 46 + 14, y - 26],
        ],
        INK,
        4,
      );
    else
      fx.dot(x + s * 46, y - 26 - 7 * bright, 10 + 2 * bright, INK).dot(
        x + s * 46 - 4,
        y - 31 - 7 * bright,
        3.4,
        '#ffffff',
      );
  }
  fx.line(
    [
      [x - 22, y + 24],
      [x, y + 28],
      [x + 22, y + 24],
    ],
    INK,
    4,
  );
  if (sees) {
    paperBox(fx, x - 104, y + 42, x + 104, y + 80, CREAM, 2.6, 6);
    fx.word(x, y + 61, NUMBERS.slice(0, sees).join('  '), 24);
  } else fx.word(x, y + 60, 'AI', 34, { color: CREAM });
};
const tag = (fx, x, y, t, z, { color = GOLD, turn = 0 } = {}) => {
  const w = measure(t, z) / 2 + 13;
  fx.group(`transform="rotate(${turn.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"`, () => {
    paperBox(fx, x - w, y - z * 0.72, x + w, y + z * 0.72, color, 3, z);
    fx.word(x, y, t, z);
  });
};
/** Where each letter ends up on the floor, five on either side of the machine. */
const HEAP = [
    [46, 670, -9],
    [96, 672, 6],
    [70, 632, 14],
    [126, 636, -14],
    [98, 590, 5],
  ],
  REST = WORD.map((_, i) => {
    const [x, y, a] = HEAP[i % 5];
    return i < 5 ? [x, y, a] : [540 - x, y, -a];
  });
const loose = (fx, i, x, y, turn, w = 38) =>
  fx.group(`transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(1)})"`, () => {
    paperBox(fx, -w / 2, -w / 2, w / 2, w / 2, WHITE, 2.6, i + 2);
    letter(fx, 0, 0, WORD[i], w * 0.9);
  });
const start = (fx, t) => {
  fruit(fx, 270, 392, 1.18, t);
  for (let i = 0; i < 10; i++) {
    const x = 270 + (i - 4.5) * 46,
      y = 612 + 4 * Math.sin(t * 3 + i * 0.7);
    paperBox(fx, x - 21, y - 34, x + 21, y + 34, WHITE, 3, i + 1);
    letter(fx, x, y, WORD[i], 45);
  }
};
const LINE = ['a', ' strawberry', ' cake'];
export default {
  still: true,
  title: 'How does an AI read the word strawberry?',
  source: 'https://sebastianspicker.github.io/posts/strawberry-tokenisation/', // how pairs get glued: https://huggingface.co/learn/llm-course/chapter6/5 and https://github.com/openai/tiktoken. Spelling is still learned: https://arxiv.org/abs/2206.02608. Counting mistakes: https://arxiv.org/abs/2412.18626
  caption:
    'An AI never sees the letters in "strawberry". It sees 302, 1618, 19772.\n\nThose are the tokens GPT-4o uses when the word stands alone. After a space, as in most sentences, the whole word is one token: 101830. Other models cut it differently. The cuts come from counting which neighbors show up together most, called byte pair encoding. We ran it for real on seven words, and it found the same three pieces. A real one reads mountains of text. Models still pick up a lot about spelling from what they read, so tokens alone don\'t explain why chatbots got the r\'s wrong. One study found that letters that repeat were the strongest sign of trouble. Asking for the spelling first gives most letters their own token. That helps, but it is no guarantee.\n\nWhat word should we feed it next?',
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How does an AI read the word strawberry?',
      show: 'How does an AI\n*read* this?',
      size: 54,
      hold: 0.2,
    },
    { id: 'ten', say: 'You see ten letters, but the AI never does!', show: 'You see\n*ten letters*', hold: 0.3 },
    { id: 'cut', say: 'First, the word gets chopped into chunks.', show: 'It gets *cut*\ninto chunks', hold: 0.7 },
    {
      id: 'glue',
      say: 'The cuts come from counting. Letters that often sit together get glued together.',
      show: 'A *count* chose\nthe cuts',
      hold: 0.9,
    },
    {
      id: 'token',
      say: 'Each chunk is called a token. And every token is swapped for a number.',
      name: ['token', 0.3],
      show: 'Swap it for\na *number*',
      hold: 0.5,
    },
    {
      id: 'in',
      say: 'Only the numbers go in, and the letters stay outside!',
      show: 'The letters\nstay *outside*',
      hold: 2,
    },
    {
      id: 'one',
      say: "In a sentence, it's even stranger. The whole word is one number!",
      show: 'In a sentence:\n*one* number',
      hold: 0.8,
    },
    {
      id: 'spell',
      say: 'So if you want letters counted, make it spell the word out first!',
      show: 'Make it *spell*\nit out first',
      hold: 0.7,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      left = b.len - T;
    if (b.id === 'hook') start(fx, T);
    if (b.id === 'ten') {
      fruit(fx, 270, 392, 1.18, T + 3);
      WORD.forEach((c, i) => {
        const x = 270 + (i - 4.5) * 46,
          u = clamp((T - 0.25 - i * 0.13) / 0.3),
          hop = Math.sin(u * Math.PI) * 26,
          y = 612 - hop,
          on = u > 0;
        paperBox(fx, x - 21, y - 34, x + 21, y + 34, on ? GOLD : WHITE, 3, i + 1);
        letter(fx, x, y, c, 45);
        if (u > 0.5) fx.word(x, 672, String(i + 1), 24);
      });
    }
    if (b.id === 'cut') {
      const k = ease(T / 0.5),
        y = lerp(612, 420, k),
        cut = [ease((T - 1.05) / 0.2), ease((T - 1.75) / 0.2)],
        W = 45;
      fx.fade(1 - k * 1.6, () => fruit(fx, 270, 392, 1.18, T));
      let x = 270 - 5 * W - 8 * (cut[0] + cut[1]);
      const seam = [];
      if (cut[0] === 0) {
        piece(fx, x, y, 'strawberry', W, 76, WHITE);
        seam.push(x + 2 * W, x + 5 * W);
      } else if (cut[1] === 0) {
        piece(fx, x, y - 7 * cut[0], 'st', W, 76, mixTo(shade(0), cut[0]));
        seam.push(x + 2 * W, x + 5 * W + 16 * cut[0]);
        piece(fx, x + 2 * W + 16 * cut[0], y, 'rawberry', W, 76, WHITE);
      } else
        CUTS.forEach((c, i) => {
          const dy = (i === 1 ? 1 : -1) * 7 * Math.max(cut[0], cut[1]) * cut[Math.min(i, 1)];
          piece(fx, x, y + dy, c, W, 76, mixTo(shade(i), i === 0 ? cut[0] : i === 1 ? cut[1] : cut[1]));
          x += c.length * W + (cut[i] || 0) * 16;
          if (i < 2) seam.push(x - (cut[i] || 0) * 8);
        });
      if (T > 0.4) {
        const s = T < 1.35 ? 0 : 1,
          sx = lerp(seam[0], seam[1], ease((T - 1.35) / 0.3)),
          base = [1.05, 1.75][s],
          snap = clamp(Math.abs(T - base - 0.05) / 0.22),
          up = ease((T - 0.4) / 0.4),
          away = ease((T - 2.15) / 0.5);
        if (away < 1)
          fx.fade(1 - away, () => scissors(fx, sx, lerp(760, 452, up) - (1 - snap) * 26 + away * 60, 3 + 17 * snap));
      }
    }
    if (b.id === 'glue') {
      const g = ease(T / 0.4),
        n = GLUE.length - 1,
        u = clamp((T - 1.1) / (b.len - 2.3)) * n,
        i = Math.min(n - 1, Math.floor(u)),
        f = u - i,
        A = GLUE[u >= n ? n : i],
        B = GLUE[i + 1],
        q = u >= n ? 0 : ease((f - 0.45) / 0.4),
        w = 37,
        h = 41,
        sp = 6;
      if (g < 1) fx.fade(1 - g, () => chunks(fx, 420, 45, 76, 16));
      fx.fade(g, () => {
        WORDS.forEach((_, r) => {
          const y = 270 + r * 57,
            row = A.rows[r],
            hit = row.map((p, k) => p === B.pair[0] && row[k + 1] === B.pair[1] && u < n);
          let x = 270 - (WORDS[r].length * w + (row.length - 1 - hit.filter(Boolean).length * q) * sp) / 2;
          row.forEach((p, k) => {
            const lit = u < n ? (hit[k] || hit[k - 1]) && f > 0.08 : r === 0 && k !== 1;
            piece(fx, x, y, p, w, h, lit ? GOLD : p.length > 1 ? BLUE : WHITE);
            x += p.length * w + sp * (hit[k] ? 1 - q : 1);
          });
        });
      });
      if (T > 1.1) {
        const z = 27,
          s = u >= n ? null : `${B.pair[0]} + ${B.pair[1]}: ${B.n} times`;
        d.note(270, 678, s || 'st, raw, berry', z, '*');
      }
    }
    if (b.id === 'token') {
      const g = ease(T / 0.5),
        y = lerp(420, 366, g),
        W = lerp(45, 44, g);
      if (g < 1)
        fx.fade(1 - g, () =>
          WORDS.forEach((_, r) => {
            if (r) {
              const row = GLUE.at(-1).rows[r];
              let x = 270 - (WORDS[r].length * 37 + (row.length - 1) * 6) / 2;
              for (const p of row) {
                piece(fx, x, 270 + r * 57, p, 37, 41, p.length > 1 ? BLUE : WHITE);
                x += p.length * 37 + 6;
              }
            }
          }),
        );
      const M = chunks(fx, lerp(270, 366, g), lerp(37, W, g), lerp(41, 76, g), lerp(6, 18, g));
      M.forEach((m, i) => {
        const k = clamp((T - b.len * 0.5 - i * 0.38) / 0.4);
        if (k <= 0) return;
        const e = lerp(416, 500, ease(k));
        fx.line(
          [
            [m, 416],
            [m, e],
          ],
          INK,
          3.4,
        );
        if (k > 0.6)
          fx.line(
            [
              [m - 9, e - 10],
              [m, e],
              [m + 9, e - 10],
            ],
            INK,
            3.4,
          );
        if (k > 0.7) tag(fx, m + [2, 0, 0][i], 552, NUMBERS[i], 40 * pop((k - 0.7) / 0.3), { color: shade(i) });
      });
    }
    if (b.id === 'in') {
      const g = ease(T / 0.5),
        X = [],
        w = 44,
        gap = 18;
      let x = 270 - (10 * w + 2 * gap) / 2;
      CUTS.forEach(c => {
        for (let i = 0; i < c.length; i++) X.push(x + (i + 0.5) * w);
        x += c.length * w + gap;
      });
      const M = [X[0] + 22, X[3], X[7]];
      fx.fade(g, () => {
        fx.line(
          [
            [26, 692],
            [514, 692],
          ],
          INK,
          3,
        );
        machine(fx, T, { back: true });
      });
      const eat = NUMBERS.map((s, i) => {
        const u = clamp((T - 0.7 - i * 0.45) / 0.7),
          a = [M[i] + (i ? 0 : 2), 552],
          up = ease(u / 0.55),
          y = u < 0.55 ? lerp(a[1], 392, up) : lerp(392, 540, ((u - 0.55) / 0.45) ** 2),
          o = [lerp(a[0], 270, up), y];
        return { s, u, o, i };
      });
      for (const e of eat) if (e.u > 0.5 && e.u < 1) tag(fx, ...e.o, e.s, 38, { color: shade(e.i) });
      const bright = Math.max(
        ...eat.map(e => clamp((e.u - 0.6) * 3) * (e.u < 1 ? 1 : 1 - clamp((T - 0.7 - e.i * 0.45 - 0.7) * 3))),
      );
      const sees = eat.filter(e => e.u >= 1).length;
      fx.fade(g, () => machine(fx, T, { bright, sees }));
      for (const e of eat) if (e.u <= 0.5) tag(fx, ...e.o, e.s, 38, { color: shade(e.i) });
      WORD.forEach((c, i) => {
        const s = 0.25 + 0.16 * ((i * 7) % 10),
          u = clamp((T - s) / 0.85),
          [rx, ry, ra] = REST[i],
          bx = 270 + (i - 4.5) * 17;
        if (u >= 1) return;
        const hit = 0.45,
          x = u < hit ? lerp(X[i], bx, u / hit) : lerp(bx, rx, (u - hit) / (1 - hit)),
          k = (u - hit) / (1 - hit),
          y = u < hit ? lerp(366, 436, (u / hit) ** 2) : 436 + (ry - 436) * k * k - 74 * 4 * k * (1 - k) * 0.55;
        loose(fx, i, x, y, u < hit ? 0 : ra + (1 - k) * (i < 5 ? 200 : -200), 40);
      });
      WORD.forEach((c, i) => {
        const s = 0.25 + 0.16 * ((i * 7) % 10) + 0.85;
        if (T >= s) {
          const [x, y, a] = REST[i],
            r =
              c === 'r' && T > 3.1
                ? Math.abs(Math.sin((T - 3.1 - i * 0.05) * 5)) * 20 * (T > 3.1 + i * 0.05 ? 1 : 0)
                : 0;
          loose(fx, i, x, y - r, a, 40);
        }
      });
    }
    if (b.id === 'one') {
      const g = ease(T / 0.4);
      if (g < 1)
        fx.fade(1 - g, () => {
          fx.line(
            [
              [26, 692],
              [514, 692],
            ],
            INK,
            3,
          );
          machine(fx, T, { back: true });
          machine(fx, T, { sees: 3 });
          WORD.forEach((c, i) => loose(fx, i, ...REST[i], 40));
        });
      const z = 46,
        W = [measure('a', z) + 10, measure(' strawberry', z) + 8, measure(' cake', z) + 6],
        all = W.reduce((a, q) => a + q, 0),
        x0 = 270 - all / 2,
        y = 356,
        k = ease((T - b.len * 0.42) / 0.35),
        a = x0 + W[0],
        e = a + W[1],
        m = (a + e) / 2;
      fx.fade(g, () => {
        if (k > 0) paperBox(fx, a, y - 34, a + (e - a) * k, y + 32, GOLD, 3.4, 4);
        fx.word(x0, y, LINE[0], z, { side: 'start' });
        let x = x0 + W[0] + measure(' ', z);
        for (const c of WORD) {
          fx.word(x, y, c, z, { side: 'start', color: c === 'r' ? RED : INK });
          x += measure(c, z);
        }
        fx.word(x0 + W[0] + W[1] + 6 + measure(' ', z) * 0.6, y, LINE[2].trim(), z, { side: 'start' });
      });
      const q = clamp((T - b.len * 0.55) / 0.5);
      if (q > 0) {
        const tip = lerp(400, 474, ease(q));
        fx.line(
          [
            [m, 400],
            [m, tip],
          ],
          INK,
          4,
        ).line(
          [
            [m - 11, tip - 12],
            [m, tip],
            [m + 11, tip - 12],
          ],
          INK,
          4,
        );
        if (q > 0.6) {
          const s = pop((q - 0.6) / 0.4);
          if (q >= 1) fx.shine(270, 552, 146, '#f0a020', T, { n: 26, long: 0.14, width: 3.2 });
          tag(fx, 270, 556, WHOLE, 74 * s);
        }
      }
    }
    if (b.id === 'spell') {
      const g = ease(T / 0.4),
        at = [270, 582];
      if (g < 1) fx.fade(1 - g, () => tag(fx, 270, 556, WHOLE, 74));
      fx.fade(g, () => {
        machine(fx, T, { back: true, at });
        machine(fx, T, { bright: clamp(Math.sin(T * 3)), at });
        const n = clamp((T - 0.7) / (b.len - 1.6)) * 10;
        paperBox(fx, 42, 286, 498, 400, WHITE, 3.4, 5);
        fx.poly(
          [
            [254, 399],
            [292, 399],
            [268, 442],
          ],
          WHITE,
        ).line(
          [
            [254, 400],
            [268, 442],
            [292, 400],
          ],
          INK,
          3.4,
        );
        for (const o of [0, 1])
          fx.line(
            [
              [62, 326 + o * 46],
              [478, 326 + o * 46],
            ],
            '#c9d6e6',
            1.6,
          );
        WORD.forEach((c, i) => {
          const u = pop((n - i) / 0.8);
          if (u > 0) {
            const x = 270 + (i - 4.5) * 43;
            letter(fx, x, 346, c, 40 * u);
            if (i && u > 0.9)
              fx.line(
                [
                  [x - 25, 348],
                  [x - 18, 348],
                ],
                INK,
                3,
              );
          }
        });
      });
    }
    if (b.id === 'loop') {
      const g = ease(T / 0.5);
      if (g < 1) fx.fade(1 - g, () => machine(fx, T, { at: [270, 582] }));
      fx.fade(g, () => start(fx, -left));
    }
  },
};
const mixTo = (c, u) => (u > 0.5 ? c : WHITE);
if (process.argv.includes('--facts'))
  for (const s of GLUE) console.log(s.pair?.join(' + ') ?? 'start', s.n, s.rows.map(r => r.join('|')).join('  '));
