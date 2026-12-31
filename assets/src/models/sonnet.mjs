// Hand grinder, mm. 60 body, 38 conical burr, 90 crank arm.
export const vars = { open: { min: 0, max: 100, value: 100, label: 'Pull apart', unit: ' %', step: 1 } };

export default (d, v) => {
  d.setup({ message: 'The crank spins a cone inside a ring, and the narrowing gap crushes beans.' });
  d.title('Beans are crushed in a gap that narrows');
  d.text(40, 705, 'Cutaway, simplified: springs, bearings and burr mounts left out.', { size: 18, color: 'mute' });
  const t = v.open / 100;
  d.scene3({ yaw: 24, pitch: 17, ground: -122 * t, fit: [20, 90, 760, 540], cut: [0, -1, 0, 0] }, s => {
    const layer = (dz, f) => s.in({ at: [0, 0, dz * t] }, f);
    const circle = (r, z, n = 24) => ({ r, z, n });

    layer(65, () => {
      // crank, comes off the top of the shaft
      const crank = { name: 'crank', fill: 'red', cut: false };
      s.cyl('z', [0, 0], 8, 170, 182, crank);
      s.limb([0, 0, 176], [90, 0, 180], 5, 4, crank);
      s.cyl('z', [90, 0], 4, 180, 190, crank);
      s.lathe(
        [
          [0, 188],
          [8, 188],
          [11, 198],
          [10, 212],
          [6, 218],
          [0, 218],
        ],
        { at: [90, 0, 0], axis: 'z', name: 'knob', fill: 'mute', cut: false },
      );
      s.spin([0, 0, 203], 'z', 48, 200, 330, { color: 'red' });
      s.label([50, 0, 179], '1  Crank', { color: 'red', side: 'right' });
    });

    layer(35, () => {
      s.cyl('z', [0, 0], 31, 150, 161, { name: 'lid', fill: 'gray', bore: 5 });
      s.label('lid', 'Lid', { side: 'left' });
    });

    s.cyl('z', [0, 0], 3.5, 64, 183, { name: 'shaft', fill: 'ink', cut: false });
    s.label([0, 0, 162], '2  Shaft', { side: 'left' });

    // body: hopper, grip and the bearing that keeps the shaft centered
    s.cyl('z', [0, 0], 30, 60, 150, { name: 'body', fill: 'gray', bore: 26.5 });
    s.cyl('z', [0, 0], 26.5, 110, 115, { name: 'body', fill: 'gray', bore: 4 });
    s.label([-29, 0, 135], 'Hopper', { side: 'left' });
    for (const [x, y, z, a] of [
      [-15, 6, 121, 20],
      [13, 8, 121, -35],
      [-7, 14, 128, 60],
      [17, 3, 130, 10],
      [-18, 4, 133, -50],
      [8, 15, 137, 40],
      [-11, 9, 142, 0],
    ])
      s.in({ at: [x, y, z], rot: ['z', a, 'y', 25] }, () =>
        s.ball(0, 0, 0, [7, 5, 4.5], { name: 'beans', fill: 'yellow', cut: false }),
      );
    s.label([15, 3, 130], '3  Beans', { color: 'yellow', side: 'right' });

    layer(-42, () => {
      // ring burr, fixed in the body
      s.lathe(
        [
          [18, 102],
          [26.5, 102],
          [26.5, 78],
          [21, 78],
          [18, 102],
        ],
        { axis: 'z', name: 'ring', fill: 'blue' },
      );
      s.label([24, 0, 90], '4  Ring burr', { color: 'blue', side: 'right' });
    });

    layer(-72, () => {
      // cone burr, turns with the shaft
      const cone = { name: 'cone', fill: 'green', cut: false };
      s.lathe(
        [
          [0, 76],
          [19, 76],
          [19, 80],
          [9, 101],
          [0, 101],
        ],
        { axis: 'z', ...cone },
      );
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI) / 8,
          p = (r, z, da) => [r * Math.cos(a + da), r * Math.sin(a + da), z];
        s.line([p(19.3, 80, 0), p(14.3, 90, 0.2), p(9.3, 101, 0.45)], { color: 'ink', width: 1 });
      }
      s.label([-15, -8, 86], '5  Cone burr', { color: 'green', side: 'left' });
    });

    layer(-90, () => {
      s.cyl('z', [0, 0], 13, 66, 75, { name: 'nut', fill: 'violet', bore: 3.5 });
      s.label([-13, 0, 70], '6  Adjust nut', { color: 'violet', side: 'left' });
    });

    layer(-122, () => {
      s.lathe(
        [
          [0, 0],
          [31, 0],
          [31, 60],
          [28, 60],
          [28, 4],
          [0, 4],
          [0, 0],
        ],
        { axis: 'z', name: 'cup', fill: 'gray' },
      );
      s.lathe(
        [
          [0, 4],
          [27.5, 4],
          [27.5, 14],
          [0, 27],
          [0, 4],
        ],
        { axis: 'z', name: 'grounds', fill: 'yellow' },
      );
      s.label([20, 0, 14], '7  Grounds', { color: 'yellow', side: 'right' });
    });

    if (t > 0)
      s.path([
        [0, 0, 62 - 120 * t],
        [0, 0, 176 + 65 * t],
      ]);
  });
  // close-up of the two burrs, assembled
  d.scene3({ yaw: 0, pitch: 14, fit: [800, 270, 250, 220], cut: [0, -1, 0, 0] }, s => {
    s.lathe(
      [
        [18, 102],
        [26.5, 102],
        [26.5, 78],
        [21, 78],
        [18, 102],
      ],
      { axis: 'z', name: 'ring2', fill: 'blue' },
    );
    s.lathe(
      [
        [0, 76],
        [19, 76],
        [19, 80],
        [9, 101],
        [0, 101],
      ],
      { axis: 'z', name: 'cone2', fill: 'green' },
    );
    s.cyl('z', [0, 0], 3.5, 68, 112, { name: 'shaft2', fill: 'ink', cut: false });
  });
  d.text(815, 180, 'The burrs, up close', { size: 20 });
  d.text(815, 210, 'gap narrows downward', { size: 18, color: 'mute' });
  d.notes([
    { head: 'Turn the crank', text: 'The shaft spins the cone. The ring around it stays still.', color: 'red' },
    { head: 'Wide at the top', text: 'Whole beans drop into the gap and get cracked.', color: 'yellow' },
    { head: 'Narrow at the bottom', text: 'Pieces are ground until they are small enough to slip out.', color: 'blue' },
    { head: 'Grind size', text: 'The nut moves the cone up for finer, down for coarser.', color: 'violet' },
  ]);
};
