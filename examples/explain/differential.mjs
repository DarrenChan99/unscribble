// An open differential on a rear axle, seen from behind. x right, y ahead (the way the car drives), z up. All gear axes meet at the origin.
// c = angle the ring gear has turned, in degrees. k = how much faster the left wheel turns than the ring, as a share: left = 1 + k, right = 1 - k.
// q only keeps the wheels where they are when the story changes k. e turns the ring alone, before anything links it to the wheels.
const rad = Math.PI / 180,
  SIDE = 20,
  SMALL = 12,
  RING = 40,
  PINION = 10; // teeth. The cones follow from these
const RS = 0.7,
  HS = (RS * SMALL) / SIDE,
  RR = 1.5,
  HR = (RR * PINION) / RING; // pitch radius, and distance from the center, of a side gear and of the ring
const OUT = 2.4; // where the wheels sit
const extra = v => v.q + v.k * v.c,
  left = v => v.c + extra(v),
  right = v => v.c - extra(v),
  roll = v => (extra(v) * SIDE) / SMALL;
const BEND = 7.5,
  TRACK = 1.5,
  WHEEL = 0.32,
  kBend = TRACK / 2 / BEND; // metres: a 90° bend, the gap between the wheels, wheel radius
const START = -720 - (BEND * Math.PI) / 2 / WHEEL / rad; // the ring angle that rolls the car right through that bend by c = -720

const teeth = (n, r, a0 = 0, d = 0.045) =>
  Array.from({ length: n }, (_, i) =>
    [
      [-0.33, -d],
      [-0.16, d],
      [0.16, d],
      [0.33, -d],
    ].map(([f, h]) => {
      const a = (a0 + ((i + f) * 360) / n) * rad;
      return [(r + h) * Math.cos(a), (r + h) * Math.sin(a)];
    }),
  ).flat();
const disc = (r, n = 40) =>
  Array.from({ length: n }, (_, i) => [r * Math.cos((i * 2 * Math.PI) / n), r * Math.sin((i * 2 * Math.PI) / n)]);
// a bevel gear: its teeth shrink toward the origin, where all the axes meet
const bevel = (w, axis, n, r, h, top, a0, o) =>
  w.prism(teeth(n, r, a0, o.d), h * (1 - top), {
    at: axis === 'x' ? [-h, 0, 0] : axis === 'y' ? [0, -h, 0] : [0, 0, -h],
    axis,
    top,
    ...o,
  });

const axle = (w, a, s, pen) =>
  w.turn('x', -a, () =>
    w.turn('z', s > 0 ? 180 : 0, () => {
      bevel(w, 'x', SIDE, RS, HS, 0.62, 9, { fill: pen[1] });
      w.cyl([-OUT, 0, 0], [-HS, 0, 0], 0.13, { fill: pen[1] });
      w.cyl([-OUT, 0, 0], [0.12 - OUT, 0, 0], 0.24, { fill: pen[1] }); // the half axle, and the flange a wheel bolts to
    }),
  );
const wheel = (w, a, s, pen) =>
  w.turn('x', -a, () => {
    const x = OUT * s;
    w.cyl([x - 0.3, 0, 0], [x + 0.3, 0, 0], 1.75, { bore: 1.3, fill: w.k.pen.gray?.[1] || w.k.c.mute });
    w.cyl([x - 0.2, 0, 0], [x + 0.2, 0, 0], 0.3, { fill: pen[1] });
    for (let i = 0; i < 5; i++) w.turn('x', i * 72, () => w.box([x, 0, 0.8], [0.16, 0.24, 1.04], { fill: pen[1] }));
  });
const speed = x => `${Math.abs(x).toFixed(1)}×`;

