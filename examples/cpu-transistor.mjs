// Ideal long-channel planar nMOS, with source and body grounded. This is a
// teaching model, not a process specification. Ignore leakage and modulation.
const vt = 0.4,
  drain = 0.05,
  k = 1; // V, V, mA/V²
const current = gate => {
  const over = Math.max(gate - vt, 0),
    v = Math.min(drain, over);
  return k * (over - v / 2) * v * 1000; // μA
};
export const vars = { gate: { min: 0, max: 1, step: 0.1, value: 0.8, label: 'Gate voltage', unit: ' V' } };

export default (d, { gate }) => {
  const on = gate > vt;
  d.setup({
    message:
      'An insulated gate attracts electrons to the surface, creating a conducting path between source and drain.',
  });
  d.title('A transistor opens a path with an electric field');
  d.text(40, 86, 'Planar nMOS   ·   idealized CPU switch, enlarged cross section', { color: 'mute' });
  d.scene3({ yaw: 22, pitch: 21, fit: [22, 160, 715, 370] }, s => {
    // The channel hugs the top of the p-type body, just below the oxide.
    s.prism(
      [
        [-90, -52],
        [90, -52],
        [90, 0],
        [72, 0],
        [72, -20],
        [32, -20],
        [32, 0],
        [-32, 0],
        [-32, -20],
        [-72, -20],
        [-72, 0],
        [-90, 0],
      ],
      'y',
      0,
      65,
      { name: 'body', fill: 'red' },
    );
    for (const side of [-1, 1]) {
      const name = side < 0 ? 'source' : 'drain';
      s.box(side * 52 - 20, 0, -20, 40, 65, 20, { name, fill: 'blue' });
      s.box(side * 52 - 10, 12, 0, 20, 41, 37, { name: name + ' contact' });
      s.box(side * 65 - 26, 8, 37, 52, 49, 6, { name: name + ' contact' });
    }
    s.box(-35, 0, 0, 70, 65, 4, { name: 'oxide', fill: 'yellow' });
    s.box(-32, 0, 4, 64, 65, 17, { name: 'gate', fill: 'violet' });
    s.box(-10, 15, 21, 20, 35, 42, { name: 'gate', fill: 'violet' });
    if (on) {
      // Draw charge as a band on the exposed section, not a literal channel depth.
      const depth = 4 + 8 * (gate - vt);
      s.box(-32, -0.6, -depth, 64, 0.6, depth, { name: 'channel', fill: 'blue' });
      s.line(
        [
          [-29, -2, -depth / 2],
          [29, -2, -depth / 2],
        ],
        { color: 'blue', width: 3, arrow: true },
      );
    }
    s.label('source', 'Source', { note: '0 V', color: 'blue' });
    s.label('drain', 'Drain', { note: '+0.05 V', color: 'blue' });
    s.label('gate', 'Gate', { note: +gate.toFixed(1) + ' V', color: 'violet' });
    s.label('body', 'p-type body', { color: 'red' });
    s.label('oxide', 'Insulator', { color: 'yellow' });
  });
  const plot = v => [791 + 245 * v, 422 - 7 * current(v)];
  d.text(914, 170, 'Drain current', { align: 'center' });
  d.freeArrow(
    [
      [791, 422],
      [791, 205],
    ],
    { width: 1.5 },
  );
  d.freeArrow(
    [
      [791, 422],
      [1060, 422],
    ],
    { width: 1.5 },
  );
  d.line(
    [
      [785, 282],
      [797, 282],
    ],
    { width: 1 },
  );
  d.text(807, 270, '20 μA', { size: 18, color: 'mute' });
  d.line(
    [
      [889, 422],
      [889, 253],
    ],
    { dash: true, color: 'gray', width: 1.2 },
  );
  d.text(889, 222, 'Threshold', { align: 'center', size: 18 });
  d.line(
    Array.from({ length: 101 }, (_, i) => plot(i / 100)),
    { width: 3, color: 'violet', roughness: 0 },
  );
  d.circle(...plot(gate), 7, { fill: 'violet', stroke: 'violet' });
  for (const x of [0, vt, 1]) d.text(plot(x)[0], 436, x + ' V', { size: 18, align: 'center' });
  d.text(916, 482, (on ? 'On' : 'Off') + '   ·   ' + +current(gate).toFixed(2) + ' μA', {
    color: 'violet',
    align: 'center',
    size: 23,
  });
  d.notes(
    [
      {
        head: 'Below 0.4 V',
        color: 'red',
        text: 'The source and drain are separated by p-type silicon. This simple model ignores leakage.',
      },
      {
        head: 'Above 0.4 V',
        color: 'blue',
        text: 'Electrons gather under the insulator. The arrow shows electrons moving toward the positive drain.',
      },
      {
        head: 'An example, at fixed drain bias',
        color: 'violet',
        text: 'The gate controls the current without touching the channel. This example uses a gain factor of 1 mA/V².',
      },
    ],
    { y: 575 },
  );
};
