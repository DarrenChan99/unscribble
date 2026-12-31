// Conceptual hand grinder, approximately 55 mm diameter and 160 mm tall.
export const vars = { open: { min: 0, max: 100, value: 35, label: 'Pull apart', unit: ' %', step: 1 } };
export default (d, v) => {
  d.setup({ message: 'The crank turns a shaft and burr, grinding beans into the catch cup.' });
  d.title('How a hand grinder works');
  const t = v.open / 100;
  d.scene3({ yaw: 30, pitch: 20, ground: -32 * t, fit: [25, 85, 1050, 580], cut: [0, -1, 0, 0] }, s => {
    const p = (name, fill = 'gray', cut = true) => ({ name, fill, cut });
    const zc = (r, a, b, o) => s.cyl('z', [0, 0], r, a, b, o);
    // Lower cup remains a single hollow part.
    s.in({ at: [0, 0, -32 * t] }, () => {
      s.lathe(
        [
          [0, 0],
          [27, 0],
          [27, 48],
          [24, 48],
          [24, 4],
          [0, 4],
          [0, 0],
        ],
        { axis: 'z', ...p('cup', 'gray') },
      );
      zc(23, 4, 13, p('grounds', 'yellow'));
      s.label('cup', '4  Catch cup', { note: 'collects grounds', side: 'left' });
    });
    // The housing contains the outer stationary burr and hopper.
    s.lathe(
      [
        [24, 48],
        [27, 48],
        [27, 145],
        [25, 145],
        [25, 90],
        [19, 72],
        [19, 58],
        [24, 58],
        [24, 48],
      ],
      { axis: 'z', ...p('body', 'gray') },
    );
    s.lathe(
      [
        [12, 61],
        [19, 61],
        [21, 83],
        [19, 87],
        [14, 70],
        [12, 61],
      ],
      { axis: 'z', ...p('outer burr', 'blue') },
    );
    s.label('body', '1  Hopper', { note: 'holds beans', side: 'left' });
    s.label('outer burr', '3  Outer burr', { note: 'fixed', color: 'blue', side: 'left' });
    // Beans are schematic individual solids in the hopper.
    for (const [x, y, z] of [
      [-13, 5, 101],
      [10, 8, 106],
      [2, 14, 117],
      [-7, 14, 128],
      [15, 4, 129],
      [-16, 3, 120],
    ])
      s.ball(x, y, z, [4, 3, 5], p('beans', 'yellow'));
    s.label('beans', 'Beans', { color: 'yellow', side: 'right' });
    // Shaft, rotating inner burr and crank move together as one assembly.
    s.in({ at: [0, 0, 55 * t] }, () => {
      zc(3, 60, 164, p('crank', 'mute', false));
      s.lathe(
        [
          [3, 61],
          [11, 61],
          [16, 82],
          [12, 85],
          [3, 85],
          [3, 61],
        ],
        { axis: 'z', ...p('inner burr', 'red') },
      );
      s.rod([0, 0, 163], [0, -60, 163], 4, p('crank', 'mute', false));
      s.limb([0, -60, 163], [0, -60, 181], 7, 7, p('crank', 'mute', false));
      s.label('crank', '2  Crank & shaft', { note: 'turns burr', side: 'right' });
      s.label('inner burr', 'Inner burr', { note: 'rotates', color: 'red', side: 'right' });
    });
    if (t > 0)
      s.path([
        [0, 0, 8 - 32 * t],
        [0, 0, 175 + 55 * t],
      ]);
  });
  d.notes([
    { head: 'Turn', text: 'The crank rotates the center burr.', color: 'red' },
    { head: 'Grind', text: 'Beans pass through the narrowing gap between burrs.', color: 'blue' },
    { head: 'Collect', text: 'Ground coffee falls into the removable cup.', color: 'yellow' },
  ]);
};
