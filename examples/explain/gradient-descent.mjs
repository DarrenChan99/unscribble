// It opens on a real landscape: a few smooth bumps and dips added up, with the slope worked out from the same formula. Then one valley from the side,
// loss = w²/4, so slope = w/2 and one step is w - step size · w/2. Every dot is worked out, none is placed by hand.
import { mix } from '../../engine/kit.mjs';
const LAND = [
  [1.7, -0.3, 1.9, 1],
  [0.35, 2.3, -2.3, 0.7],
  [0.6, -2.5, -1.7, 0.7],
  [-1.5, 1.4, -0.5, 0.95],
  [-1.05, -1.5, 0.3, 0.8],
  [-0.7, 1.8, 2, 0.7],
]; // height, x, y, width. Hills up, valleys down
const high = (x, y) =>
  LAND.reduce(
    (h, [a, p, q, r]) => h + a * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / (2 * r * r)),
    0.025 * (x * x + y * y),
  );
const tilt = (x, y) =>
  LAND.reduce(
    ([u, v], [a, p, q, r]) => {
      const e = (a * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / (2 * r * r))) / (r * r);
      return [u - e * (x - p), v - e * (y - q)];
    },
    [0.05 * x, 0.05 * y],
  );
const STEPS = 45,
  DEEP = [1.37, -0.5],
  STUCK = [-1.55, 0.13],
  A = [-0.4, 1.15],
  B = [0.05, 1.15]; // where the two valleys are lowest, and where the two balls start
const down = ([x, y]) => {
  const P = [[x, y]];
  for (let i = 0; i < STEPS; i++) {
    const [a, b] = P.at(-1),
      [u, v] = tilt(a, b);
    P.push([a - 0.17 * u, b - 0.17 * v]);
  }
  return P;
};
const on = ([x, y], up = 0.03) => [x, y, high(x, y) + up],
  along = (P, n) => {
    const i = Math.min(Math.floor(n), P.length - 1),
      a = P[i],
      b = P[i + 1] || a;
    return a.map((c, k) => c + (b[k] - c) * (n - i));
  };
/** The ground under a point of the screen: go down the line of sight until it meets the land. */
const under = (cam, X, Y) => {
  for (let z = 2; z > -1.6; z -= 0.03) {
    const [x, y] = cam.on(X, Y, z).map(c => clamp(c, -2.7, 2.7));
    if (high(x, y) >= z) return { x, y };
  }
  return {};
};
const roll = (w, P, n, pen) => {
  const at = along(P, n);
  if (n > 0.05) w.curve(t => on(along(P, t * n), 0.05), { color: pen[0], width: 5, n: 90 });
  w.ball(on(at, 0.17), 0.17, { fill: mix(pen[1], pen[0], 0.45) });
};
const loss = w => (w * w) / 4,
  slope = w => w / 2,
  next = (w, e) => w - e * slope(w),
  EDGE = 6;
const walk = (w, e, n = 12) => {
  const W = [w];
  while (W.length <= n && Math.abs(W.at(-1)) <= EDGE) W.push(next(W.at(-1), e));
  return W;
};
const X = w => 480 + 70 * w,
  Y = l => 440 - 38 * l,
  at = w => [X(w), Y(loss(w))],
  one = n => String(Math.round(n * 100) / 100).replace('-', '−'),
  clamp = (n, a, b) => Math.max(a, Math.min(b, n));
