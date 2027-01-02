// One neuron sorting mail. score = a·links + c·shouts + bias, and it says junk when the score is over 0. The line, the shading and every count come from that sum.
const JUNK = [
    [4, 3],
    [5.5, 1],
    [3, 4.5],
    [5, 4],
    [6, 2.4],
  ],
  GOOD = [
    [0.6, 1],
    [1, 2.8],
    [2.2, 0.7],
    [1.6, 1.8],
    [0.5, 4],
  ];
const score = (v, [x, y]) => v.a * x + v.c * y + v.b,
  right = v => JUNK.filter(p => score(v, p) > 0).length + GOOD.filter(p => score(v, p) <= 0).length,
  soft = s => 1 / (1 + Math.exp(-s));
const one = n => String(Math.round(n * 10) / 10).replace('-', '−'),
  sum = v => `score = ${one(v.a)} · links + ${one(v.c)} · shouts ${v.b < 0 ? '−' : '+'} ${one(Math.abs(v.b))}`;
const W = 7,
  H = 5,
  U = 78,
  X0 = 100,
  Y0 = 440,
  P = ([x, y]) => [X0 + x * U, Y0 - y * U];
/** The part of the plane where the score is over 0: the rectangle, cut by the line. */
const side = v => {
  const C = [
      [0, 0],
      [W, 0],
      [W, H],
      [0, H],
    ],
    out = [];
  C.forEach((p, i) => {
    const q = C[(i + 1) % 4],
      s = score(v, p),
      t = score(v, q);
    if (s > 0) out.push(p);
    if (s > 0 !== t > 0) {
      const u = s / (s - t);
      out.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]);
    }
  });
  return out;
};
const edge = v => side(v).filter(p => Math.abs(score(v, p)) < 1e-6);
const plane = k => {
  k.line([P([0, H]), P([0, 0]), P([W, 0])], { width: 2.5 });
  k.text(P([W / 2, 0])[0], Y0 + 12, 'links in the mail', { size: 24, align: 'center' });
  k.text(X0 - 40, 12, 'SHOUTED words', { size: 24 });
};
const dots = (k, v) => {
  for (const [L, j] of [
    [JUNK, 1],
    [GOOD, 0],
  ])
    for (const p of L) {
      const [x, y] = P(p),
        c = k.pen[j ? 'red' : 'blue'],
        bad = v && score(v, p) > 0 !== !!j;
      if (j)
        k.poly(
          [
            [x, y - 15],
            [x + 15, y + 12],
            [x - 15, y + 12],
          ],
          { fill: c[1], stroke: c[0], width: 3 },
        );
      else k.circle(x, y, 13, { fill: c[1], stroke: c[0], width: 3 });
      if (bad) k.circle(x, y, 25, { fill: 'transparent', stroke: k.c.ink, width: 2, roughness: 1.4 });
    }
};
const cut = (k, v) => {
  const S = side(v),
    E = edge(v);
  if (S.length > 2) k.poly(S.map(P), { fill: k.pen.violet[1], stroke: null });
  if (E.length > 1) k.line([E[0], E.at(-1)].map(P), { color: k.pen.violet[0], width: 5, roughness: 0.4 });
};
const key = k => {
  k.poly(
    [
      [722, 78],
      [737, 105],
      [707, 105],
    ],
    { fill: k.pen.red[1], stroke: k.pen.red[0], width: 3 },
  );
  k.text(752, 78, 'junk', { size: 26, color: k.pen.red[0] });
  k.circle(722, 134, 13, { fill: k.pen.blue[1], stroke: k.pen.blue[0], width: 3 });
  k.text(752, 118, 'real mail', { size: 26, color: k.pen.blue[0] });
  k.text(700, 440, 'Made-up mails', { size: 20, color: k.c.mute });
};
const says = k => k.text(702, 172, 'shaded: the neuron\nsays “junk”', { size: 24, color: k.pen.violet[0] }),
  count = (k, v) => {
    k.text(702, 262, `${right(v)} of 10`, { size: 48, color: k.pen[right(v) === 10 ? 'green' : 'violet'][0] });
    k.text(702, 326, right(v) === 10 ? 'all sorted' : 'circled: wrong side', { size: 24, color: k.c.mute });
  };
