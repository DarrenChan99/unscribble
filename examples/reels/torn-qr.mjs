// A real QR code for the plain text HELLO (version 1, level H), built and repaired here from scratch. No library.
// We tear off the 7 chunks that hold the whole word, read the torn part as blank paper, and let the Reed-Solomon decoder work out what was there. The squares that come back are its answer, not a copy.
import { CREAM, INK, circle, clamp, ease, lerp, mix, pop, noise } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  SIZE = 21,
  DATA = 9,
  SPARE = 17,
  TEXT = 'HELLO';

// ---- the clock-like numbers QR codes count in: 256 of them
const EXP = [],
  LOG = [];
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x > 255) x ^= 285;
}
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0),
  inv = a => EXP[(255 - LOG[a]) % 255],
  power = i => EXP[((i % 255) + 255) % 255];
const spares = msg => {
  let g = [1];
  for (let i = 0; i < SPARE; i++) {
    const n = [...g, 0];
    g.forEach((c, j) => {
      n[j + 1] ^= mul(c, power(i));
    });
    g = n;
  }
  const r = [...msg, ...Array(SPARE).fill(0)];
  for (let i = 0; i < msg.length; i++) {
    const c = r[i];
    if (c)
      g.forEach((q, j) => {
        r[i + j] ^= mul(q, c);
      });
  }
  return r.slice(msg.length);
};
/** Reed-Solomon repair. Isn't told where the damage is. Gives back the mended chunks, or null if there is too much. */
export const repair = got => {
  const N = got.length,
    S = Array.from({ length: SPARE }, (_, i) => got.reduce((s, c) => mul(s, power(i)) ^ c, 0));
  if (S.every(s => !s)) return [...got];
  let C = [1],
    B = [1],
    L = 0,
    m = 1,
    last = 1;
  for (let n = 0; n < SPARE; n++) {
    let e = S[n];
    for (let i = 1; i <= L; i++) e ^= mul(C[i] || 0, S[n - i]);
    if (!e) {
      m++;
      continue;
    }
    const was = [...C],
      k = mul(e, inv(last));
    B.forEach((c, i) => {
      C[i + m] = (C[i + m] || 0) ^ mul(k, c);
    });
    if (2 * L <= n) {
      L = n + 1 - L;
      B = was;
      last = e;
      m = 1;
    } else m++;
  }
  if (L > SPARE >> 1) return null;
  const at = (P, x) => P.reduceRight((s, c) => mul(s, x) ^ (c || 0), 0),
    bad = Array.from({ length: N }, (_, i) => i).filter(i => at(C, power(-(N - 1 - i))) === 0);
  if (bad.length !== L) return null;
  const W = Array.from({ length: SPARE }, (_, i) => {
      let s = 0;
      for (let j = 0; j <= i; j++) s ^= mul(S[j], C[i - j] || 0);
      return s;
    }),
    dC = C.map((c, i) => (i % 2 ? c : 0)).slice(1),
    out = [...got];
  for (const i of bad) {
    const x = power(N - 1 - i),
      z = inv(x);
    out[i] ^= mul(x, mul(at(W, z), inv(at(dC, z))));
  }
  return Array.from({ length: SPARE }, (_, i) => out.reduce((s, c) => mul(s, power(i)) ^ c, 0)).every(s => !s)
    ? out
    : null;
};
// ---- the message as chunks of 8 squares: what kind, how long, the letters, then filler
const bits = [
  0,
  1,
  0,
  0,
  ...[TEXT.length, ...[...TEXT].map(c => c.charCodeAt(0))].flatMap(v =>
    Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1),
  ),
];
while (bits.length < DATA * 8 && (bits.length % 8 || bits.length < 56)) bits.push(0);
const MSG = Array.from({ length: bits.length / 8 }, (_, i) =>
  bits.slice(i * 8, i * 8 + 8).reduce((s, v) => s * 2 + v, 0),
);
for (let i = 0; MSG.length < DATA; i++) MSG.push(i % 2 ? 17 : 236);
const CODE = [...MSG, ...spares(MSG)];
// ---- the page of squares. Fixed ones first, then the chunks in their zigzag from the bottom right
const FIXED = Array.from({ length: SIZE }, () => Array(SIZE).fill(null)),
  set = (r, c, v) => {
    if (r >= 0 && c >= 0 && r < SIZE && c < SIZE) FIXED[r][c] = v;
  };