const hill = k => {
  const top = Array.from({ length: 49 }, (_, i) => at(-EDGE + i / 4));
  k.poly([...top, [900, 446], [60, 446]], { fill: mix(k.c.bg, k.pen.blue[1], 0.4), stroke: null });
  k.line(
    [
      [40, 446],
      [920, 446],
    ],
    { color: k.c.mute, width: 2 },
  );
  k.line(top, { color: k.pen.blue[0], width: 4, smooth: true, roughness: 0.5 });
  for (const n of [-4, -2, 0, 2, 4]) k.text(X(n), 454, one(n), { size: 24, align: 'center', color: k.c.mute });
  k.text(912, 454, 'weight w', { size: 24, align: 'right', color: k.c.mute });
  k.text(96, 60, 'height = how wrong', { size: 22, color: k.pen.blue[0] });
};
const ball = (k, x, y, r = 16) => k.circle(x, y - r, r, { fill: k.pen.yellow[1], stroke: k.pen.yellow[0], width: 3 });
/** The first n steps from w, and the ball in the middle of a hop if n isn't whole. */
const trip = (k, w, e, n) => {
  const W = walk(w, e, Math.ceil(n)),
    i = Math.min(Math.floor(n), W.length - 1),
    u = Math.min(n, W.length - 1) - i,
    P = W.map(at);
  if (i) k.line(P.slice(0, i + 1), { color: k.pen.violet[0], width: 2.5, dash: true, roughness: 0.3 });
  P.slice(0, i + 1).forEach(([x, y]) => k.circle(x, y, 6, { fill: k.pen.violet[0], stroke: null }));
  const [a, b] = [P[i], P[i + 1] || P[i]],
    y = a[1] + (b[1] - a[1]) * u - 120 * u * (1 - u),
    x = a[0] + (b[0] - a[0]) * u;
  if (Math.abs(x - 480) < 450 && y > 30) ball(k, x, y);
};
const still = (w, e, n) => k => {
  hill(k);
  trip(k, w, e, n);
};
const L2 = (x, y) => 0.04 * x * x + 0.5 * y * y,
  step2 = ([x, y], e) => [x - e * 0.08 * x, y - e * y]; // a valley: gentle along x, steep across it
const valley = (e, n) => {
  const P = [[-4.6, 1.5]];
  while (P.length <= n) P.push(step2(P.at(-1), e));
  return P;
};

