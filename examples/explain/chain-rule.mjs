// The chain rule, twice. Gears: 24 teeth drive 12 (×2), and on the same shaft 24 drive 8 (×3), so one turn in gives 6 out.
// A walk: after t hours the walker has gone s = t² km, and the hill is h = 400 - 60(s - 2.25)² m high there. So speed = 2t km/h, steepness = -120(s - 2.25) m/km, and the climb is their product.
import { mix } from '../../engine/kit.mjs';
const far = t => t * t,
  tall = s => 400 - 60 * (s - 2.25) ** 2,
  speed = t => 2 * t,
  steep = s => -120 * (s - 2.25),
  climb = t => steep(far(t)) * speed(t);
const num = (n, d = 0) => {
    const x = Math.round(n * 10 ** d) / 10 ** d;
    return String(x === 0 ? 0 : x).replace('-', '−');
  },
  clock = t => `${Math.floor(t + 1e-6)}:${String(Math.round((t % 1) * 60) % 60).padStart(2, '0')}`;
// ---- gears. t = turns of the first one. Even teeth face each other, so the driven gear starts half a tooth on
const M = 0.1,
  CREW = [
    // x and depth of the gear, teeth, turns for one turn of the first, color
    [0, 0, 24, 1, 'green'],
    [1.8, 0, 12, -2, 'violet'],
    [1.8, 0.8, 24, -2, 'violet'],
    [3.4, 0.8, 8, 6, 'red'],
  ];
const gear = (w, t, i) => {
  const [x, y, teeth, rate, c] = CREW[i],
    pen = w.k.pen[c],
    r = (teeth * M) / 2,
    a = rate * t * 360;
  w.gear([x, y, 0], 'y', {
    teeth,
    module: M,
    thick: 0.3,
    turn: a + (i % 2 ? 180 / teeth : 0),
    fill: mix(pen[1], pen[0], 0.12),
  });
  w.turn('y', a, [x, y, 0], () => {
    w.cyl([x, y - 0.3, r * 0.62], [x, y - 0.1, r * 0.62], r * 0.14, { fill: pen[0] });
  });
}; // the peg shows the turning
const gears = {
  one: (w, v) => gear(w, v.t, 0),
  two: (w, v) => gear(w, v.t, 1),
  three: (w, v) => {
    w.cyl([1.8, -0.35, 0], [1.8, 1.15, 0], 0.13, { fill: w.k.c.mute });
    gear(w, v.t, 2);
  },
  four: (w, v) => gear(w, v.t, 3),
};
// ---- the walk. Across: distance. Away from you: time. Up: height. The hill doesn't change with time, so it is one long ridge, and the walk is a path over it
const at = (s, t, h = tall(s)) => [s * 1.25 - 2.5, t * 1.7 - 1.7, h / 190],
  path = (t, up = 0) => at(far(t), t, tall(far(t)) + up),
  STEP = 0.4;
