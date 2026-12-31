// How attention works. Toy numbers, real formula: share = softmax(q·k / √2), new vector = Σ share · value.
const D = Math.PI / 180,
  at = (len, deg) => [len * Math.cos(deg * D), len * Math.sin(deg * D)];
const N = 6,
  IT = 3,
  last = v => (v.h < 0.5 ? 'hot' : 'clumsy'),
  word = (i, v) => ['Robot', 'drops', 'cup', 'it', 'was', last(v)][i];
// Keys: what each word offers. Queries: what each word looks for. Queries that depend on the last word swing from b to c as h goes 0 to 1.
const K = [at(2.3, 20), at(1.9, 160), at(2.3, 95), at(1.1, 235), at(1.1, 200), at(1.9, 310)];
const Q = [
  [2.2, 150],
  [2.2, 58],
  [2.2, 172],
  [2.4, 104, 12],
  [2.2, 300],
  [2.4, 88, 28],
];
const query = (i, v) => {
  const [r, b, c = b] = Q[i];
  return at(r, b + (c - b) * v.h);
};
const softmax = s => {
  const e = s.map(Math.exp),
    t = e.reduce((a, b) => a + b);
  return e.map(x => x / t);
};
const shares = (i, v) =>
  softmax(
    K.map(k => {
      const q = query(i, v);
      return (q[0] * k[0] + q[1] * k[1]) / Math.SQRT2;
    }),
  );
const who = v => Math.max(0, Math.min(N - 1, Math.round(v.who)));
// Place: x = the word looked at, y = the word that looks, z = its share of attention.
const X = i => (i - 2.5) * 1.25,
  H = 2.6,
  Y = (i, v) => 1.2 + v.g * i * 1.05,
  top = 4.1;
const pct = x => Math.round(x * 100) + '%';
const row = (w, v, i, hot, f = 1) =>
  shares(i, v)
    .map(s => s * f)
    .forEach(
      (s, j) =>
        (hot || s > 0.03) &&
        w.box([X(j), Y(i, v), Math.max(0.03, s * H) / 2], [0.62, 0.5, Math.max(0.03, s * H)], {
          fill: hot ? w.k.pen.yellow[1] : w.k.pen.gray[1],
        }),
    );
const best = (i, v) =>
  shares(i, v)
    .map((s, j) => [s, word(j, v)])
    .sort((a, b) => b[0] - a[0]);

