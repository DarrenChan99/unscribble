// One cylinder of a petrol engine, cut in half down the middle. x right, y away, z up. The crankshaft runs along y through the origin.
// a = crank angle in degrees, 0 at the top of the intake stroke. One full cycle is 720.
// The story starts below 0 so that it ends inside the slider's 0 to 720.
const R = 1,
  L = 2.5,
  HEAD = 4.15,
  rad = Math.PI / 180; // crank radius, rod length, underside of the head
const cyc = a => (a === 720 ? 719.99 : ((a % 720) + 720) % 720),
  stroke = a => Math.min(3, Math.floor(cyc(a) / 180));
const pin = a => [R * Math.sin(a * rad), 0, R * Math.cos(a * rad)];
const wrist = a => pin(a)[2] + Math.sqrt(L * L - pin(a)[0] ** 2); // height of the piston's pin: the real slider-crank formula
const crown = a => wrist(a) + 0.4; // top of the piston. Gap at the top .25, at the bottom 2.25: squeezed 9 to 1
const lift = (a, s) => (stroke(a) === s ? 0.34 * Math.sin(cyc(a) * rad) ** 2 : 0);
const NAMES = ['Intake', 'Compression', 'Power', 'Exhaust'];
const ink = (k, s) => k.pen[['blue', 'violet', 'red', 'green'][s]];
const hex = (p, q, t) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(p.slice(i, i + 2), 16) * (1 - t) + parseInt(q.slice(i, i + 2), 16) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const clamp = x => Math.max(0, Math.min(1, x));

const slab = (w, xz, y0, y1, o) =>
  w.prism(
    xz.map(([x, z]) => [-x, z]),
    y1 - y0,
    { at: [0, y0, 0], axis: 'y', ...o },
  );
// a port: from the valve seat up and out through the side of the head. side -1 = intake (left), 1 = exhaust (right)
const bend = (x0, z0, x1, z1) =>
  Array.from({ length: 9 }, (_, i) => {
    const t = (i / 8) * 90 * rad;
    return [x0 + (x1 - x0) * (1 - Math.cos(t)), z0 + (z1 - z0) * Math.sin(t)];
  });
const inner = s => bend(0.2 * s, 4.4, 1.5 * s, 5.1),
  outer = s => bend(0.82 * s, 4.3, 1.5 * s, 4.6);
const flip = p => [...p].reverse();

// 16 bits of gas. Each has a place in the cylinder, and a way in and a way out through the ports.
const N = 16,
  bits = Array.from({ length: N }, (_, i) => ({
    x: 0.8 * Math.sin(i * 2.4) * Math.sqrt((i + 0.5) / N),
    y: 0.8 * Math.cos(i * 2.4) * Math.sqrt((i + 0.5) / N),
    h: (((i * 7) % N) + 0.5) / N,
  }));
const through = (s, u, end) => {
  const P = [[1.75 * s, 0, 4.86], [1.2 * s, 0, 4.82], [0.7 * s, 0, 4.6], [0.62 * s, 0, 4.2], end],
    q = clamp(u) * 3.999,
    i = Math.floor(q),
    f = q - i;
  return P[i].map((v, j) => v + (P[i + 1][j] - v) * f);
};