const walk = {
  hill: w =>
    w.surface(x => at((x + 2.5) / 1.25, 0)[2], {
      x: [-2.5, 2.5],
      y: [-1.7, 1.7],
      n: 14,
      hidden: 'none',
      color: (x, y, z) => {
        const k = w.k,
          C = [k.pen.green, k.pen.yellow, k.pen.red].map(c => mix(c[1], c[0], 0.1)),
          u = Math.max(0, Math.min(0.999, (z - 0.5) / 1.7)) * 2,
          i = Math.floor(u);
        return mix(C[i], C[i + 1], u - i);
      },
    }),
  trail: (w, v) => {
    if (v.t > 0.02) w.curve(q => path(v.t * q, 7), { color: w.k.c.ink, width: 4 });
  },
  walker: (w, v) => w.ball(path(v.t, 24), 0.13, { fill: mix(w.k.pen.yellow[1], w.k.pen.yellow[0], 0.3) }),
  names: w => {
    w.label('distance', at(2, 0, 0), { off: [0, 26], color: w.k.pen.violet[0] });
  },
  hours: w => {
    w.arrow(at(-0.3, 0, 95), at(-0.3, 2, 95), { color: w.k.pen.green[0], width: 3 });
    w.label('time', at(-0.3, 1, 95), { off: [-34, 12], color: w.k.pen.green[0] });
  },
  // one small step along the straight line that touches the path: later, further, higher
  step: (w, v) => {
    const s = far(v.t),
      h = tall(s) + 8,
      ds = speed(v.t) * STEP,
      dh = steep(s) * ds,
      P = at(s, v.t, h),
      Q = at(s, v.t + STEP, h),
      R = at(s + ds, v.t + STEP, h),
      S = at(s + ds, v.t + STEP, h + dh),
      O = { width: 5, hidden: 'show' };
    w.line(P, Q, { ...O, color: w.k.pen.green[0] });
    w.line(Q, R, { ...O, color: w.k.pen.violet[0] });
    if (Math.abs(dh) > 2) w.line(R, S, { ...O, color: w.k.pen.red[0] });
    w.line(P, S, { color: w.k.c.ink, width: 2, dash: true, hidden: 'show' });
    const mid = (a, b) => a.map((c, i) => (c + b[i]) / 2);
    w.math('\\class{green}{dt}', mid(P, Q), { off: [-24, -8], size: 28 });
    w.math('\\class{violet}{ds}', mid(Q, R), { off: [-4, -26], size: 28 });
    w.math('\\class{red}{dh}', mid(R, S), { off: [26, 0], size: 28 });
  },
};
const ROOM = [20, 40, 640, 500],
  rates = (k, v) => {
    const row = (y, name, n, unit, c) => {
      k.text(810, y, name, { size: 24, align: 'center', color: k.pen[c][0] });
      k.text(810, y + 30, `${n} ${unit}`, { size: 28, align: 'center' });
    };
    k.text(810, 56, `${clock(v.t)} hours in`, { size: 22, align: 'center', color: k.c.mute });
    row(110, 'speed', num(speed(v.t), 1), 'km each hour', 'violet');
    k.text(810, 186, '×', { size: 34, align: 'center' });
    row(236, 'steepness', num(steep(far(v.t))), 'm each km', 'yellow');
  };
const product = (k, v) => {
  k.text(810, 312, '=', { size: 34, align: 'center' });
  k.text(810, 362, 'climb', { size: 24, align: 'center', color: k.pen.red[0] });
  k.text(810, 392, `${num(climb(v.t))} m each hour`, { size: 28, align: 'center' });
};
const RULE =
  '\\frac{\\class{red}{dh}}{\\class{green}{dt}}=\\frac{\\class{red}{dh}}{\\class{violet}{ds}}\\cdot\\frac{\\class{violet}{ds}}{\\class{green}{dt}}';
/** Boxes in a row with a rate on every arrow. */
const chain = (k, y, names, ups, pens = ['green', 'violet', 'red', 'yellow']) => {
  const n = names.length,
    gap = 720 / (n - 1),
    X = i => 120 + i * gap;
  names.forEach((t, i) => {
    const p = k.pen[pens[i]];
    k.box('link' + y + i, X(i) - 62, y - 38, 124, 76, t, { fill: p[1], stroke: p[0], size: 26 });
    if (i) {
      k.freeArrow(
        [
          [X(i - 1) + 70, y],
          [X(i) - 70, y],
        ],
        { color: k.c.ink, width: 3 },
      );
      k.text((X(i - 1) + X(i)) / 2, y - 46, ups[i - 1], { size: 28, align: 'center' });
    }
  });
};

