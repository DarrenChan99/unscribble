// A five-pin lock, cut open along its length. x runs into the lock (the key goes in toward +x), y away, z up. The plug turns about the x axis.
// p = the hand: 0 to 100 pushes the key in, 100 to 190 turns it. e = how far cut 3 is off, in cutting steps (0 = the right key).
// j = a small test twist, in degrees. The slack in a real lock allows a degree or two.
// Sizes follow a common house lock: 1 unit is about 6.35 mm, so the plug is 12.7 mm across and the pins sit 4 mm apart.
const R = 1,
  LEN = 4.5,
  TOP = 2.6,
  PIN = 0.17,
  DRIVER = 0.75; // plug radius (so z = R is the shear line), length, top of the spring holes
const REST = -0.2,
  FULL = 0.42,
  IN = 4.7,
  TIP = 4.35; // where a pin's tip sits with no key, height of an uncut key, how far the key travels
const X = [0.92, 1.54, 2.16, 2.78, 3.4],
  CUT = [0.12, 0.32, -0.02, 0.24, 0.04]; // where the pins are, how high each cut of the right key is
const KEYPIN = CUT.map(z => R - z); // the locksmith's rule: pin length + cut height = the shear line
const STEP = 0.13,
  rad = Math.PI / 180,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const cut = (i, v) => CUT[i] + (i === 2 ? v.e * STEP : 0);
// top edge of the key, x measured from its shoulder: each cut has a flat floor and sloping sides, and the tip is a ramp
const edge = (x, v) =>
  Math.min(FULL, -0.3 + (TIP - x) * 0.95, ...X.map((c, i) => cut(i, v) + Math.max(0, Math.abs(x - c) - 0.06) * 0.9));
const slide = v => -(1 - clamp(v.p / 100)) * IN; // 0 when the shoulder meets the lock
const tip = (i, v) => {
  const x = X[i] - slide(v);
  return x > TIP ? REST : Math.max(REST, edge(x, v));
};
const split = (i, v) => tip(i, v) + KEYPIN[i]; // where the two pins of a stack meet
const clear = (i, v) => Math.abs(split(i, v) - R) < 0.012;
const free = v => X.every((_, i) => clear(i, v));
const turn = v => {
  const t = clamp(v.p - 100, 0, 90) + v.j;
  return free(v) ? t : Math.min(t, 2);
};
const slab = (w, xz, y0, y1, o) =>
  w.prism(
    xz.map(([x, z]) => [-x, z]),
    y1 - y0,
    { at: [0, y0, 0], axis: 'y', ...o },
  );
const arc = (r, a, b, n = 16, y = 0, z = 0) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = (a + ((b - a) * i) / n) * rad;
    return [y + r * Math.cos(t), z + r * Math.sin(t)];
  });
const plugged = (w, v, f) => w.turn('x', turn(v), f); // everything that turns with the plug
const ARM = 0.62;