/** The neuron as a picture: inputs, weights on the wires, the bias, and the sum. */
const cell =
  (v, [x, y], ends = true) =>
  k => {
    const pen = k.pen;
    for (const [n, val, w, Y] of [
      ['links', x, v.a, 130],
      ['shouts', y, v.c, 340],
    ]) {
      k.line(
        [
          [250, Y],
          [500, 235],
        ],
        { width: 2 + Math.abs(w) * 2, color: pen.violet[0] },
      );
      k.circle(210, Y, 42, { fill: pen.blue[1], stroke: pen.blue[0] });
      k.text(210, Y - 19, one(val), { size: 32, align: 'center' });
      k.text(210, Y + 48, n, { size: 24, align: 'center', color: k.c.mute });
      k.text(368, Y < 235 ? 128 : 304, `× ${one(w)}`, { size: 30, align: 'center', color: pen.violet[0] });
    }
    k.circle(560, 235, 66, { fill: pen.yellow[1], stroke: pen.yellow[0], width: 3 });
    k.text(560, 390, `bias ${one(v.b)}`, { size: 30, align: 'center', color: pen.green[0] });
    k.freeArrow(
      [
        [560, 384],
        [560, 306],
      ],
      { color: pen.green[0], width: 3 },
    );
    if (ends) {
      const s = score(v, [x, y]);
      k.text(560, 212, one(s), { size: 38, align: 'center' });
      k.freeArrow(
        [
          [632, 235],
          [730, 235],
        ],
        { width: 3 },
      );
      k.text(746, 214, !s ? 'on the line' : s > 0 ? 'junk' : 'real mail', {
        size: 34,
        color: pen[!s ? 'violet' : s > 0 ? 'red' : 'blue'][0],
      });
    } else k.text(560, 206, '?', { size: 46, align: 'center' });
  };
const V = (a, c, b) => ({ a, c, b }),
  board = v => k => {
    cut(k, v);
    plane(k);
    dots(k, v);
    key(k);
    says(k);
  };

