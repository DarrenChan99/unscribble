// A two-shaft turbofan, cut open. x runs along the engine, front on the left. Slider `open` slides the modules apart.
const rad = a => (a * Math.PI) / 180;
// outline of a bladed disk: a hub of radius r1 with n straight blades out to r2
const bladed = (r1, r2, n, w = 0.42) =>
  Array.from({ length: n }, (_, i) => {
    const step = 360 / n,
      a = i * step,
      h = (step * w) / 2,
      k = ((h * r1) / r2) * 1.35;
    const at = (r, t) => [r * Math.cos(rad(t)), r * Math.sin(rad(t))];
    return [at(r1, a - h), at(r2, a - k), at(r2, a + k), at(r1, a + h), at(r1, a + step / 2)];
  }).flat();

export const vars = { open: { min: 0, max: 100, value: 0, label: 'Pull apart', unit: ' %' } };

export default (d, v) => {
  const t = v.open / 100,
    low = 'blue',
    high = 'yellow',
    hot = 'red',
    still = 'gray';
  d.setup({
    message:
      'A little burned air drives the turbines, the turbines drive the fan, and the fan throws a lot of cold air backward. That push is most of the thrust.',
  });
  d.title('A jet engine is mostly a big fan, driven by a small fire');
  d.scene3({ yaw: 24, pitch: 16, fit: [30, 90, 1040, 560], cut: [0, -1, 0, 0] }, s => {
    // the pod goes up and the core goes down, so the picture stays centered
    const move = (x, f, z = -70) => s.in({ at: [x * t, 0, z * t] }, f);
    // nacelle: the outer pod, with struts that carry the core
    move(
      45,
      () => {
        s.lathe(
          [
            [80, -52],
            [88, -60],
            [98, -50],
            [104, -20],
            [104, 40],
            [97, 95],
            [84, 140],
            [82, 140],
            [84, 95],
            [82, 40],
            [80, 0],
            [78, -25],
            [80, -52],
          ],
          { axis: 'x', at: [0, 0, 0], name: 'nacelle', fill: still },
        );
        for (let a = 0; a < 360; a += 45)
          s.in({ rot: ['x', a + 22.5] }, () => s.box(34, -1.5, 41, 14, 3, 42, { name: 'nacelle', fill: still }));
        s.label('nacelle', 'Outer pod', { note: 'guides the air', side: 'left' });
      },
      90,
    );
    // low-pressure spool, front end: fan and spinner
    move(-80, () => {
      s.lathe(
        [
          [0, -30],
          [8, -25],
          [14, -14],
          [18, 0],
          [18, 14],
          [0, 14],
        ],
        { axis: 'x', name: 'fan', fill: low, cut: false },
      );
      for (let i = 0; i < 18; i++)
        s.in({ rot: ['x', i * 20] }, () =>
          s.surf(
            (u, w) => {
              // twisted blade
              const a = rad(25 + 38 * u),
                c = 9 + 3 * u;
              return [7 + w * c * Math.cos(a), w * c * Math.sin(a), 17 + 60 * u];
            },
            { u: [0, 1, 6], v: [-1, 1, 3], name: 'fan', fill: low, cut: false },
          ),
        );
      s.label([10, -16, 48], '1  Fan', { part: 'fan', note: 'pushes air back', color: low, side: 'left' });
    });
    // compressor on the high-pressure shaft
    move(0, () => {
      const C = [
        [34, 17, 34],
        [44, 18, 32.5],
        [54, 19, 31],
        [64, 20, 29.5],
        [74, 21, 28],
        [84, 22, 27],
      ];
      for (const [x, r1, r2] of C)
        s.prism(bladed(r1, r2, 22), 'x', x, x + 5, { name: 'compressor', fill: high, cut: false });
      s.lathe(
        [
          [7, 32],
          [16, 32],
          [21, 92],
          [7, 92],
        ],
        { axis: 'x', name: 'compressor', fill: high, cut: false },
      );
      s.cyl('x', [0, 0], 8, 92, 140, { name: 'high shaft', fill: high, cut: false });
      s.lathe(
        [
          [36, 24],
          [40, 30],
          [41, 60],
          [40, 94],
          [29, 94],
          [36, 30],
          [36, 24],
        ],
        { axis: 'x', name: 'core case', fill: still },
      );
      s.label([62, -22, -14], '2  Compressor', {
        part: 'compressor',
        note: 'squeezes the air',
        color: high,
        side: 'left',
      });
    });
    // combustor
    move(35, () => {
      s.lathe(
        [
          [40, 95],
          [40, 133],
          [37, 133],
          [37, 95],
          [40, 95],
        ],
        { axis: 'x', name: 'core case', fill: still },
      );
      s.lathe(
        [
          [25, 97],
          [33, 104],
          [34, 122],
          [29, 132],
          [27, 132],
          [31, 121],
          [30, 106],
          [25, 100],
          [20, 106],
          [19, 121],
          [23, 132],
          [21, 132],
          [16, 122],
          [17, 104],
          [25, 97],
        ],
        { axis: 'x', name: 'combustor', fill: hot },
      );
      s.label([113, 0, 27], '3  Combustor', { part: 'combustor', note: 'burns fuel', color: hot, side: 'right' });
    });
    // turbines: the first on the high shaft, the rest on the low shaft
    move(75, () => {
      s.prism(bladed(20, 31, 26), 'x', 137, 143, { name: 'high turbine', fill: high, cut: false });
      s.cyl('x', [0, 0], 20, 136, 144, { name: 'high turbine', fill: high, cut: false });
      s.cyl('x', [0, 0], 4.5, 14, 178, { name: 'low shaft', fill: low, cut: false });
      for (const [x, r2] of [
        [150, 32],
        [160, 34],
        [170, 36],
      ])
        s.prism(bladed(18, r2, 26), 'x', x, x + 6, { name: 'low turbine', fill: low, cut: false });
      s.cyl('x', [0, 0], 18, 148, 178, { name: 'low turbine', fill: low, cut: false });
      s.label([140, -22, 14], '4  First turbine', {
        part: 'high turbine',
        note: 'turns the compressor',
        color: high,
        side: 'right',
      });
      s.label([165, -30, 2], '5  Last turbines', {
        part: 'low turbine',
        note: 'turn the fan',
        color: low,
        side: 'right',
      });
      if (t > 0.4)
        s.label([60, 0, 0], 'Inner shaft', { part: 'low shaft', note: 'joins 5 to 1', color: low, side: 'left' });
      s.lathe(
        [
          [40, 134],
          [41, 160],
          [41, 180],
          [38, 180],
          [33, 140],
          [33, 134],
          [40, 134],
        ],
        { axis: 'x', name: 'core case', fill: still },
      );
    });
    // nozzle and cone
    move(110, () => {
      s.lathe(
        [
          [41, 181],
          [36, 205],
          [30, 222],
          [28.5, 222],
          [34, 204],
          [38, 181],
          [41, 181],
        ],
        { axis: 'x', name: 'nozzle', fill: still },
      );
      s.lathe(
        [
          [0, 181],
          [18, 181],
          [14, 205],
          [0, 236],
        ],
        { axis: 'x', name: 'nozzle', fill: still },
      );
      s.label([188, 0, -38], '6  Nozzle', { part: 'nozzle', note: 'speeds up the jet', side: 'right' });
    });
    if (t < 0.02) {
      for (const q of [1, -1]) {
        s.arrow([-125, 0, 48 * q], [-68, 0, 48 * q], { color: low });
        s.arrow([54, 0, 61 * q], [205, 0, 61 * q], { color: low });
        s.arrow([226, 0, 23 * q], [275, 0, 17 * q], { color: hot });
      }
      s.arrow([70, 0, -135], [-70, 0, -135], { width: 5 });
      s.tag([-70, 0, -135], 'Thrust', { dx: 0, dy: 24 });
    } else
      s.path([
        [-80 - 80 * t, 0, -70 * t],
        [240 + 135 * t, 0, -70 * t],
      ]);
  });
  d.notes([
    {
      head: 'Most air skips the fire',
      text: 'About 5 parts go around the core for each 1 that goes through it. That is most of the push.',
      color: low,
    },
    {
      head: 'The fire runs the fan',
      text: 'Hot gas spins the turbines. Same color means same shaft: yellow turns yellow, blue turns blue.',
      color: hot,
    },
    {
      head: 'Air back, plane forward',
      tex: 'F = \\dot m\\,(v_{out} - v_{in})',
      text: 'Thrust is air per second times the speed it gains.',
    },
  ]);
};