export default {
  kind: 'explain',
  title: 'How a key opens a pin tumbler lock',
  keep: 'Each cut lifts its pins to one exact height. When every split lines up with the edge of the plug, the plug can turn.',
  vars: { p: 0, e: 0, j: 0 },
  view: { yaw: -24, pitch: 16 },
  room: [20, 30, 920, 490],
  world: {
    shell: w =>
      w.prism([...arc(R + 0.01, 90, -90), ...arc(1.4, -90, 65), [0.5, TOP + 0.2], [0, TOP + 0.2]], LEN, {
        at: [0, 0, 0],
        axis: 'x',
        fill: w.k.pen.gray?.[1] || w.k.c.mute,
      }),
    holes: w => {
      for (const x of X)
        for (const s of [-1, 1])
          w.line([x + s * 0.2, -0.005, R], [x + s * 0.2, -0.005, TOP], {
            width: 1.2,
            hidden: 'none',
            color: w.k.c.mute,
          });
    },
    shellName: w => w.label('Shell (never moves)', [0, 0, 2], { off: [-104, 0] }),
    plug: (w, v) =>
      plugged(w, v, () => {
        w.cyl([0, 0, 0], [LEN, 0, 0], R, { glass: true, fill: w.k.pen.violet[1] });
        w.mesh(
          [
            [
              [-0.01, -0.11, -0.78],
              [-0.01, 0.11, -0.78],
              [-0.01, 0.11, 0.47],
              [-0.01, -0.11, 0.47],
            ],
          ],
          { fill: w.k.c.ink },
        );
      }),
    plugName: w => w.label('Plug (turns)', [0, 0, -0.7], { off: [-120, 0], color: w.k.pen.violet[0] }),
    tail: (w, v) =>
      plugged(w, v, () => {
        w.cyl([LEN, 0, 0], [LEN + 0.2, 0, 0], 0.3, { fill: w.k.pen.violet[1] });
        w.box([LEN + 0.26, 0, ARM / 2], [0.12, 0.22, ARM + 0.2], { fill: w.k.pen.violet[1] });
        w.cyl([LEN + 0.3, 0, ARM], [LEN + 0.62, 0, ARM], 0.08, { fill: w.k.pen.violet[1] });
      }),
    bolt: (w, v) => {
      const y = -ARM * Math.sin(turn(v) * rad);
      w.prism(
        [
          [y - 0.3, -0.3],
          [y + 1.9, -0.3],
          [y + 1.9, 0.95],
          [y - 0.3, 0.95],
        ],
        0.2,
        {
          at: [LEN + 0.4, 0, 0],
          axis: 'x',
          fill: w.k.c.bg,
          holes: [
            [
              [y - 0.1, -0.12],
              [y + 0.1, -0.12],
              [y + 0.1, 0.76],
              [y - 0.1, 0.76],
            ],
          ],
        },
      );
    },
    boltName: (w, v) => w.label('Bolt', [LEN + 0.6, 1.4 - ARM * Math.sin(turn(v) * rad), 0.95], { off: [22, -20] }),
    keypins: (w, v) =>
      plugged(w, v, () =>
        X.forEach((x, i) => {
          const z = tip(i, v);
          w.cyl([x, 0, z], [x, 0, z + 0.13], 0.02, { r2: PIN, fill: w.k.pen.blue[1] });
          w.cyl([x, 0, z + 0.13], [x, 0, split(i, v)], PIN, { fill: w.k.pen.blue[1] });
        }),
      ),
    drivers: (w, v) =>
      X.forEach((x, i) => {
        const z = split(i, v);
        w.cyl([x, 0, z], [x, 0, z + DRIVER], PIN, { fill: w.k.pen.red[1] });
      }),
    springs: (w, v) =>
      X.forEach((x, i) => {
        const z = split(i, v) + DRIVER;
        w.curve(
          t => [
            x + 0.14 * Math.cos(t * 10 * Math.PI),
            -0.02 - 0.14 * Math.abs(Math.sin(t * 10 * Math.PI)),
            z + (TOP - z) * t,
          ],
          { n: 90, width: 1.5, hidden: 'none' },
        );
      }),
    pinNames: (w, v) => {
      w.label('Spring', [X[0], 0, 2.3], { off: [-120, 0] });
      w.label('Driver pin', [X[0], 0, split(0, v) + 0.78], { off: [-120, 0], color: w.k.pen.red[0] });
      w.label('Key pin', [X[0], 0, tip(0, v) + 0.4], { off: [-120, 0], color: w.k.pen.blue[0] });
    },
    shear: w =>
      w.line([-0.25, -0.16, R], [LEN + 0.25, -0.16, R], {
        color: w.k.pen.green[0],
        width: 3,
        dash: true,
        hidden: 'show',
      }),
    shearName: w => w.label('Edge of the plug', [-0.25, -0.16, R], { off: [-84, -6], color: w.k.pen.green[0] }),
    shearHigh: w => w.label('Edge of the plug', [-0.25, -0.16, R], { off: [-70, -66], color: w.k.pen.green[0] }),
    marks: (w, v) =>
      X.forEach((x, i) => w.dot([x, -0.2, R], { r: 6, color: w.k.pen[clear(i, v) ? 'green' : 'red'][0] })),
    key: (w, v) =>
      plugged(w, v, () => {
        const d = slide(v),
          n = 110,
          up = Array.from({ length: n + 1 }, (_, i) => {
            const x = (TIP * i) / n;
            return [x + d, edge(x, v)];
          });
        slab(w, [[d, -0.72], ...up, [TIP + d, -0.45], [TIP - 0.3 + d, -0.72]], -0.11, 0.11, {
          fill: w.k.pen.yellow[1],
        });
        slab(
          w,
          [[d, 0.66], [d - 0.3, 0.66], ...arc(1.6, 40, 320, 32, d - 1.95, -0.12), [d - 0.3, -0.9], [d, -0.9]],
          -0.14,
          0.14,
          { fill: w.k.pen.yellow[1], holes: [arc(0.32, 0, 345, 15, -(d - 2.85), -0.12)] },
        );
      }),
    wrong: (w, v) =>
      w
        .arrow([X[2], -0.12, -0.42], [X[2], -0.12, cut(2, v) - 0.06], { color: w.k.pen.red[0] })
        .label('Cut too shallow', [X[2], -0.12, -0.42], { off: [0, 96], color: w.k.pen.red[0] }),
  },
  flat: { note: k => k.text(24, 462, 'Lock cut open,\nplug drawn see-through', { size: 18, color: k.c.mute }) },
  steps: [
    {
      say: 'A round *plug* sits in a fixed shell. Turn it and the bolt moves.',
      draw: ['shell', 'plug', 'tail', 'bolt', 'shellName', 'plugName', 'boltName', 'note'],
      look: { zoom: 1.95, center: [1.9, 0, 0.7] },
    },
    {
      say: 'But springs push pins across the edge of the plug. *It’s stuck.*',
      hide: ['shellName', 'plugName', 'boltName'],
      draw: ['holes', 'keypins', 'drivers', 'springs', 'pinNames', 'shear', 'shearName', 'marks'],
      run: s => {
        s.to({ j: 2 }, { dur: 0.3 });
        s.to({ j: 0 }, { dur: 0.3 });
      },
    },
    {
      say: 'The key slides in. Its cuts push every stack up.',
      hide: ['pinNames', 'shearName'],
      draw: ['key', 'shearHigh'],
      look: { zoom: 1.5, center: [0.3, 0, 0.5] },
      to: { p: 100 },
      dur: 4,
    },
    {
      guess: {
        ask: 'Four cuts are right and one is a little too shallow. What happens?',
        options: [
          { t: 'It stays locked', ok: true },
          { t: 'It turns, but stiffly' },
          { t: 'It turns part of the way' },
        ],
      },
      say: 'One wrong cut, and one pin still crosses the edge. *Still stuck.*',
      draw: 'wrong',
      look: { zoom: 1.6, center: [0.6, 0, 0.6] },
      to: { e: 2 },
      dur: 1.2,
    },
    { say: 'The right cuts: every split sits *exactly at the edge*.', hide: 'wrong', to: { e: 0 }, dur: 1.2 },
    {
      say: 'Nothing crosses now. The plug turns and pulls the *bolt* back.',
      hide: ['shearHigh', 'shear'],
      draw: 'boltName',
      look: { yaw: -42, pitch: 20, zoom: 1.5, center: [0.5, 0, 0.5] },
      to: { p: 190 },
      dur: 3,
    },
  ],
  play: [
    {
      of: 'p',
      min: 0,
      max: 190,
      step: 1,
      label: 'Push, then twist',
      show: x => (x < 100 ? `${Math.round(x)}% in` : x < 101 ? 'all in' : 'twist'),
      loop: 9,
    },
    {
      of: 'e',
      min: -1,
      max: 2,
      step: 1,
      label: 'Middle cut',
      show: x => (x === 0 ? 'right' : x > 0 ? 'too shallow' : 'too deep'),
    },
  ],
  live: v => {
    const n = X.filter((_, i) => !clear(i, v)).length;
    if (v.p >= 100 && n)
      return `${v.e > 0 ? 'The middle key pin sticks up' : 'The middle driver pin hangs down'} across the edge. The plug can’t turn.`;
    return n
      ? `${n} of 5 stacks ${n === 1 ? 'crosses' : 'cross'} the edge. The plug can’t turn.`
      : v.p > 101
        ? 'Key pins turn with the plug. Driver pins stay behind.'
        : 'All 5 splits are at the edge. Now it can turn.';
  },
  check: [
    {
      ask: 'You push all five pin stacks as high as they go. Does the plug turn?',
      hint: 'What crosses the edge when a stack is too high?',
      options: [
        {
          t: 'Yes, nothing is left in the plug',
          why: 'The long key pins are still in the plug’s holes. Pushed too high, they stick out over the edge.',
        },
        {
          t: 'No, key pins cross the edge now',
          ok: true,
          why: 'Yes. Too high is as bad as too low. The split has to sit exactly at the edge.',
        },
        {
          t: 'Only if the springs are weak',
          why: 'Springs push the pins down. What stops the turn is a pin across the edge.',
        },
      ],
    },
  ],
};