export default {
  kind: 'explain',
  title: 'How a differential lets wheels turn at different speeds',
  keep: 'The engine pushes the middle. What one wheel loses, the other gains.',
  vars: { c: START, k: kBend, q: 0, e: 0 },
  view: { yaw: 28, pitch: 28, zoom: 1.25 },
  room: [20, 30, 650, 470],
  world: {
    wheels: (w, v) => {
      wheel(w, left(v), -1, w.k.pen.blue);
      wheel(w, right(v), 1, w.k.pen.green);
    },
    wheelNames: w => {
      w.label('Left wheel', [-OUT, 0, 1.8], { color: w.k.pen.blue[0], off: [0, -30] });
      w.label('Right wheel', [OUT, 0, 1.8], { color: w.k.pen.green[0], off: [0, -30] });
    },
    axles: (w, v) => {
      axle(w, left(v), -1, w.k.pen.blue);
      axle(w, right(v), 1, w.k.pen.green);
    },
    ring: (w, v) =>
      w.turn('x', -v.c - v.e, () =>
        w.turn('z', 180, () => {
          const f = { fill: w.k.pen.yellow[1] };
          bevel(w, 'x', RING, RR, HR, 0.82, 0, { ...f, holes: [disc(1.22)] });
          w.cyl([-0.6, 0, 0], [-HR, 0, 0], RR - 0.05, { ...f, bore: 1.15 });
          w.cyl([-0.7, 0, 0], [-0.6, 0, 0], RR - 0.05, { ...f, bore: 0.2 });
        }),
      ),
    drive: (w, v) =>
      w.turn('y', ((v.c + v.e) * RING) / PINION, () =>
        w.turn('z', 180, () => {
          const f = { fill: w.k.c.mute };
          bevel(w, 'y', PINION, HR, RR, 0.82, 18, f);
          w.cyl([0, -2.6, 0], [0, -RR, 0], 0.14, f);
        }),
      ),
    driveName: w => w.label('From the engine', [0, 2.6, 0], { off: [-20, -34] }),
    ringName: w => w.label('Ring', [0.7, 0, -RR], { color: w.k.pen.yellow[0], off: [30, 16] }),
    small: (w, v) =>
      w.turn('x', -v.c - v.e, () => {
        for (const t of [0, 180])
          w.turn('x', t, () => {
            w.turn('z', roll(v), () => bevel(w, 'z', SMALL, HS, RS, 0.62, 0, { fill: w.k.pen.red[1] }));
            w.box([0.2, 0, -0.87], [0.86, 0.3, 0.12], { fill: w.k.pen.yellow[1] });
            w.cyl([0, 0, -0.97], [0, 0, 0], 0.09, { fill: w.k.pen.yellow[1] });
          });
      }),
    smallName: (w, v) => {
      const a = (v.c + v.e) * rad;
      w.label('Small gear', [0, -Math.sin(a), -Math.cos(a)], { color: w.k.pen.red[0], off: [-50, 50] });
    },
  },
  flat: {
    bend(k, v) {
      // the same car from above, to scale. Rear wheels run on the two arcs
      const m = 19,
        X = 852,
        Y = 300,
        p = Math.max(0, Math.min(1, (v.c - START) / (-720 - START))),
        at = (r, u) => {
          const a = Math.PI + (u * Math.PI) / 2;
          return [X + r * m * Math.cos(a), Y + r * m * Math.sin(a)];
        };
      const arcs = (r, u) => Array.from({ length: 25 }, (_, i) => at(r, (u * i) / 24)),
        a = Math.PI + (p * Math.PI) / 2,
        [cx, cy] = at(BEND, p),
        put = (f, s) => [
          cx - Math.sin(a) * f * m - Math.cos(a) * s * m,
          cy + Math.cos(a) * f * m - Math.sin(a) * s * m,
        ];
      const quad = (f0, f1, s0, s1) => [put(f0, s0), put(f1, s0), put(f1, s1), put(f0, s1)];
      k.text(800, 62, 'Rear wheels, from above', { align: 'center', size: 22 });
      for (const [r, c, n] of [
        [BEND + TRACK / 2, k.pen.blue, 1 + kBend],
        [BEND - TRACK / 2, k.pen.green, 1 - kBend],
      ]) {
        k.line(arcs(r, 1), { color: k.c.mute, width: 1.2, dash: true, smooth: true });
        if (p > 0.02) k.line(arcs(r, p), { color: c[0], width: 4, smooth: true });
      }
      k.poly(quad(-0.8, 3.4, -0.65, 0.65), { fill: k.c.bg });
      for (const f of [0, 2.6])
        for (const s of [-1, 1])
          k.poly(quad(f - 0.32, f + 0.32, s * 0.75 - 0.13, s * 0.75 + 0.13), {
            fill: s > 0 ? k.pen.green[0] : k.pen.blue[0],
            stroke: null,
          });
      const turns = s => ((p * (1 + s * kBend) * BEND * Math.PI) / 2 / (2 * Math.PI * WHEEL)).toFixed(1);
      k.text(800, 385, `Left: ${turns(1)} turns`, { align: 'center', size: 24, color: k.pen.blue[0] });
      k.text(800, 420, `Right: ${turns(-1)} turns`, { align: 'center', size: 24, color: k.pen.green[0] });
    },
    share(k, v) {
      // riding along with the top small gear, looking down on it: a gear between two racks
      const X = 800,
        Y = 345,
        R = 46,
        th = roll(v) * rad,
        pitch = (2 * Math.PI * R) / SMALL,
        base = 272,
        S = 78,
        sides = [
          [-1, 1 + v.k, k.pen.blue, 'Left'],
          [1, 1 - v.k, k.pen.green, 'Right'],
        ];
      k.text(X, 54, 'Speeds, from above', { align: 'center', size: 22 });
      for (const [s, u, pen, name] of sides) {
        const wave = y => {
          const f = Math.abs((((((y - Y - s * R * th) / pitch) % 1) + 1) % 1) - 0.5) * 2;
          return 4 - 8 * Math.max(0, Math.min(1, (f - 0.32) / 0.34));
        }; // a gap faces the gear's tooth
        const edge = Array.from({ length: 61 }, (_, i) => {
          const y = Y - 60 + i * 2;
          return [X + s * (R - wave(y)), y];
        });
        k.poly([...edge, [X + s * 78, Y + 60], [X + s * 78, Y - 60]], { fill: pen[1], stroke: pen[0], width: 1.5 });
        if (Math.abs(u) > 0.04)
          k.freeArrow(
            [
              [X + s * 72, base],
              [X + s * 72, base - S * u],
            ],
            { color: pen[0], width: 4 },
          );
        else k.circle(X + s * 72, base, 4, { fill: pen[0], stroke: null });
        k.text(X + s * 84, 410, name, { align: 'center', size: 20, color: pen[0] });
        k.text(X + s * 84, 442, speed(u), { align: 'center', size: 24, color: pen[0] });
      }
      k.line(
        [
          [X - 72, base - S * (1 + v.k)],
          [X + 72, base - S * (1 - v.k)],
        ],
        { color: k.c.mute, width: 1.5, dash: true },
      );
      k.freeArrow(
        [
          [X, base],
          [X, base - S],
        ],
        { color: k.pen.yellow[0], width: 4 },
      );
      k.poly(
        teeth(SMALL, R, 0, 4).map(([x, y]) => [
          X + x * Math.cos(th) - y * Math.sin(th),
          Y + x * Math.sin(th) + y * Math.cos(th),
        ]),
        { fill: k.pen.red[1], stroke: k.pen.red[0], width: 1.5 },
      );
      k.circle(X, Y, 8, { fill: k.pen.yellow[1] });
      k.text(X, 410, 'Ring', { align: 'center', size: 20, color: k.pen.yellow[0] });
      k.text(X, 442, speed(1), { align: 'center', size: 24, color: k.pen.yellow[0] });
    },
    note: k => k.text(40, 50, 'Gears drawn oversize,\ncase cut away', { size: 18, color: k.c.mute }),
  },
  steps: [
    {
      say: 'In a bend, the outer wheel rolls further. It has to turn faster.',
      draw: ['wheels', 'wheelNames', 'bend'],
      to: { c: -720 },
      dur: 6,
    },
    {
      say: 'So the axle is cut in two. Each half ends in a *gear*.',
      hide: ['bend', 'wheelNames'],
      draw: ['axles', 'note'],
      to: { k: 0, q: -720 * kBend },
    },
    {
      say: 'The engine turns a big *ring*. It isn’t fixed to either half.',
      draw: ['ring', 'drive', 'driveName', 'ringName'],
      to: { e: 360 },
      dur: 4,
    },
    {
      say: '*Small gears* ride on the ring. Going straight, they push both halves equally.',
      hide: ['driveName', 'ringName', 'wheels'],
      draw: ['small', 'smallName', 'share'],
      look: { zoom: 1.85 },
      to: { c: -360 },
      dur: 4,
    },
    {
      guess: {
        ask: 'Now the car turns right. What happens to the two wheels?',
        options: [
          { t: 'Left speeds up, right slows down', ok: true },
          { t: 'The right one slows, the left stays the same' },
          { t: 'Both slow down equally' },
        ],
      },
      say: 'In a right bend they also *roll*. Left gains exactly what right loses.',
      hide: 'smallName',
      to: { k: 0.5, q: -720 * kBend + 180 },
      dur: 0.8,
      run: s => s.to({ c: 0 }, { dur: 5, ease: u => u }),
    },
    {
      say: 'The catch: a wheel on ice can take *all* the spin.',
      draw: 'wheels',
      look: { zoom: 1.25 },
      to: { k: 1, c: 0 },
      dur: 1,
      run: s => s.to({ c: 360 }, { dur: 4, ease: u => u }),
    },
  ],
  play: [
    {
      of: 'k',
      min: -1,
      max: 1,
      step: 0.1,
      label: 'Bend',
      show: x => (Math.abs(x) < 0.01 ? 'straight' : `${x > 0 ? 'right' : 'left'} ${Math.round(Math.abs(x) * 100)}%`),
    },
    { of: 'c', min: 0, max: 720, step: 2, label: 'Ring', unit: '°', loop: 8 },
  ],
  live: v => {
    const n = Math.round(Math.abs(v.k) * 100),
      [slow, fast] = v.k > 0 ? ['right', 'left'] : ['left', 'right'];
    return n === 0
      ? 'Straight road. The small gears don’t roll, and both wheels match the ring.'
      : n <= 20
        ? `A real ${slow} bend. The ${fast} wheel gains ${n}% and the ${slow} wheel loses ${n}%.`
        : n < 100
          ? `Sharper than a car can steer: the ${fast} wheel is slipping.`
          : `The ${slow} wheel stands still. The ${fast} wheel spins at twice the ring’s speed.`;
  },
  check: [
    {
      ask: 'The ring turns 100 times. The left wheel turns 130 times. How many times does the right one turn?',
      hint: 'What one wheel gains, the other loses.',
      options: [
        {
          t: '70 times',
          ok: true,
          why: 'Yes. Left gained 30, so right lost 30. The middle of the two is always the ring.',
        },
        { t: '100 times', why: 'That is the ring. If one wheel is ahead of the ring, the other has to be behind it.' },
        { t: '130 times', why: 'Both wheels turn the same only on a straight road, and then both match the ring.' },
      ],
    },
  ],
};
