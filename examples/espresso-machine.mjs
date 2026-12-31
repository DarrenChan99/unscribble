// Direct lever concept, mm. 180 × 260 base, 110 diameter boiler, 51 mm basket.
export const vars = { open: { min: 0, max: 100, value: 0, label: 'Pull apart', unit: ' %', step: 1 } };
export default (d, v) => {
  d.setup({ message: 'The lever pushes a piston that forces hot water through ground coffee.' });
  d.title('How a lever espresso machine works');
  const t = v.open / 100;
  d.scene3({ yaw: 28, pitch: 16, ground: -65 * t, fit: [25, 85, 1050, 580], cut: [0, -1, 0, 0] }, s => {
    const part = (name, fill = 'gray', cut = false) => ({ name, fill, cut });
    const steel = part('frame'),
      dark = part('grip', 'mute');
    const cyl = (y, r, a, b, o) => s.cyl('z', [0, y], r, a, b, o);
    const layer = (h, f) => s.in({ at: [0, 0, h * t] }, f);
    layer(-65, () => {
      for (const x of [-70, 70]) for (const y of [-46, 155]) s.cyl('z', [x, y], 10, 0, 9, dark);
      s.box(-90, -70, 9, 180, 260, 18, steel);
      cyl(0, 60, 27, 31, dark);
      for (let i = -4; i <= 4; i++) {
        let w = Math.sqrt(54 ** 2 - (11 * i) ** 2);
        s.rod([-w, i * 11, 32], [w, i * 11, 32], 2, steel);
      }
      cyl(115, 64, 27, 47, steel);
      const boiler = part('boiler', 'red');
      cyl(115, 55, 47, 245, boiler);
      for (const z of [50, 232]) cyl(115, 58, z, z + 9, steel);
      cyl(115, 39, 245, 254, steel);
      cyl(115, 23, 254, 271, dark);
      s.tube(
        [
          [-54, 115, 211],
          [-85, 115, 211],
          [-98, 95, 185],
          [-107, 44, 70],
        ],
        5,
        steel,
      );
      s.cyl('x', [115, 211], 14, -96, -74, dark);
      s.label('boiler', '1  Boiler', { note: 'heats the water', color: 'red', side: 'left' });
    });
    layer(20, () => {
      s.cyl('y', [0, 207], 16, 35, 70, steel);
      cyl(0, 38, 159, 258, { ...part('group', 'gray', true), bore: 26 });
      cyl(0, 43, 152, 166, { ...part('rim', 'gray', true), bore: 26 });
      cyl(0, 26, 166, 222, part('water', 'blue', true));
      s.label('water', '2  Brew chamber', { note: 'holds hot water', side: 'right', color: 'blue' });
    });
    layer(100, () => {
      const p = part('piston', 'yellow');
      cyl(0, 26, 222, 242, p);
      cyl(0, 10, 242, 302, p);
      s.rod([0, 39, 288], [0, -172, 350], 8, steel);
      s.limb([0, -172, 350], [0, -276, 381], 13, 16, dark);
      s.cyl('x', [0, 300], 12, -15, 15, p);
      s.label('piston', '3  Piston', { note: 'driven by the lever', color: 'yellow', side: 'right' });
    });
    layer(-23, () => {
      s.lathe(
        [
          [0, 108],
          [9, 108],
          [9, 118],
          [30, 126],
          [35, 152],
          [40, 152],
          [40, 159],
          [26, 159],
          [26, 130],
          [0, 130],
          [0, 108],
        ],
        { axis: 'z', ...part('basket', 'gray', true) },
      );
      cyl(0, 25.5, 130, 150, part('coffee', 'yellow', true));
      s.rod([0, -29, 137], [0, -72, 132], 8, steel);
      s.limb([0, -72, 132], [0, -174, 122], 12, 15, dark);
      s.label('coffee', '4  Coffee puck', { note: 'inside the portafilter', side: 'left', color: 'yellow' });
    });
    if (t > 0)
      s.path([
        [0, 0, 35 - 65 * t],
        [0, 0, 302 + 100 * t],
      ]);
  });
  d.notes([
    { head: 'Fill', text: 'Raising the lever lets hot water enter the chamber.', color: 'blue' },
    { head: 'Press', text: 'The piston forces hot water through the coffee.', color: 'yellow' },
    { head: 'Cutaway', text: 'Simplified direct-lever design. Linkage and valves omitted.' },
  ]);
};