export default {
  kind: 'explain',
  title: 'How attention works in a transformer',
  keep: 'Every word scores all the words against its question, then takes in a blend of the best matches.',
  vars: { h: 0, who: IT, g: 0 },
  view: { yaw: -12, pitch: 22, zoom: 1.45 },
  room: [20, 30, 640, 500],
  world: {
    words: (w, v) => {
      for (let i = 0; i < N; i++) {
        w.box([X(i), 0, 0.06], [1.05, 0.7, 0.12], { fill: w.k.pen.blue[1] });
        w.label(word(i, v), [X(i), -0.45, 0], { off: [0, 20], color: i === IT ? w.k.pen.violet[0] : w.k.pen.blue[0] });
      }
    },
    bars: (w, v) => {
      const i = who(v),
        s = shares(i, v);
      row(w, v, i, true);
      s.forEach(
        (x, j) => x > 0.08 && w.label(pct(x), [X(j), Y(i, v), x * H], { off: [0, -22], color: w.k.pen.yellow[0] }),
      );
    },
    blend: (w, v) => {
      const s = shares(IT, v),
        y = Y(IT, v);
      s.forEach(
        (x, j) =>
          x > 0.03 && w.line([X(j), y, x * H], [X(IT), y, top - 0.1], { color: w.k.pen.green[0], width: 1 + 7 * x }),
      );
      w.box([X(IT), y, top], [1.3, 0.7, 0.2], { fill: w.k.pen.green[1] });
      w.label('blend for “it”', [X(IT), y, top + 0.1], { off: [0, -30], color: w.k.pen.green[0] });
    },
    grid: (w, v) => {
      if (v.g < 0.03) return;
      for (let i = 0; i < N; i++) {
        if (i !== who(v)) row(w, v, i, false, v.g);
        w.label(word(i, v), [X(0) - 1.4, Y(i, v), 0], {
          off: [-14, -6],
          size: 20,
          color: i === who(v) ? w.k.pen.violet[0] : w.k.c.mute,
        });
      }
    },
  },
  flat: {
    match(k, v) {
      const x = 800,
        y = 204,
        S = 42,
        i = who(v),
        q = query(Math.min(i, N - 1), v);
      k.text(x, 42, 'Query and keys', { align: 'center', size: 22 });
      K.forEach((p, j) => {
        k.freeArrow(
          [
            [x, y],
            [x + p[0] * S, y - p[1] * S],
          ],
          { color: k.pen.blue[0], width: 1.5 },
        );
        const r = Math.hypot(...p),
          e = (r * S + 18 + (16 * Math.abs(p[0])) / r) / r;
        k.text(x + p[0] * e, y - p[1] * e - 10, word(j, v), { align: 'center', size: 18, color: k.pen.blue[0] });
      });
      k.freeArrow(
        [
          [x, y],
          [x + q[0] * S * 0.75, y - q[1] * S * 0.75],
        ],
        { color: k.pen.violet[0], width: 4 },
      );
      k.text(x, 326, `What “${word(i, v)}” is looking for`, { align: 'center', size: 20, color: k.pen.violet[0] });
    },
    rule: k => {
      k.text(800, 360, 'share = softmax(query · key / √d)', { align: 'center', size: 18, color: k.pen.yellow[0] });
    },
    note: k => k.text(800, 402, 'Toy numbers. Real ones are longer.', { align: 'center', size: 18, color: k.c.mute }),
    whole: k =>
      k.text(
        800,
        446,
        'An earlier layer already told “it”\nthe last word. (Chat models only\nlook back, never ahead.)',
        { align: 'center', size: 18, color: k.c.mute },
      ),
  },
  steps: [
    { say: 'What does “it” mean here: the robot, or the cup?', draw: 'words' },
    { say: '“it” asks a question, its *query*. Every word wears a label, its *key*.', draw: ['match', 'note'] },
    { say: 'The closer the match, the bigger that word’s share of attention.', draw: ['bars', 'rule'] },
    { say: 'Each word hands over its *value*, sized by its share. “it” takes in mostly *cup*.', draw: 'blend' },
    {
      guess: {
        ask: 'Change the last word from hot to clumsy. Where will “it” look now?',
        options: [{ t: 'Mostly at Robot', ok: true }, { t: 'Still mostly at cup' }, { t: 'Mostly at clumsy itself' }],
      },
      say: 'End with *clumsy* instead: the query turns, and *Robot* wins.',
      draw: 'whole',
      to: { h: 1 },
      dur: 3,
    },
    {
      say: 'Every word does this at the same time. One row each.',
      hide: 'blend',
      draw: 'grid',
      to: { g: 1, h: 0 },
      look: { yaw: -30, pitch: 42, zoom: 1.12 },
      dur: 2.5,
    },
  ],
  play: [
    {
      of: 'who',
      min: 0,
      max: 5,
      step: 1,
      label: 'Who is looking',
      show: x => ['Robot', 'drops', 'cup', 'it', 'was', 'last word'][Math.round(x)],
    },
    {
      of: 'h',
      min: 0,
      max: 1,
      step: 0.01,
      label: 'Last word',
      show: x => (x < 0.02 ? 'hot' : x > 0.98 ? 'clumsy' : 'in between'),
    },
  ],
  live: v => {
    const [a, b] = best(who(v), v);
    return `“${word(who(v), v)}” looks most at ${a[1]} (${pct(a[0])}), then ${b[1]} (${pct(b[0])}).`;
  },
  check: [
    {
      ask: 'One key fits the query far better. What fills the blend?',
      hint: 'The better the match, the bigger the share.',
      options: [
        {
          t: 'Mostly the value of that word',
          ok: true,
          why: 'Yes. A better match gives a bigger share, and the share decides how much of its value goes in.',
        },
        {
          t: 'About the same from every word',
          why: 'That happens when all keys match equally well. Here one matches far better.',
        },
        {
          t: 'A copy of the key of that word',
          why: 'The key is only the label that gets matched. What is handed over is the value.',
        },
      ],
    },
  ],
};