export default {
  title: 'How gradient descent learns',
  keep: 'Feel the slope, step downhill, repeat. The step size decides if you creep, land, or fly off.',
  scenes: [
    {
      name: 'land',
      title: 'Two balls on a hill',
      build(s) {
        s.vars({ n: 0, fog: 0, x: A[0], y: A[1] });
        const P = down(A),
          Q = down(B),
          near = (x, y, v) => Math.min(...[along(P, v.n), along(Q, v.n)].map(([a, b]) => Math.hypot(x - a, y - b)));
        const cam = s.world({
          yaw: -24,
          pitch: 46,
          zoom: 1.14,
          room: [20, 30, 940, 510],
          states: [{}],
          things: {
            land: (w, v) => {
              const k = w.k,
                C = [k.pen.blue, k.pen.green, k.pen.yellow, k.pen.red].map(c => mix(c[1], c[0], 0.16)),
                mist = mix(k.c.bg, k.pen.gray[1], 0.35);
              w.surface(high, {
                x: [-3, 3],
                n: 17,
                hidden: 'none',
                color: (x, y, z) => {
                  const h = clamp((z + 1.2) / 2.8, 0, 0.999) * 3,
                    i = Math.floor(h);
                  return mix(mix(C[i], C[i + 1], h - i), mist, v.fog * clamp((near(x, y, v) - 0.55) / 0.4, 0, 1));
                },
              });
            },
            first: (w, v) => roll(w, P, v.n, w.k.pen.violet),
            second: (w, v) => roll(w, Q, v.n, w.k.pen.red),
            names: w => {
              w.label('deepest', on(DEEP), { off: [30, 30] });
              w.label('stuck here', on(STUCK), { off: [-30, 34] });
            },
            yours: (w, v) => {
              roll(w, down([v.x, v.y]), STEPS, w.k.pen.violet);
              w.dot(on([v.x, v.y]), { color: w.k.pen.violet[0] });
            },
          },
        });
        s.say('Two balls, side by side on a hill. Each only ever steps *downhill*.');
        s.show('land');
        s.show('first');
        s.show('second');
        s.look({ yaw: 14 }, { dur: 4 });
        s.ask({
          id: 'end',
          kind: 'pick',
          predict: true,
          ask: 'Where will the two balls end up?',
          options: [
            { t: 'Together, in the deepest valley' },
            { t: 'Together, in the nearest valley' },
            { t: 'In two different valleys', ok: true },
          ],
        });
        s.say(v =>
          v.end === 2
            ? 'As you said, they split. Only one finds the deepest valley.'
            : 'Not together: they split. Only one finds the deepest valley.',
        );
        s.together(() => {
          s.to({ n: STEPS }, { dur: 5.5, ease: u => u });
          s.look({ yaw: -8, pitch: 52 }, { dur: 5.5 });
        });
        s.show('names');
        s.say('A ball sees nothing but the slope under it. The rest is *fog*.');
        s.hide('names');
        s.to({ fog: 1 }, { dur: 1.2 });
        s.to({ n: 6 }, { dur: 1.6 });
        s.to({ n: 20 }, { dur: 2.4 });
        s.say('Your turn, with the fog gone.');
        s.together(() => {
          s.hide('first');
          s.hide('second');
          s.to({ fog: 0 }, { dur: 0.8 });
          s.show('names');
          s.show('yours', { delay: 0.4 });
        });
        s.ask({
          id: 'start',
          kind: 'drag',
          ask: 'Drag the start. Stay up on a hill, but make it reach the deepest valley.',
          demo: { x: 0.6, y: 1.5 },
          goal: v => {
            const e = down([v.x, v.y]).at(-1);
            return Math.hypot(e[0] - DEEP[0], e[1] - DEEP[1]) > 0.35
              ? 'It got stuck in a higher valley. Try another side of the hill.'
              : high(v.x, v.y) > 0.4 || 'Too easy, that start is already low. Go up on a hill.';
          },
          done: 'Same rule, another start, another valley. And the ball never knows.',
          handles: [
            {
              label: 'Start',
              color: 'violet',
              at: v => cam(v).p(on([v.x, v.y])),
              set: (X, Y, v) => under(cam(v), X, Y),
              step: 14,
              say: v => `Start at ${one(v.x)}, ${one(v.y)}`,
            },
          ],
        });
        s.say('Neural networks learn this way. Each spot is a guess, and *height* is how wrong it is.');
        s.look({ yaw: 24 }, { dur: 3 });
      },
    },
    {
      name: 'slope',
      title: 'Steep means far',
      build(s) {
        s.vars({ w: -5 });
        s.part('hill', hill);
        s.part('feel', (k, v) => {
          const [x, y] = at(v.w),
            g = slope(v.w),
            d = 80 / Math.hypot(70, 38 * g);
          k.line(
            [
              [x - 70 * d, y + 38 * g * d],
              [x + 70 * d, y - 38 * g * d],
            ],
            { color: k.pen.green[0], width: 5, roughness: 0.4 },
          );
          if (Math.abs(g) > 0.05)
            k.freeArrow(
              [
                [x, 410],
                [X(next(v.w, 1)), 410],
              ],
              { color: k.pen.violet[0], width: 5 },
            );
          ball(k, x, y);
          k.text(480, 90, `slope ${one(g)}`, { size: 32, align: 'center', color: k.pen.green[0] });
          k.text(480, 136, `next step ${one(-g)}`, { size: 32, align: 'center', color: k.pen.violet[0] });
        });
        s.say('Here is one valley from the side. Steep ground: a long step.');
        s.show('hill');
        s.show('feel');
        s.wait(1);
        s.say('Flatter ground: a shorter step.');
        s.to({ w: -1.5 }, { dur: 2.4 });
        s.ask({
          id: 'zero',
          kind: 'drag',
          ask: 'Drag the ball to the place where it would stop by itself.',
          demo: { w: 0 },
          goal: v =>
            Math.abs(v.w) < 0.05 ||
            `The slope is ${one(slope(v.w))}, so it would still move ${v.w < 0 ? 'right' : 'left'}.`,
          done: 'No slope, no step. That’s why it stops at the bottom.',
          handles: [
            {
              label: 'Ball',
              color: 'yellow',
              at: v => [X(v.w), at(v.w)[1] - 16],
              set: x => ({ w: clamp(Math.round((x - 480) / 17.5) / 4, -5, 5) }),
              step: 18,
              say: v => `w ${one(v.w)}, slope ${one(slope(v.w))}`,
            },
          ],
        });
      },
    },
    {
      name: 'rule',
      title: 'The rule',
      build(s) {
        s.vars({ n: 0 });
        s.part('hill', hill);
        s.part('go', (k, v) => trip(k, 4, 1, v.n));
        const eq = (n, t) => s.part(n, k => k.math(480, 118, t, { size: 38 })),
          g = '\\class{green}',
          p = '\\class{violet}';
        eq('a', `w_{new}=w-${p}{step}\\cdot${g}{slope}`);
        eq('b', `w_{new}=4-${p}{1}\\cdot${g}{2}`);
        eq('c', 'w_{new}=2');
        s.say('That is the whole rule. Minus, because downhill is against the slope.');
        s.show('hill');
        s.show('go');
        s.draw('a', { dur: 1.2 });
        s.say('At 4 the slope is 2. With step size 1, the ball lands on 2.');
        s.morph('a', 'b');
        s.morph('b', 'c');
        s.to({ n: 1 }, { dur: 1.2 });
        s.ask({
          id: 'two',
          kind: 'number',
          ask: 'Here the slope is always half of w. Where does the next step from 2 land?',
          answer: 1,
          near: {
            0: 'That takes away all of w. The slope is only half of it.',
            1.5: 'You halved the slope again. At 2 the slope is 1.',
            3: 'That goes uphill. Take the step away.',
            '-1': 'The slope at 2 is 1, not 3.',
          },
          hint: 'The slope at 2 is half of 2.',
          why: '$2-1\\cdot1=1$. Each step here goes half of the way.',
        });
        s.say('Half the way, every time. It gets close, but slower and slower.');
        s.hide('c');
        s.to({ n: 6 }, { dur: 3.5, ease: u => u });
      },
    },
    {
      name: 'size',
      title: 'Pick a step size',
      build(s) {
        s.vars({ e: 1, n: 0, m: 0 });
        s.part('hill', hill);
        s.part('short', (k, v) => trip(k, -5, 0.8, v.n));
        s.part('long', (k, v) => trip(k, -5, 3.2, v.m));
        s.part('path', (k, v) => {
          const W = walk(-4, v.e);
          trip(k, -4, v.e, W.length - 1);
          k.text(480, 60, `step size ${one(v.e)}`, { size: 32, align: 'center', color: k.pen.violet[0] });
          k.text(
            480,
            104,
            Math.abs(W.at(-1)) > EDGE
              ? 'off the page'
              : `12 steps later: w = ${W[12] && Math.abs(W[12]) < 0.01 ? 'almost 0' : one(W[12])}`,
            { size: 26, align: 'center' },
          );
        });
        s.say('Short steps get there, but slowly.');
        s.show('hill');
        s.show('short');
        s.to({ n: 5 }, { dur: 3, ease: u => u });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'Same start, but every step is 4 times longer. What will the ball do?',
          options: [
            { t: 'Reach the bottom 4 times sooner' },
            { t: 'Jump past the bottom, then turn', ok: true },
            { t: 'Roll down and stop at the bottom' },
          ],
        });
        s.say(v =>
          v.guess === 1
            ? 'As you said: past the bottom, and back.'
            : 'It jumps right past the bottom, then has to come back.',
        );
        s.hide('short', { dur: 0.2 });
        s.show('long', { dur: 0.2 });
        s.to({ m: 1 }, { dur: 1.4 });
        s.to({ m: 5 }, { dur: 4, ease: u => u });
        s.say('So the step size matters. Now you choose it.');
        s.hide('long', { dur: 0.2 });
        s.show('path');
        s.ask({
          id: 'edge',
          kind: 'slide',
          ask: 'Find the step size where the ball hops back and forth forever.',
          slider: { of: 'e', min: 0.5, max: 5, step: 0.5, label: 'step size' },
          demo: { e: 4 },
          goal: v =>
            v.e === 4 ||
            (v.e > 4
              ? 'Each hop lands higher. Too big.'
              : v.e > 2
                ? 'It crosses over, but every hop is lower. Bigger.'
                : v.e === 2
                  ? 'Straight to the bottom in one step. Go bigger.'
                  : 'It never crosses the bottom. Go bigger.'),
          done: 'Exactly as high on the other side, every time.',
        });
        s.say('Under 4 it settles. Over 4 every hop is higher than the last.');
        s.to({ e: 5 }, { dur: 0 });
        s.wait(1);
        s.say('Those numbers belong to this hill. A steeper hill needs smaller steps.');
        s.wait(0.5);
      },
    },
    {
      name: 'valley',
      title: 'Two weights',
      build(s) {
        s.vars({ n: 0 });
        const P = valley(1.8, 14),
          z = 1.25,
          up = ([x, y]) => [x, y, L2(x, y) * z + 0.04];
        s.world({
          yaw: 14,
          pitch: 58,
          zoom: 1.6,
          room: [60, 20, 900, 500],
          states: [{ n: 14 }],
          things: {
            land: w =>
              w.surface((x, y) => L2(x, y) * z, { x: [-5, 5], y: [-1.7, 1.7], n: 16, color: () => w.k.pen.blue[1] }),
            path: (w, v) => {
              const i = Math.floor(v.n),
                u = v.n - i,
                a = P[i],
                b = P[i + 1] || a,
                on = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
              for (let j = 0; j < Math.ceil(v.n); j++) {
                const q = j < i ? P[j + 1] : on;
                w.curve(t => up([P[j][0] + (q[0] - P[j][0]) * t, P[j][1] + (q[1] - P[j][1]) * t]), {
                  color: w.k.pen.violet[0],
                  width: 4,
                });
              }
              w.ball(
                up(on).map((c, k) => (k === 2 ? c + 0.16 : c)),
                0.17,
                { fill: w.k.pen.yellow[1] },
              );
            },
            low: w => w.dot([0, 0, 0.04], { label: 'lowest', color: w.k.c.ink }),
          },
        });
        s.say('Now two weights. The valley is steep across, and almost flat along.');
        s.draw('land', { dur: 1.4 });
        s.show('low');
        s.show('path');
        s.ask({
          id: 'way',
          kind: 'pick',
          predict: true,
          ask: 'Same rule, with a fairly big step size. Which way will the ball go?',
          options: [
            { t: 'Straight to the lowest point' },
            { t: 'Zigzag from wall to wall', ok: true },
            { t: 'Around the valley in a ring' },
          ],
        });
        s.say(v => (v.way === 1 ? 'Yes. ' : '') + 'It zigzags: too far across, too little along.');
        s.to({ n: 14 }, { dur: 6, ease: u => u });
        s.say('Turn it and look. Real models do this with millions of weights, or billions.');
        s.look({ yaw: -22, pitch: 66 });
        s.wait(0.5);
      },
    },
  ],
  followups: [
    {
      show: k => {
        const f = x => 250 + 95 * Math.cos((x - 300) / 60) + (x - 300) * 0.13;
        k.line(
          Array.from({ length: 80 }, (_, i) => [130 + i * 9, f(130 + i * 9)]),
          { color: k.pen.blue[0], width: 4, smooth: true },
        );
        ball(k, 305, f(305));
      },
      ask: 'The ball stopped in the left valley, but the right one is deeper. What could get it there?',
      back: 'land',
      options: [
        { t: 'Taking many more steps', why: 'The ground is flat here, so the slope is 0. Every new step is 0 long.' },
        {
          t: 'Starting from another place',
          ok: true,
          why: 'Yes. From the right side of the hill, downhill leads into the deeper valley. People often try several starts.',
        },
        {
          t: 'Taking much smaller steps',
          why: 'Small steps follow the slope more closely, and here the slope says stay.',
        },
      ],
    },
  ],
  quiz: [
    {
      show: k => {
        hill(k);
        for (const [w, n] of [
          [-5, 'A'],
          [-1, 'B'],
          [2.5, 'C'],
        ]) {
          const [x, y] = at(w);
          ball(k, x, y);
          k.text(x, y - 72, n, { size: 30, align: 'center' });
        }
      },
      ask: 'Same step size for all three balls. Which one moves the furthest?',
      back: 'slope',
      options: [
        { t: 'A', ok: true, why: 'Yes. The ground is steepest there, and the step is step size times slope.' },
        { t: 'B', why: 'B is closest to the bottom, where the ground is nearly flat. That gives a short step.' },
        { t: 'C', why: 'C is on a slope, but a gentler one than A.' },
      ],
    },
    {
      show: still(-4, 5, 2),
      ask: 'The loss goes up with every step. What should you change first?',
      back: 'size',
      options: [
        { t: 'Take more steps', why: 'Each step lands higher than the last. More of them makes it worse.' },
        {
          t: 'Take smaller steps',
          ok: true,
          why: 'Yes. The ball jumps over the valley and lands higher. Shorter steps stay inside it.',
        },
        { t: 'Start much further out', why: 'Further out is steeper, so the first jump would be even longer.' },
      ],
    },
    {
      show: k => {
        hill(k);
        ball(k, ...at(3));
      },
      ask: 'The slope here is positive: the ground rises to the right. What happens to w?',
      back: 'rule',
      options: [
        { t: 'It gets bigger', why: 'That follows the slope uphill. The rule has a minus sign.' },
        {
          t: 'It gets smaller',
          ok: true,
          why: 'Yes. You take away a positive number, so the ball goes left, downhill.',
        },
        { t: 'It doesn’t change', why: 'It only stays put where the slope is 0, at the very bottom.' },
      ],
    },
  ],
  practice: [
    {
      show: still(6, 1, 0),
      reveal: k => trip(k, 6, 1, 1),
      ask: 'w is 6 and the slope is 3. The step size is 1. What is the new w?',
      answer: 3,
      near: {
        9: 'That goes uphill. Take the step away.',
        5: 'You took away the step size. Multiply it by the slope first.',
      },
      hint: 'New w = w − step size × slope.',
      why: '$6-1\\cdot3=3$.',
    },
    {
      show: still(4, 3, 0),
      reveal: k => trip(k, 4, 3, 1),
      ask: 'w is 4 and the slope is 2. The step size is 3. What is the new w?',
      answer: -2,
      near: {
        2: 'Right size, but check the sign: $4-6$.',
        10: 'That goes uphill. Take the step away.',
        '-1': 'Take away step size times slope: $3\\cdot2$.',
      },
      hint: 'The step is 3 times 2, longer than the way to the bottom.',
      why: '$4-3\\cdot2=-2$. It jumped past the bottom.',
    },
    {
      show: k => {
        hill(k);
        ball(k, ...at(-5));
      },
      reveal: k => trip(k, -5, 2, 1),
      ask: 'w is −5 and the slope is −2.5. Which step size lands on 0 in one step?',
      answer: 2,
      near: {
        5: 'The step is step size times slope. How many times does 2.5 go into 5?',
        '-2': 'A step size is never negative. Two minus signs already make it go right.',
        0.5: 'Upside down: it is 5 divided by 2.5.',
      },
      hint: 'You need to move 5, and each unit of step size moves 2.5.',
      why: '$-5-2\\cdot(-2.5)=0$. On a real problem nobody tells you this number, so you try a few.',
    },
  ],
  recap:
    'The ball feels the [slope|height: It can’t see how high it is. It only feels how the ground tilts.|bottom: It never sees the bottom. That is why it needs many steps.] and steps [downhill|uphill: Up means more wrong. The minus sign turns it around.]. If the steps are too big, it [jumps past the bottom|stops too early: Stopping early is what tiny steps look like. Big ones overshoot.|falls faster: It doesn’t roll. It lands wherever the step ends, even higher up.].',
  next: ['Go back to Pick a step size and try 3.5: how many hops?', 'Ask: “How do people choose a step size?”'],
  summary(d) {
    d.setup({
      message:
        'Gradient descent: step against the slope. Small steps creep, good steps land, big steps overshoot, too big flies off.',
      rules: { maxColors: 14 },
    });
    d.title('Step downhill, again and again', 40, 24);
    [
      [0.6, 'creeps', 'small steps'],
      [2, 'lands', 'just right'],
      [3.4, 'overshoots', 'big steps'],
      [5, 'flies off', 'too big'],
    ].forEach(([e, t, u], i) => {
      const cx = 145 + i * 224,
        P = w => [cx + w * 17, 330 - loss(w) * 20];
      d.line(
        Array.from({ length: 25 }, (_, j) => P(-6 + j / 2)),
        { color: d.pen.blue[0], width: 3, smooth: true },
      );
      const Q = walk(-4, e, 6)
        .filter(w => Math.abs(w) <= 6)
        .map(P);
      d.line(Q, { color: d.pen.violet[0], width: 2.5, dash: true });
      Q.forEach(([x, y]) => d.circle(x, y, 5, { fill: d.pen.violet[0], stroke: null }));
      d.text(cx, 346, t, { size: 26, align: 'center', color: d.pen.violet[0] });
      d.text(cx, 380, u, { size: 20, align: 'center', color: d.c.mute });
    });
    d.math(480, 440, 'w_{new}=w-\\class{violet}{step}\\cdot\\class{green}{slope}', { size: 38 });
  },
};