const block = w => w.k.pen.gray?.[1] || w.k.c.mute;
export default {
  kind: 'explain',
  title: 'How a four-stroke engine works',
  keep: 'Suck, squeeze, bang, blow: two turns of the crank, and only the bang pushes.',
  vars: { a: -990 },
  view: { yaw: 22, pitch: 14 },
  room: [20, 24, 650, 500],
  world: {
    flywheel: (w, v) =>
      w
        .turn('y', v.a, () => {
          w.cyl([0, 1.2, 0], [0, 1.5, 0], 1.6, { fill: w.k.pen.yellow[1] });
          for (const t of [0, 90, 180, 270])
            w.turn('y', t, () => w.line([0, 1.19, 0.3], [0, 1.19, 1.55], { hidden: 'none', width: 1.6 }));
        })
        .label('Flywheel', [1.6, 1.2, -0.5], { off: [48, 10], color: w.k.pen.yellow[0] }),
    crank: (w, v) => {
      w.turn('y', v.a, () => {
        w.cyl([0, 0.45, 0], [0, 1.2, 0], 0.25, { fill: w.k.c.mute });
        w.cyl([0, 0.13, 0], [0, 0.2, 0], 0.25, { fill: w.k.c.mute });
        slab(
          w,
          [
            ...Array.from({ length: 17 }, (_, i) => {
              const t = (180 + (i * 180) / 16) * rad;
              return [1.1 * Math.cos(t), 1.1 * Math.sin(t)];
            }),
            [0.3, 1.1],
            [0.15, 1.25],
            [-0.15, 1.25],
            [-0.3, 1.1],
          ],
          0.2,
          0.45,
          { fill: w.k.pen.yellow[1] },
        );
        w.cyl([0, -0.25, 1], [0, 0.2, 1], 0.17, { fill: w.k.c.mute });
      });
    },
    crankName: w => w.label('Crank', [-1.1, 0.2, -0.5], { off: [-40, 10], color: w.k.pen.yellow[0] }),
    cylinder: w =>
      w.lathe(
        [
          [1, 1.35],
          [1.2, 1.35],
          [1.2, HEAD],
          [1, HEAD],
          [1, 1.35],
        ],
        { sweep: 180, n: 36, fill: block(w), grid: false },
      ),
    rod: (w, v) => {
      const [x, , z] = pin(v.a),
        h = wrist(v.a),
        d = [(0 - x) / L, (h - z) / L],
        n = [d[1], -d[0]],
        at = (t, s) => [x + d[0] * t + n[0] * s, z + d[1] * t + n[1] * s];
      slab(w, [at(0.2, 0.17), at(L, 0.12), at(L, -0.12), at(0.2, -0.17)], -0.1, 0.1, { fill: w.k.pen.yellow[1] });
      w.cyl([x, -0.12, z], [x, 0.12, z], 0.32, { bore: 0.17, fill: w.k.pen.yellow[1] });
    },
    rodName: (w, v) =>
      w.label('Rod', [pin(v.a)[0] * 0.75, 0, wrist(v.a) * 0.25 + pin(v.a)[2] * 0.75], {
        off: [-56, 0],
        color: w.k.pen.yellow[0],
      }),
    piston: (w, v) => {
      const z = crown(v.a);
      w.cyl([0, 0, z - 0.75], [0, 0, z], 0.97, { fill: w.k.pen.yellow[1] });
      for (const d of [0.14, 0.26])
        w.curve(t => [0.975 * Math.cos(t * 2 * Math.PI), 0.975 * Math.sin(t * 2 * Math.PI), z - d], {
          width: 1.4,
          hidden: 'none',
        });
    },
    pistonName: (w, v) => w.label('Piston', [-1, 0, crown(v.a) - 0.4], { off: [-52, 0], color: w.k.pen.yellow[0] }),
    head: w => {
      const o = { fill: block(w) };
      slab(w, [[-1.5, HEAD], [-0.82, HEAD], ...outer(-1)], 0, 0.5, o);
      slab(w, [[0.82, HEAD], [1.5, HEAD], ...flip(outer(1))], 0, 0.5, o);
      slab(w, [[-0.2, HEAD], [0.2, HEAD], ...inner(1), [1.5, 5.4], [-1.5, 5.4], ...flip(inner(-1))], 0, 0.5, o);
      slab(
        w,
        [
          [-1.5, HEAD],
          [1.5, HEAD],
          [1.5, 5.4],
          [-1.5, 5.4],
        ],
        0.5,
        1.1,
        o,
      );
    },
    valves: (w, v) => {
      for (const [s, x] of [
        [0, -0.51],
        [3, 0.51],
      ]) {
        const d = lift(v.a, s),
          c = ink(w.k, s);
        w.cyl([x, 0, 4.2 - d], [x, 0, 5.75 - d], 0.05, { fill: c[0] });
        w.cyl([x, 0, 4.15 - d], [x, 0, 4.3 - d], 0.33, { r2: 0.16, fill: c[1] });
        w.cyl([x, 0, 5.7 - d], [x, 0, 5.78 - d], 0.16, { fill: c[1] });
      }
    },
    plug: w => {
      w.cyl([0, 0, 4.12], [0, 0, 5.5], 0.06, { fill: w.k.c.mute });
      w.cyl([0, 0, 5.4], [0, 0, 5.95], 0.12, { fill: w.k.c.bg });
    },
    plugName: w => w.label('Spark plug', [0, 0, 5.95], { off: [0, -20] }),
    gas: (w, v) => {
      const a = cyc(v.a),
        s = stroke(a),
        z = crown(a),
        red = w.k.pen.red[0],
        gone = w.k.c.mute,
        cold = w.k.pen.blue[0];
      const burnt = s < 2 ? 0 : clamp((a - 360) / 12),
        c = burnt === 0 ? cold : hex(red, gone, clamp((a - 440) / 100));
      if (HEAD - z > 0.02)
        w.cyl([0, 0, z], [0, 0, HEAD], 0.96, {
          glass: true,
          fill: s < 2 ? w.k.pen.blue[1] : hex(w.k.pen.red[1], w.k.c.bg, clamp((a - 440) / 100)),
        });
      bits.forEach((b, i) => {
        const home = [b.x, b.y * 0.9, z + 0.08 + (HEAD - z - 0.16) * b.h];
        // the share of gas inside follows the volume the piston has opened up, so bits enter and leave at the true rate
        const full = (crown(0) - z) / 2,
          turn = (i + 0.5) / N,
          u = s === 0 ? (full - turn * 0.8) / 0.2 : s === 3 ? (full - turn * 0.8) / 0.2 : 1;
        if (u <= 0) return;
        w.dot(u >= 1 ? home : through(s === 3 ? 1 : -1, u, home), { r: 4.5, color: c });
      });
      const f = a > 350 && a < 400 ? 1 - Math.abs(a - 372) / 28 : 0;
      if (f > 0)
        for (let i = 0; i < 7; i++) {
          const t = (180 + i * 30) * rad,
            q = 0.12,
            r = 0.12 + 0.4 * f;
          w.line(
            [q * Math.cos(t), -0.1, 4.08 + q * Math.sin(t) * 0.3],
            [r * Math.cos(t), -0.1, 4.08 + r * Math.sin(t) * 0.5],
            { color: red, width: 3, hidden: 'show' },
          );
        }
    },
    flow: (w, v) => {
      const s = stroke(v.a),
        c = ink(w.k, s)[0];
      if ((s !== 0 && s !== 3) || lift(v.a, s) < 0.05) return;
      if (s === 0)
        w.arrow([-2.7, 0, 4.86], [-1.75, 0, 4.86], { color: c }).label('Fuel + air', [-2.2, 0, 4.86], {
          off: [-36, -24],
          color: c,
        });
      else
        w.arrow([1.65, 0, 4.86], [2.7, 0, 4.86], { color: c }).label('Burnt gas', [2.2, 0, 4.86], {
          off: [10, -24],
          color: c,
        });
    },
    push: (w, v) => {
      const a = cyc(v.a),
        z = crown(a);
      if (a < 385 || a > 520) return;
      w.arrow([0, -1, z + 0.1], [0, -1, z - 1.1], { color: w.k.pen.red[0], width: 6, hidden: 'show' });
    },
  },
  flat: {
    list: (k, v) => {
      const now = stroke(v.a),
        part = cyc(v.a) / 180 - now,
        notes = ['Piston sucks the mix in', 'Piston squeezes it', 'Hot gas pushes', 'Piston sweeps it out'];
      NAMES.forEach((n, i) => {
        const y = 64 + i * 88,
          c = ink(k, i),
          on = i === now;
        k.box('row' + i, 690, y, 240, 72, '', { fill: on ? c[1] : 'transparent', strokeColor: on ? c[0] : k.c.mute });
        k.text(706, y + 12, `${i + 1}  ${n}`, { size: 23, color: on ? c[0] : k.c.mute });
        k.text(706, y + 42, notes[i], { size: 18, color: on ? k.c.ink : k.c.mute });
      });
      k.text(810, 412, `Crank turns: ${(cyc(v.a) / 360).toFixed(1)} of 2`, { size: 22, align: 'center' });
    },
    note: k =>
      k.text(810, 466, 'A petrol (gasoline) engine,\ncut open. The camshaft that\nopens the valves isn’t shown.', {
        size: 18,
        align: 'center',
        color: k.c.mute,
      }),
  },
  steps: [
    {
      say: 'A piston slides up and down. A rod turns that slide into spin.',
      draw: ['cylinder', 'piston', 'rod', 'crank', 'pistonName', 'rodName', 'crankName'],
      to: { a: -780 },
      dur: 2.5,
    },
    {
      say: '*Intake.* A valve opens. The piston drops and sucks in fuel and air.',
      hide: ['rodName', 'crankName', 'pistonName'],
      draw: ['head', 'valves', 'plug', 'gas', 'flow', 'list', 'note'],
      to: { a: -610 },
      dur: 3,
    },
    {
      say: '*Compression.* Both valves shut. The piston squeezes the mix to a ninth.',
      draw: 'plugName',
      to: { a: -380 },
      dur: 3,
    },
    { say: '*Power.* A spark lights it. Hot gas slams the piston down.', draw: 'push', to: { a: -280 }, dur: 3 },
    { say: '*Exhaust.* The other valve opens. The piston pushes the burnt gas out.', to: { a: -80 }, dur: 3 },
    {
      guess: {
        ask: 'Four strokes: intake, compression, power, exhaust. How many of them push the crank?',
        options: [{ t: 'One of the four', ok: true }, { t: 'Two of the four' }, { t: 'All of the four' }],
      },
      say: 'Only one stroke in four pushes. A heavy *flywheel* coasts through the rest.',
      hide: 'plugName',
      draw: 'flywheel',
      to: { a: 285 },
      look: { yaw: 38, pitch: 16 },
      dur: 5,
    },
  ],
  play: { of: 'a', min: 0, max: 720, step: 2, label: 'Crank', unit: '°', loop: 9 },
  live: v =>
    [
      'Intake valve open. The falling piston pulls fuel and air in.',
      'Both valves shut. The rising piston squeezes the mix.',
      'Both valves shut. Burning gas drives the piston down: the only push.',
      'Exhaust valve open. The rising piston pushes burnt gas out.',
    ][stroke(v.a)],
  check: [
    {
      ask: 'The crank turns 3000 times a minute. How often does this cylinder’s spark fire each minute?',
      hint: 'All four strokes together take two turns of the crank.',
      options: [
        {
          t: '750 times',
          why: 'You divided by four strokes. But each stroke is only half a turn, so four strokes take two turns.',
        },
        { t: '1500 times', ok: true, why: 'Yes. One spark for every four strokes, and four strokes take two turns.' },
        {
          t: '3000 times',
          why: 'That is one spark each turn. The second turn has no spark: it pushes gas out and pulls new gas in.',
        },
      ],
    },
  ],
};