for (const [R, C] of [
  [0, 0],
  [0, 14],
  [14, 0],
])
  for (let r = -1; r < 8; r++)
    for (let c = -1; c < 8; c++) {
      const m = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(R + r, C + c, m === 4 || m === 2 ? 0 : 1);
    }
for (let i = 8; i < 13; i++) {
  set(6, i, 1 - (i % 2));
  set(i, 6, 1 - (i % 2));
}
const label = mask => {
  const v = (2 << 3) | mask;
  let r = v << 10;
  for (let i = 14; i > 9; i--) if ((r >> i) & 1) r ^= 1335 << (i - 10);
  const f = ((v << 10) | r) ^ 21522,
    b = i => (f >> i) & 1;
  for (let i = 0; i < 6; i++) set(i, 8, b(i));
  set(7, 8, b(6));
  set(8, 8, b(7));
  set(8, 7, b(8));
  for (let i = 9; i < 15; i++) set(8, 14 - i, b(i));
  for (let i = 0; i < 8; i++) set(8, 20 - i, b(i));
  for (let i = 8; i < 15; i++) set(6 + i, 8, b(i));
  set(13, 8, 1);
};
label(0);
const WAY = [];
for (let c = 20, up = true; c > 0; c -= 2, up = !up) {
  if (c === 6) c--;
  for (let i = 0; i < SIZE; i++)
    for (const k of [0, 1]) {
      const r = up ? 20 - i : i;
      if (FIXED[r][c - k] === null) WAY.push([r, c - k]);
    }
}
const MASKS = [
  (r, c) => (r + c) % 2,
  r => r % 2,
  (r, c) => c % 3,
  (r, c) => (r + c) % 3,
  (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2,
  (r, c) => ((r * c) % 2) + ((r * c) % 3),
  (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2,
  (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2,
];
const lay = (code, mask) => {
  label(mask);
  const G = FIXED.map(r => [...r]);
  WAY.forEach(([r, c], i) => {
    G[r][c] = ((code[i >> 3] >> (7 - (i % 8))) & 1) ^ (MASKS[mask](r, c) === 0 ? 1 : 0);
  });
  return G;
};
/** The standard's own score for how hard a pattern is to read. The mask with the lowest one is used. */
const ugly = G => {
  let s = 0;
  const T = G[0].map((_, c) => G.map(r => r[c]));
  for (const M of [G, T])
    for (const row of M) {
      const q = row.join('');
      for (const m of q.matchAll(/0{5,}|1{5,}/g)) s += m[0].length - 2;
      for (let i = 0; i < 11; i++) if (/^(00001011101|10111010000)/.test(q.slice(i))) s += 40;
    }
  for (let r = 0; r < 20; r++)
    for (let c = 0; c < 20; c++)
      if (G[r][c] === G[r][c + 1] && G[r][c] === G[r + 1][c] && G[r][c] === G[r + 1][c + 1]) s += 3;
  const dark = (G.flat().reduce((a, b) => a + b) / 441) * 100;
  return s + 10 * Math.floor(Math.abs(dark - 50) / 5);
};
const MASK = MASKS.map((_, i) => [ugly(lay(CODE, i)), i]).sort((a, b) => a[0] - b[0])[0][1];
export const GRID = lay(CODE, MASK);
// ---- the tear, and the repair
const TORN = (r, c) => r > 8 && c > (r > 16 ? 14 : 16),
  LEFT = GRID.map((row, r) => row.map((v, c) => (TORN(r, c) ? 0 : v)));
const READ = Array(26).fill(0);
WAY.slice(0, 208).forEach(([r, c], i) => {
  READ[i >> 3] |= (LEFT[r][c] ^ (MASKS[MASK](r, c) === 0 ? 1 : 0)) << (7 - (i % 8));
});
const FIXEDUP = repair(READ),
  WRONG = READ.map((v, i) => (v !== CODE[i] ? i : -1)).filter(i => i >= 0),
  BACK = lay(FIXEDUP || READ, MASK),
  said = c => {
    const b = c.flatMap(v => Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1)),
      n = i => b.slice(i, i + 8).reduce((s, v) => s * 2 + v, 0);
    return Array.from({ length: n(4) }, (_, i) => String.fromCharCode(n(12 + i * 8))).join('');
  };
const SAYS = said(FIXEDUP || READ),
  WHERE = new Map(WAY.map(([r, c], i) => [r * 21 + c, i])),
  letterOf = i => (i >= 12 && i < 52 ? (i - 12) >> 3 : -1);

// ---- drawing
const M = 16,
  X0 = 270 - 10.5 * M,
  Y0 = 274,
  tile = (r, c, k = 1, m = M, x0 = X0, y0 = Y0) => {
    const x = x0 + (c + 0.5) * m,
      y = y0 + (r + 0.5) * m,
      h = (m / 2) * k + 0.25,
      j = (a, q) => (k < 1 ? 0 : noise((r * 21 + c) * 3.7 + a, q) * 0.45);
    return [
      [x - h + j(1, 2), y - h + j(2, 2)],
      [x + h + j(3, 2), y - h + j(4, 2)],
      [x + h + j(5, 2), y + h + j(6, 2)],
      [x - h + j(7, 2), y + h + j(8, 2)],
    ];
  };
/** color(r, c, dark): what to paint that square, or null for bare paper. */
const code = (fx, grid, color) => {
  for (let r = 0; r < SIZE; r++)
    for (let c = 0; c < SIZE; c++) {
      const q = color ? color(r, c, grid[r][c]) : grid[r][c] ? INK : null;
      if (q) fx.poly(tile(r, c), q);
    }
};
/** Where the paper is torn: down column 17, out to column 15, off the bottom. */
const at = (c, r) => [X0 + c * M, Y0 + r * M],
  RIP = [
    [22.6, 8.75],
    [21, 9.05],
    [19.6, 8.85],
    [18.2, 9.1],
    [17.05, 8.9],
    [16.85, 10.4],
    [17.1, 11.7],
    [16.9, 13],
    [17.1, 14.4],
    [16.85, 15.7],
    [17.05, 16.8],
    [16, 17.05],
    [15.05, 16.9],
    [14.85, 18.3],
    [15.1, 19.6],
    [14.9, 21],
    [15.1, 22.6],
  ].map(p => at(...p));
const sheet = (l, t, r, b) => [
    [l, t],
    [r, t],
    [r, b],
    [l, b],
  ],
  PAGE = [at(-1.6, -1.6), at(22.6, -1.6), ...RIP, at(-1.6, 22.6)],
  SCRAP = [...RIP, at(22.6, 22.6)],
  EDGE = `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`;
const paper = (fx, P) => fx.poly(P, '#ffffff', EDGE),
  whole = fx => paper(fx, sheet(...at(-1.6, -1.6), ...at(22.6, 22.6)));
const scrap = (fx, u, color) => {
  const c = at(19, 16),
    g = ease(u);
  fx.group(
    `transform="translate(${(g * 8).toFixed(1)} ${(g * 26 + g * g * 10).toFixed(1)}) rotate(${(g * 9).toFixed(1)} ${c[0]} ${c[1]})"`,
    () => {
      paper(fx, SCRAP);
      for (let r = 0; r < SIZE; r++)
        for (let q = 0; q < SIZE; q++) if (TORN(r, q) && GRID[r][q]) fx.poly(tile(r, q), color ? color(r, q) : INK);
    },
  );
};
const inWord = (r, c) => {
    const i = WHERE.get(r * 21 + c);
    return i !== undefined && letterOf(i) >= 0;
  },
  isSpare = (r, c) => {
    const i = WHERE.get(r * 21 + c);
    return i !== undefined && i >= 72;
  };
const beam = (fx, y) =>
  fx
    .line(
      [at(-2.2, 0), at(23.2, 0)].map(p => [p[0], y]),
      INK,
      8,
    )
    .line(
      [at(-2.2, 0), at(23.2, 0)].map(p => [p[0], y]),
      RED,
      4.4,
    );
const hook = (fx, q) => {
  paper(fx, PAGE);
  code(fx, LEFT);
  beam(fx, Y0 + 168 - 176 * Math.cos((q + 0.35) * 2.1));
};
const bubble = (fx, x, y, text, k, d) => {
  if (k <= 0) return;
  const w = 92 * k,
    h = 25 * k,
    P = [
      [x - w, y - h],
      [x + w, y - h],
      [x + w, y + h],
      [x - w, y + h],
    ];
  fx.poly(P, GOLD, EDGE);
  if (k > 0.8) d.note(x, y + 10, text, 32, 'plain');
};
// the dots: two real ones, five spares, all on one line
const DOT = i => [66 + i * 68, 590 - i * 41],
  LOST = [0, 1, 4];

export default {
  still: true,
  title: 'How does a torn QR code still scan?',
  source: 'https://www.qrcode.com/en/about/error_correction.html',
  caption:
    'We tore the whole message off this QR code. It still says HELLO.\n\nA QR code carries spare squares, worked out from the message with math. Think of dots on a line: lose some, and the rest still show you where the line goes. That is error correction. QR codes use Reed-Solomon codes, which do this with curves in a special set of 256 numbers.\n\nThis is a real code, plain text, no link, built at level H: 9 chunks of data and 17 spares, 8 squares each. It can fix 8 bad chunks out of 26. Our tear spoils 7, and the repair here is really computed. A tear across the three big corner squares is a different story, since the phone uses them to find the code.\n\nLevels: L about 7%, M 15%, Q 25%, H 30%. Higher levels need more squares.\n\nWhat is the worst QR code you have seen still work?\n\nSource: DENSO WAVE, the makers of the QR code, and ISO/IEC 18004.',
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How does a torn QR code still scan?',
      show: 'How does a *torn*\nQR code still scan?',
      size: 50,
      hold: 0.2,
    },
    {
      id: 'word',
      say: "This one just says hello. And here's the whole word!",
      show: 'The whole word\nis *right here*',
      hold: 0.5,
    },
    {
      id: 'rip',
      say: 'Now rip a piece right off, and your phone still reads it!',
      show: 'Rip it off.\nStill *works?!*',
      hold: 0.6,
    },
    {
      id: 'dots',
      say: "Here's the trick. Two dots make a line, so you can add spare dots along it.",
      show: 'Add\n*spare dots*',
      hold: 0.3,
    },
    {
      id: 'lose',
      say: 'Now you can lose a few, even the real ones, and the line is still there!',
      show: 'Lose some. The\n*line stays*',
      hold: 0.9,
    },
    {
      id: 'fix',
      say: 'These blue squares are the spare dots. Watch them rebuild the word!',
      show: 'The spares\n*rebuild* it',
      hold: 2.4,
    },
    {
      id: 'name',
      say: "That's called error correction. Just don't lose the three big corners.",
      name: ['error correction', 0.34],
      show: 'Keep the\n*big corners*',
      hold: 0.4,
    },
    {
      id: 'use',
      say: 'If you print one for outside, pick level H. It survives about thirty percent damage.',
      show: 'Outside?\nPick *level H*',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'word') {
      const n = b.len * 0.42,
        on = i => clamp((T - n - i * 0.3) / 0.25);
      whole(fx);
      code(fx, GRID, (r, c, v) => {
        const i = WHERE.get(r * 21 + c),
          l = i === undefined ? -1 : letterOf(i),
          g = l < 0 ? 0 : on(l);
        if (l >= 0 && g > 0) return v ? mix(INK, '#e09a00', g) : mix('#ffffff', '#ffe9ad', g);
        return v ? mix(INK, '#c9c4b8', clamp((T - n) / 0.4)) : null;
      });
      [...TEXT].forEach((c, i) => {
        if (on(i) > 0.3) d.note(150 + i * 60, 696, c, 46, '*');
      });
    }
    if (b.id === 'rip') {
      const s = 0.5,
        u = clamp((T - s) / 0.8),
        word = (r, c) => (inWord(r, c) ? '#e09a00' : INK),
        read = T - b.len * 0.5;
      paper(fx, u > 0 ? PAGE : sheet(...at(-1.6, -1.6), ...at(22.6, 22.6)));
      code(fx, u > 0 ? LEFT : GRID, (r, c, v) => (v ? word(r, c) : null));
      if (u > 0) fx.fade(1 - clamp((T - s - 1) / 0.4), () => scrap(fx, u, word));
      if (u > 0 && u < 0.25)
        for (let i = 0; i < 6; i++)
          fx.line(
            [
              [RIP[4][0] - 4, RIP[4][1] + i * 22],
              [RIP[4][0] - 20, RIP[4][1] + i * 22 - 8],
            ],
            INK,
            3,
          );
      if (read > 0) {
        const y = clamp(read / 0.8);
        if (y < 1) beam(fx, lerp(Y0 - 10, Y0 + 346, ease(y)));
        bubble(fx, 270, 686, SAYS, pop((read - 0.8) / 0.25), d);
      }
    }
    if (b.id === 'dots' || b.id === 'lose') {
      const lose = b.id === 'lose',
        h = b.len,
        k = i => (lose ? 1 : pop((T - (i < 2 ? 0.9 + i * 0.3 : h * 0.62 + (i - 2) * 0.16)) / 0.25)),
        gone = i => (lose && LOST.includes(i) ? clamp((T - 0.4 - LOST.indexOf(i) * 0.3) / 0.25) : 0),
        back = lose ? clamp((T - h * 0.72) / 0.4) : 0,
        far = lose ? 1 : clamp((T - h * 0.36) / 0.6),
        a = DOT(-0.4),
        z = DOT(6.4),
        P = [a, [lerp(a[0], z[0], far), lerp(a[1], z[1], far)]];
      const lineA = lose ? 1 - clamp((T - 0.3) / 0.3) + clamp((T - h * 0.52) / 0.3) : 1;
      if (far > 0 && lineA > 0) fx.fade(clamp(lineA), () => fx.pen(P, INK, 4.5, 3, 1, 0.5));
      for (let i = 0; i < 7; i++) {
        const p = DOT(i),
          g = gone(i),
          re = LOST.includes(i) ? pop(back) : 0,
          r = 19 * Math.min(1, k(i));
        if (r < 1) continue;
        if (g < 1) fx.fade(1 - g, () => fx.ball(p[0], p[1] + g * 30, r, i < 2 ? GOLD : BLUE, 3 + i));
        if (g >= 1) {
          for (let q = 0; q < 10; q++) {
            const w = (q / 10) * 6.2832;
            fx.line(
              [
                [p[0] + Math.cos(w) * 19, p[1] + Math.sin(w) * 19],
                [p[0] + Math.cos(w + 0.35) * 19, p[1] + Math.sin(w + 0.35) * 19],
              ],
              RED,
              3,
            );
          }
          if (re > 0.1) fx.ball(...p, 19 * re, i < 2 ? GOLD : BLUE, 3 + i);
        }
      }
      if (!lose && T > 1.5) d.note(150, 662, 'the message', 28);
      if (!lose && T > h * 0.7) d.note(352, 338, 'spares', 28);
      if (lose)
        d.note(
          270,
          690,
          back > 0.5 ? 'all back!' : `${LOST.filter(i => gone(i) >= 1).length} lost`,
          30,
          back > 0.5 ? '*' : undefined,
        );
      if (back > 0.1)
        for (const i of LOST) fx.shine(...DOT(i), 26, i < 2 ? '#e09a00' : BLUE, T, { n: 10, long: 0.4, a: back });
    }
    if (b.id === 'fix') {
      const k = ease((T - 0.4) / 0.6),
        s = b.len * 0.5,
        step = (b.len - s - 1.2) / 7,
        on = i => clamp((T - s - i * step) / 0.22),
        full = on(6) >= 1;
      paper(fx, PAGE);
      if (full) fx.fade(clamp((T - s - 6 * step - 0.3) / 0.3), () => whole(fx));
      for (let i = 0; i < 1; i++)
        code(fx, LEFT, (r, c, v) =>
          TORN(r, c)
            ? null
            : isSpare(r, c)
              ? v
                ? mix(INK, '#2f7fc4', k)
                : mix('#ffffff', '#d5eafa', k)
              : v
                ? INK
                : null,
        );
      for (const [r, c] of WAY) {
        if (!TORN(r, c)) continue;
        const i = WHERE.get(r * 21 + c),
          q = on(i >> 3),
          p = tile(r, c, 0.3);
        if (q <= 0) fx.dot((p[0][0] + p[2][0]) / 2, (p[0][1] + p[2][1]) / 2, 1.8, RED);
        else fx.poly(tile(r, c, Math.min(1, pop(q))), BACK[r][c] ? '#e09a00' : '#ffe9ad');
      }
      const now = Math.floor((T - s) / step);
      if (T > s && now < 7) {
        const cells = WAY.slice(now * 8, now * 8 + 8),
          e = cells.reduce((q, [r, c]) => [q[0] + (c + 0.5) / 8, q[1] + (r + 0.5) / 8], [0, 0]),
          p = at(...e);
        for (const [c, r] of [
          [10.5, 2.5],
          [10.5, 10.5],
          [3, 10.5],
          [11, 18],
        ]) {
          const a = at(c, r),
            l = Math.hypot(p[0] - a[0], p[1] - a[1]),
            n = Math.floor(l / 16);
          for (let j = 1; j < n; j++)
            fx.line(
              [
                [lerp(a[0], p[0], j / n), lerp(a[1], p[1], j / n)],
                [lerp(a[0], p[0], (j + 0.5) / n), lerp(a[1], p[1], (j + 0.5) / n)],
              ],
              INK,
              3,
            );
        }
      }
      [...SAYS].forEach((c, i) => {
        if (on(Math.floor((12 + i * 8 + 7) / 8)) >= 1) d.note(150 + i * 60, 696, c, 46, '*');
      });
    }
    if (b.id === 'name') {
      const y = 18,
        g = clamp((T - b.len * 0.55) / 0.3);
      fx.group(`transform="translate(${(270 * 0.12).toFixed(1)} ${(484 * 0.12 + y).toFixed(1)}) scale(.88)"`, () => {
        whole(fx);
        code(fx, BACK, (r, c, v) =>
          v ? mix(INK, '#c9c4b8', g * ((r < 7 && (c < 7 || c > 13)) || (r > 13 && c < 7) ? 0 : 1)) : null,
        );
        if (g > 0)
          for (const [r, c] of [
            [3.5, 3.5],
            [3.5, 17.5],
            [17.5, 3.5],
          ]) {
            const p = at(c, r);
            fx.pen(circle(...p, 78 * lerp(1.25, 1, pop(g)), 30), RED, 5, 4, g, 1.2, true);
          }
      });
    }
    if (b.id === 'use') {
      const rows = [
        ['L', 7],
        ['M', 15],
        ['Q', 25],
        ['H', 30],
      ];
      rows.forEach(([n, p], i) => {
        const k = ease((T - 0.3 - i * 0.35) / 0.5),
          y = 312 + i * 96,
          hot = i === 3 && T > b.len * 0.36,
          l = 112,
          w = ((330 * p) / 30) * k;
        if (k <= 0) return;
        fx.poly(sheet(l, y - 24, l + Math.max(4, w), y + 24), hot ? GOLD : '#cfd5de', EDGE);
        d.note(72, y + 14, n, 46, hot ? '*' : undefined);
        if (k >= 1) d.note(p < 10 ? l + w + 42 : l + w - 44, y + 11, `${p}%`, 32, p < 10 ? undefined : 'plain');
      });
      d.note(270, 692, 'how much damage it can fix', 27);
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.4);
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts')) {
  console.log(
    'mask',
    MASK,
    'says',
    SAYS,
    '| read before repair:',
    JSON.stringify(said(READ)),
    '| wrong chunks',
    WRONG.join(),
    '| same as the original:',
    JSON.stringify(FIXEDUP) === JSON.stringify(CODE),
  );
  let ok = 0,
    no = 0;
  for (let k = 0; k < 400; k++) {
    const n = k % 2 ? 8 : 9,
      bad = [...CODE],
      P = [...Array(26).keys()].sort((a, b) => noise(a * 7.3 + k, 5) - noise(b * 7.3 + k, 5)).slice(0, n);
    for (const i of P) bad[i] ^= 1 + ((i * 37 + k) % 255);
    const r = repair(bad),
      good = r && r.join() === CODE.join();
    if (n === 8 && good) ok++;
    if (n === 9 && !good) no++;
  }
  console.log('8 random bad chunks fixed', ok, 'of 200; 9 bad chunks not fixed', no, 'of 200');
  console.log(GRID.map(r => r.map(v => (v ? '##' : '  ')).join('')).join('\n'));
}