export default {
  title: 'Why rates multiply',
  keep: 'In a chain, each link multiplies the change that comes in. So the rates multiply.',
  scenes: [
    {
      name: 'gears',
      title: 'Three shafts',
      build(s) {
        s.vars({ t: 0, c: 0 });
        s.world({ yaw: -28, pitch: 20, zoom: 1.3, room: [40, 30, 920, 450], states: [{}], things: { ...gears } });
        s.part('two times', k =>
          k.text(300, 456, 'green to violet: ×2', { size: 26, align: 'center', color: k.pen.violet[0] }),
        );
        s.part('three times', k =>
          k.text(660, 456, 'violet to red: ×3', { size: 26, align: 'center', color: k.pen.red[0] }),
        );
        s.part('count', (k, v) =>
          [
            ['green', 1],
            ['violet', 2],
            ['red', 6],
          ].forEach(([c, r], i) =>
            k.text(240 + i * 240, 456, `${num(v.t * r, 1)} turn${num(v.t * r, 1) === '1' ? '' : 's'}`, {
              size: 32,
              align: 'center',
              color: k.pen[c][0],
            }),
          ),
        );
        s.say('One turn of the green gear turns the violet one *twice*.');
        s.show('one');
        s.show('two');
        s.show('two times');
        s.to({ t: 1 }, { dur: 3, ease: u => u });
        s.say('On the same shaft, each violet turn gives *3* red ones.');
        s.show('three');
        s.show('four');
        s.show('three times');
        s.to({ t: 2 }, { dur: 4, ease: u => u });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'Now green turns once. How many turns does red make?',
          options: [{ t: '3 turns' }, { t: '5 turns' }, { t: '6 turns', ok: true }],
        });
        s.say(
          v =>
            (v.guess === 2
              ? 'Yes, 6. '
              : v.guess === 1
                ? 'Not 5: rates don’t add. '
                : v.guess === 0
                  ? 'More than 3. '
                  : '') + 'Each of the 2 violet turns gives 3 red ones.',
        );
        s.to({ t: 0 }, { dur: 0 });
        s.hide('two times', { dur: 0.2 });
        s.hide('three times', { dur: 0.2 });
        s.show('count');
        s.to({ t: 1 }, { dur: 5, ease: u => u });
        s.ask({
          id: 'crank',
          kind: 'slide',
          ask: 'You turn it. Stop when red has made exactly 3 turns.',
          slider: { of: 't', min: 0, max: 1, step: 0.05, label: 'green', show: x => num(x, 2) },
          demo: { t: 0.5 },
          goal: v =>
            Math.abs(v.t - 0.5) < 0.01 ||
            `Red has made ${num(v.t * 6, 1)}. ${v.t > 0.5 ? 'Turn back a bit.' : 'Keep going.'}`,
          done: 'Half a turn in, 3 turns out. Still 6 for every 1.',
        });
      },
    },
    {
      name: 'walk',
      title: 'Rates that change',
      build(s) {
        s.vars({ t: 0 });
        s.world({ yaw: 0, pitch: 20, zoom: 1.2, room: ROOM, states: [{}, { yaw: 38, pitch: 34 }], things: walk });
        s.part('rates', rates);
        s.part('product', product);
        s.say('Gears keep one rate. This walker speeds up, on a hill that bends.');
        s.together(() => ['hill', 'walker', 'trail', 'names'].forEach(n => s.show(n)));
        s.to({ t: 1 }, { dur: 4, ease: u => u });
        s.say('Turn it, and *time* gets its own direction.');
        s.show('hours');
        s.look({ yaw: 38, pitch: 34 }, { dur: 2.6 });
        s.say('Right now: 2 km each hour, and 150 m up for each km.');
        s.show('rates');
        s.ask({
          id: 'climb',
          kind: 'number',
          ask: 'At those rates, how many metres does the walker climb in an hour?',
          answer: 300,
          near: {
            150: 'That is for 1 km. In an hour they walk 2 km.',
            152: 'You added metres to kilometres. There are 2 km, and each one gives 150 m.',
            75: 'You divided. Each of the 2 km gives 150 m.',
          },
          hint: 'In one hour: 2 km. Each of them goes up 150 m.',
          why: '$2\\cdot150=300$. The same as the gears: each km brings its own 150 m.',
        });
        s.say('So the climb is *speed times steepness*.');
        s.show('product');
      },
    },
    {
      name: 'rule',
      title: 'The rule',
      build(s) {
        s.vars({ t: 1 });
        s.world({ yaw: 34, pitch: 34, zoom: 1.1, room: ROOM, states: [{}], things: walk });
        s.part('up', k => k.math(810, 150, '\\frac{\\class{red}{dh}}{\\class{violet}{ds}}', { size: 40 }));
        s.part('upName', k => k.text(810, 250, 'steepness', { size: 24, align: 'center', color: k.c.mute }));
        s.part('on', k => k.math(810, 310, '\\frac{\\class{violet}{ds}}{\\class{green}{dt}}', { size: 40 }));
        s.part('onName', k => k.text(810, 410, 'speed', { size: 24, align: 'center', color: k.c.mute }));
        s.part('rule', k => k.math(800, 220, RULE, { size: 36 }));
        s.part('ruleName', k =>
          k.text(800, 320, 'climb = steepness × speed', { size: 22, align: 'center', color: k.c.mute }),
        );
        s.say('Take one small step: a bit later, a bit *further*, a bit higher.');
        ['hill', 'walker', 'trail'].forEach(n => s.show(n, { dur: 0.2 }));
        s.draw('step', { dur: 1.6 });
        s.say('Speed is further per later. Steepness is higher per further.');
        s.draw('on');
        s.show('onName');
        s.draw('up');
        s.show('upName');
        s.say('The same violet step is in both. That joins them: the *chain rule*.');
        ['up', 'on', 'upName', 'onName'].forEach(n => s.hide(n, { dur: 0.15 }));
        s.draw('rule', { dur: 1.6 });
        s.show('ruleName');
        s.look({ yaw: 20, pitch: 44 }, { dur: 2.4 });
      },
    },
    {
      name: 'top',
      title: 'At the top',
      build(s) {
        s.vars({ t: 1 });
        s.world({ yaw: 26, pitch: 30, zoom: 1.2, room: ROOM, states: [{}], things: walk });
        s.part('rates', rates);
        s.part('product', product);
        s.say('On to the top, faster all the time.');
        s.together(() => ['hill', 'walker', 'trail', 'hours'].forEach(n => s.show(n, { dur: 0.2 })));
        s.to({ t: 1.3 }, { dur: 1.6 });
        s.ask({
          id: 'top',
          kind: 'pick',
          predict: true,
          ask: 'At the very top the walker does 3 km each hour. How fast does the height change there?',
          options: [
            { t: 'Faster than anywhere before' },
            { t: 'Not at all, for one moment', ok: true },
            { t: 'As fast as halfway up' },
          ],
        });
        s.say(v => (v.top === 1 ? 'Right. ' : '') + '3 × 0 = 0. *One link at zero stops the whole chain.*');
        s.to({ t: 1.5 }, { dur: 1.8 });
        s.show('rates');
        s.show('product');
        s.ask({
          id: 'best',
          kind: 'slide',
          ask: 'Find the moment when the walker climbs fastest.',
          slider: { of: 't', min: 0, max: 2, step: 0.05, label: 'time', show: clock },
          demo: { t: 0.85 },
          goal: v =>
            climb(v.t) > 308 ||
            (v.t > 1.5
              ? 'Below zero: the walker is going down.'
              : v.t > 0.85
                ? 'Fast, but too flat here. Go back.'
                : 'Steep, but too slow here. Go on.'),
          done: 'Not the steepest spot, and not the fastest moment. The product wins.',
        });
      },
    },
    {
      name: 'use',
      title: 'On a formula',
      build(s) {
        s.part('boxes', k => {
          chain(k, 250, ['x = 1', 'u = 2', 'y = 8'], ['×2', '×12']);
        });
        s.part('eq', k => k.math(480, 90, 'y=(x^2+1)^3', { size: 40 }));
        s.part('in', k =>
          k.math(300, 350, 'u=x^2+1,\\quad \\frac{\\class{violet}{du}}{\\class{green}{dx}}=2x', { size: 28 }),
        );
        s.part('out', k =>
          k.math(680, 350, 'y=u^3,\\quad \\frac{\\class{red}{dy}}{\\class{violet}{du}}=3u^2', { size: 28 }),
        );
        s.say('A formula inside a formula is a chain too. Here at $x=1$.');
        s.draw('boxes', { dur: 1.6 });
        s.draw('eq');
        s.say('The inside grows 2 times as fast. The outside, 12 times.');
        s.draw('in');
        s.draw('out');
        s.ask({
          id: 'y',
          kind: 'number',
          ask: 'So how fast does y grow with x, at x = 1?',
          answer: 24,
          near: {
            12: 'That is only the outside. The inside moves twice as fast as x.',
            14: 'Rates in a chain multiply. They don’t add.',
            6: 'You divided. Each change in u is already 2 times the change in x.',
            2: 'That is only the inside. The outside still makes it 12 times bigger.',
          },
          hint: 'Two links: ×2, then ×12.',
          why: '$2\\cdot12=24$. Outside rate times inside rate.',
        });
      },
    },
  ],
  quiz: [
    {
      show: k => chain(k, 250, ['green', 'violet', 'red', 'yellow'], ['×2', '×3', '×½']),
      ask: 'One more gear, and it only turns half as fast as red. Green turns once. How many turns does yellow make?',
      back: 'gears',
      options: [
        { t: '3 turns', ok: true, why: 'Yes. 2 × 3 × ½ = 3. A link can also make the change smaller.' },
        { t: '5½ turns', why: 'You added the rates. Red makes 6 turns, and yellow makes half of that.' },
        { t: '6 turns', why: 'That is red. Yellow is one link further, and turns half as much.' },
      ],
    },
    {
      show: k => {
        k.poly(
          [
            [180, 420],
            [780, 420],
            [780, 140],
          ],
          { fill: k.pen.green[1], stroke: k.pen.green[0], width: 3 },
        );
        k.circle(520, 246, 16, { fill: k.pen.yellow[1], stroke: k.pen.yellow[0], width: 3 });
        k.text(420, 200, 'taking a rest', { size: 26, align: 'center' });
      },
      ask: 'The walker stands still to rest, on a very steep slope. How fast does the height change?',
      back: 'top',
      options: [
        {
          t: 'Fast, since it is steep',
          why: 'Steepness is height per km. They walk 0 km, so it has nothing to work on.',
        },
        { t: 'Slowly, it is only a rest', why: 'The speed is exactly 0 here, and anything times 0 is 0.' },
        {
          t: 'It does not change',
          ok: true,
          why: 'Yes. Steepness × 0 = 0. This time the other link is the one at zero.',
        },
      ],
    },
    {
      show: k => {
        k.math(480, 130, 'y=\\sin(3x)', { size: 44 });
        chain(k, 290, ['x', 'u = 3x', 'y = sin u'], ['?', '?']);
      },
      ask: 'What is the rate of y = sin(3x)?',
      back: 'use',
      options: [
        { t: '$\\cos(3x)$', why: 'That is only the outside. The inside, 3x, moves 3 times as fast as x.' },
        { t: '$3\\cos(3x)$', ok: true, why: 'Yes. Outside: $\\cos u$. Inside: 3. Multiply them.' },
        { t: '$3+\\cos(3x)$', why: 'Both links are there, but in a chain they multiply.' },
      ],
    },
  ],
  practice: [
    {
      show: k => chain(k, 250, ['hours', 'km', 'litres'], ['60', '0.1']),
      ask: 'A car drives 60 km each hour and burns 0.1 litres each km. How many litres each hour?',
      answer: 6,
      near: {
        600: 'Each km burns a tenth of a litre, so it must be less than 60.',
        60.1: 'You added km to litres. Each of the 60 km burns 0.1 litres.',
      },
      hint: '60 km, and each one burns 0.1.',
      why: '$60\\cdot0.1=6$. The km are in both rates, like the violet step.',
    },
    {
      show: k => {
        k.math(480, 130, 'y=(3x-1)^2', { size: 40 });
        chain(k, 290, ['x = 1', 'u = 2', 'y = 4'], ['?', '?']);
      },
      ask: 'How fast does y grow with x, at x = 1?',
      answer: 12,
      near: {
        4: 'That is the outside, 2u. Now multiply by the inside.',
        7: 'You added. The links multiply.',
        3: 'That is only the inside. The outside is 2u, with u = 2.',
        6: 'The outside is 2u, not 2. And here u = 2.',
      },
      hint: 'Outside: 2u with u = 2. Inside: 3.',
      why: '$2u\\cdot3=4\\cdot3=12$.',
    },
    {
      show: k => chain(k, 250, ['a', 'b', 'c', 'd'], ['×2', '×(−1)', '×5']),
      ask: 'a goes up by a tiny 0.01. How much does d change?',
      answer: -0.1,
      near: {
        0.1: 'Right size. One link turns the direction around.',
        '-10': 'That is the rate. The change in a is only 0.01.',
        10: 'Check the sign, and a only moves 0.01.',
        0.06: 'You added the links. They multiply.',
      },
      hint: 'Multiply all three links, then times 0.01.',
      why: '$2\\cdot(-1)\\cdot5=-10$, and $-10\\cdot0.01=-0.1$. This is how a neural network finds which way to change a weight.',
    },
  ],
  recap:
    'In a chain, the rates [multiply|add: Two violet turns, with 3 red ones each, gave 6 and not 5.]. If one link is zero, the last thing [stops|slows down a little: Anything times zero is zero, however big the other link is.].',
  next: ['Go back to Three shafts and make red turn once.', 'Ask: “What does this have to do with backpropagation?”'],
  summary(d) {
    d.setup({
      message: 'The chain rule: each link multiplies the change that comes in, so rates multiply.',
      rules: { maxColors: 14 },
    });
    d.title('In a chain, rates multiply', 40, 24);
    chain(d, 170, ['1 turn', '2 turns', '6 turns'], ['×2', '×3']);
    chain(d, 310, ['1 hour', '2 km', '300 m'], ['×2', '×150']);
    d.math(480, 440, RULE, { size: 36 });
  },
};