export default {
  title: 'What one neuron can do',
  keep: 'A neuron multiplies, adds and checks the sum. On a map of its inputs, that is one straight line.',
  scenes: [
    {
      name: 'puzzle',
      title: 'Sorting mail',
      build(s) {
        s.vars(V(1, 0, -2));
        s.part('cut', cut);
        s.part('plane', plane);
        s.part('dots', (k, v) => dots(k, v.on ? v : null));
        s.part('key', key);
        s.part('says', says);
        s.part('count', count);
        s.vars({ on: 0 });
        s.say('Ten mails. How many links, and how many SHOUTED words?');
        s.draw('plane');
        s.draw('dots', { dur: 1.2 });
        s.draw('key', { dur: 0.7 });
        s.say('One neuron splits them. It looks only at links so far, and gets one wrong.');
        s.draw('cut', { dur: 1 });
        s.to({ on: 1 }, { dur: 0 });
        s.draw('says', { dur: 0.6 });
        s.draw('count', { dur: 0.6 });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'Now SHOUTED words start to count too. What will the line do?',
          options: [
            { t: 'Slide sideways, still upright' },
            { t: 'Tilt, but stay straight', ok: true },
            { t: 'Bend around the red ones' },
          ],
        });
        s.say(
          v => (v.guess === 1 ? 'Yes, it tilts. ' : 'It tilts. ') + 'One neuron can only ever draw a straight line.',
        );
        s.to({ c: 1 }, { dur: 2.6 });
        s.wait(0.4);
      },
    },
    {
      name: 'sum',
      title: 'Inside it',
      build(s) {
        s.part('ask', cell(V(1, 1, -5), [4, 3], false));
        s.part('sum', cell(V(1, 1, -5), [4, 3]));
        s.part('work', k => k.text(480, 462, '4 · 1  +  3 · 1  −  5  =  2', { size: 32, align: 'center' }));
        s.say('This mail has 4 links and 3 shouts. Each gets multiplied by its *weight*.');
        s.draw('ask', { dur: 1.6 });
        s.say('Add them up, then add the *bias*. Over 0 means junk.');
        s.show('sum');
        s.hide('ask', { dur: 0.1 });
        s.draw('work', { dur: 1 });
        s.ask({
          id: 'n',
          kind: 'number',
          ask: 'Same weights and bias. A mail with 1 link and 2 shouts: what is its score?',
          answer: -2,
          near: {
            3: 'That is the sum before the bias. Now add −5.',
            2: 'Right size. But 3 take away 5 is under 0.',
            8: 'The bias is −5, so it pulls the score down.',
            '-3': 'Count again: 1 times 1, plus 2 times 1.',
          },
          hint: '1 · 1 + 2 · 1, then the bias.',
          why: '$1+2-5=-2$. Under 0, so it’s real mail.',
        });
      },
    },
    {
      name: 'bias',
      title: 'What the bias does',
      build(s) {
        s.vars(V(1, 1, -2));
        s.part('cut', cut);
        s.part('plane', plane);
        s.part('dots', (k, v) => dots(k, v));
        s.part('key', key);
        s.part('count', count);
        for (const n of ['cut', 'plane', 'dots', 'key', 'count']) s.show(n, { dur: 0.1 });
        s.say('Too eager: real mail gets called junk.');
        s.wait(0.3);
        s.ask({
          id: 'g',
          kind: 'pick',
          predict: true,
          ask: 'Make the bias more negative and leave the weights alone. What will the line do?',
          options: [
            { t: 'Turn around the bottom corner' },
            { t: 'Slide, with the same tilt', ok: true },
            { t: 'Stay, but get stricter' },
          ],
        });
        s.say(v => (v.g === 1 ? 'Right. ' : '') + 'It slides. The bias says how much proof the neuron wants.');
        s.to({ b: -5.3 }, { dur: 2.4 });
        s.wait(0.4);
      },
    },
    {
      name: 'turn',
      title: 'Your turn',
      build(s) {
        s.vars(V(-0.5, 1, -1));
        s.part('cut', cut);
        s.part('plane', plane);
        s.part('dots', (k, v) => dots(k, v));
        s.part('key', key);
        s.part('says', says);
        s.part('count', count);
        for (const n of ['cut', 'plane', 'dots', 'key', 'says', 'count']) s.show(n, { dur: 0.1 });
        s.ask({
          id: 'fit',
          kind: 'slide',
          ask: 'Turn the three knobs until all ten mails are on the right side.',
          sliders: [
            { of: 'a', min: -2, max: 2, step: 0.1, label: 'links' },
            { of: 'c', min: -2, max: 2, step: 0.1, label: 'shouts' },
            { of: 'b', min: -8, max: 2, step: 0.1, label: 'bias' },
          ],
          demo: V(1, 1, -5.3),
          goal: v =>
            right(v) === 10 ||
            `${sum(v)}. ${v.a <= 0 ? 'More links should mean more junk.' : v.c <= 0 ? 'More shouting should mean more junk.' : GOOD.some(p => score(v, p) > 0) ? 'Too eager: lower the bias.' : 'Too strict: raise the bias.'}`,
          done: v => `${sum(v)}. All ten. Other settings work too.`,
        });
        s.say('You just trained a neuron by hand. Gradient descent turns the knobs for you.');
        s.wait(0.4);
      },
    },
    {
      name: 'sure',
      title: 'How sure is it?',
      build(s) {
        s.vars({ m: 1 });
        const f = (x, y, m) => 2.6 * soft(m * (x + y - 5.3));
        s.world({
          yaw: -38,
          pitch: 34,
          zoom: 1.1,
          room: [40, 20, 700, 500],
          states: [{ m: 1 }, { m: 3 }],
          things: {
            hill: (w, v) =>
              w.surface((x, y) => f(x, y, v.m), {
                x: [0, 7],
                y: [0, 5],
                n: 20,
                color: (x, y, z) => w.k.pen[z > 1.3 ? 'red' : 'blue'][1],
              }),
            line: w => w.line([0.3, 5, 1.34], [5.3, 0, 1.34], { color: w.k.pen.violet[0], width: 6, hidden: 'show' }),
          },
        });
        s.part('note', (k, v) => {
          k.text(745, 120, 'height = how sure\nit is of junk', { size: 24 });
          k.text(745, 210, 'top: 100%\nline: 50%\nfloor: 0%', { size: 24, color: k.c.mute });
          k.text(745, 330, `all three\nnumbers × ${one(v.m)}`, { size: 26, color: k.pen.violet[0] });
        });
        s.say('Real neurons don’t snap from no to yes. The score is squashed into a slope.');
        s.draw('hill', { dur: 1.4 });
        s.draw('line', { dur: 0.6 });
        s.draw('note', { dur: 1 });
        s.ask({
          id: 'g',
          kind: 'pick',
          predict: true,
          ask: 'Make both weights and the bias 3 times bigger. What happens to the 50% line?',
          options: [
            { t: 'It moves 3 times further out' },
            { t: 'It stays, the slope gets steep', ok: true },
            { t: 'It tilts toward the bigger one' },
          ],
        });
        s.say(v => (v.g === 1 ? 'Exactly. ' : '') + 'Same line, steeper cliff: 3 times 0 is still 0.');
        s.to({ m: 3 }, { dur: 2.6 });
        s.wait(0.4);
      },
    },
  ],
  followups: [
    {
      show: k => {
        k.line(
          [
            [260, 60],
            [260, 430],
            [700, 430],
          ],
          { width: 2.5 },
        );
        for (const [x, y, j] of [
          [330, 370, 0],
          [620, 370, 1],
          [330, 120, 1],
          [620, 120, 0],
        ])
          j
            ? k.poly(
                [
                  [x, y - 24],
                  [x + 24, y + 19],
                  [x - 24, y + 19],
                ],
                { fill: k.pen.red[1], stroke: k.pen.red[0], width: 3 },
              )
            : k.circle(x, y, 22, { fill: k.pen.blue[1], stroke: k.pen.blue[0], width: 3 });
      },
      reveal: k => {
        k.line(
          [
            [270, 235],
            [500, 440],
          ],
          { color: k.pen.violet[0], width: 5 },
        );
        k.line(
          [
            [440, 50],
            [690, 262],
          ],
          { color: k.pen.violet[0], width: 5 },
        );
        k.text(730, 220, 'two lines,\nso two neurons\nand one more\nto join them', {
          size: 24,
          color: k.pen.violet[0],
        });
      },
      ask: 'Red in two opposite corners, blue in the other two. Can one neuron split them?',
      back: 'puzzle',
      options: [
        {
          t: 'Yes, with the right weights',
          why: 'Try to lay one ruler between them. Every line leaves some dot on the wrong side.',
        },
        {
          t: 'Yes, but it needs a big bias',
          why: 'The bias only slides the line. A straight line fails here wherever it is.',
        },
        {
          t: 'No, it takes more neurons',
          ok: true,
          why: 'Right. This needs two lines. That is why networks have layers.',
        },
      ],
    },
  ],
  quiz: [
    {
      show: board(V(1, 1, -2.5)),
      ask: 'It calls real mail junk. Which change helps the most?',
      back: 'bias',
      options: [
        { t: 'Raise the bias', why: 'That makes every score higher, so even more mail is called junk.' },
        { t: 'Lower the bias', ok: true, why: 'Yes. Every score drops, so the line slides toward the junk.' },
        { t: 'Double all three', why: 'The line stays where it is. It would only be more sure of its mistakes.' },
      ],
    },
    {
      show: board(V(0, 1, -2)),
      ask: 'The line lies flat. What does that say about the weights?',
      back: 'puzzle',
      options: [
        { t: 'The links weight is 0', ok: true, why: 'Yes. Moving right adds links, and the answer never changes.' },
        { t: 'The shouts weight is 0', why: 'Then moving up would change nothing. Here it changes the answer.' },
        { t: 'The bias must be 0', why: 'With a bias of 0 the line would go through the corner.' },
      ],
    },
    {
      show: cell(V(2, -1, 1), [1, 4], false),
      reveal: cell(V(2, -1, 1), [1, 4]),
      ask: 'What does this neuron say?',
      back: 'sum',
      options: [
        { t: 'Junk, with a score of 7', why: 'The second weight is negative, so 4 shouts take 4 away.' },
        { t: 'Real mail, with a score of −1', ok: true, why: 'Yes. 2 − 4 + 1 is −1, and that is under 0.' },
        { t: 'Real mail, with a score of −2', why: 'So close. That is before you add the bias of 1.' },
      ],
    },
  ],
  practice: [
    {
      show: cell(V(2, 1, -3), [3, 1], false),
      reveal: cell(V(2, 1, -3), [3, 1]),
      ask: 'What is the score?',
      answer: 4,
      near: {
        7: 'Now add the bias, −3.',
        10: 'The bias is −3, so take 3 away.',
        1: 'Multiply 3 links by their weight, 2.',
      },
      hint: '3 · 2 first.',
      why: '$3\\cdot2+1\\cdot1-3=4$. Junk.',
    },
    {
      show: cell(V(1, 2, -6), [2, 2], false),
      reveal: cell(V(1, 2, -6), [2, 2]),
      ask: 'What is the score? And where on the map is this mail?',
      answer: 0,
      near: {
        6: 'Now add the bias, −6.',
        12: 'The bias is negative. Take 6 away.',
        '-2': 'Shouts have weight 2: 2 · 2 is 4.',
      },
      hint: '2 · 1 + 2 · 2, then the bias.',
      why: '$2+4-6=0$: exactly on the line, where the answer flips.',
    },
    {
      show: k => {
        k.text(480, 130, '1 · links + 1 · shouts + bias', { size: 38, align: 'center', color: k.pen.violet[0] });
        k.text(480, 230, '3 links and 3 shouts sit right on the line.', { size: 30, align: 'center' });
      },
      ask: 'What is the bias?',
      answer: -6,
      near: {
        6: 'Right size. The sum has to come back down to 0.',
        0: 'Then the score would be 6, far inside junk.',
        '-3': 'Both inputs count: 3 and 3.',
      },
      hint: 'On the line the score is 0.',
      why: '$3+3+b=0$, so $b=-6$.',
    },
  ],
  recap:
    'A neuron multiplies each input by its [weight|bias: The bias is added at the end. It multiplies nothing.|score: The score is what comes out.], adds the [bias|line: The line is what you see on the map, not a number to add.], and checks if the sum is over 0. On a map of its inputs, that is a [straight line|smooth curve: Only a layer of many neurons can bend around the dots.|circle: It never closes around a group. It only cuts the map in two.].',
  next: ['Turn the picture in How sure is it? and look along the cliff.', 'Ask: “How do two neurons make a corner?”'],
  summary(d) {
    d.setup({
      message:
        'One neuron: multiply by weights, add the bias, check if the sum is over 0. That is one straight line on a map of the inputs.',
      rules: { maxColors: 14 },
    });
    d.title('Multiply, add, check: one straight line', 40, 24);
    const mini = (x, v, t, u) => {
      const k = 0.42,
        Q = p => [x + p[0] * U * k * 0.92, 330 - p[1] * U * k];
      d.poly(side(v).map(Q), { fill: d.pen.violet[1], stroke: null });
      const E = edge(v);
      d.line([E[0], E.at(-1)].map(Q), { color: d.pen.violet[0], width: 4 });
      d.line([Q([0, H]), Q([0, 0]), Q([W, 0])], { width: 2 });
      for (const p of JUNK) {
        const [a, b] = Q(p);
        d.poly(
          [
            [a, b - 8],
            [a + 8, b + 6],
            [a - 8, b + 6],
          ],
          { fill: d.pen.red[1], stroke: d.pen.red[0] },
        );
      }
      for (const p of GOOD) d.circle(...Q(p), 7, { fill: d.pen.blue[1], stroke: d.pen.blue[0] });
      d.text(x + 105, 346, t, { size: 26, align: 'center', color: d.pen.violet[0] });
      d.text(x + 105, 382, u, { size: 20, align: 'center', color: d.c.mute });
    };
    mini(60, V(1, 0, -2), 'links only', 'an upright line');
    mini(370, V(1, 1, -2.5), 'a weight tilts it', 'both inputs count');
    mini(680, V(1, 1, -5.3), 'the bias slides it', '10 of 10');
    d.text(480, 440, 'score = weight · links + weight · shouts + bias', { size: 26, align: 'center' });
  },
};
