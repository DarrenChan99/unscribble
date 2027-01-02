// Strain wave gearing. A two-wave radial deformation and simplified tooth flanks.
// The pitch radius at the ends of the long axis matches the circular spline.
import { circle } from '../engine/kit.mjs';
const { sin, cos, PI } = Math,
  tau = 2 * PI,
  F = 38,
  C = F + 2,
  m = 2.5,
  R = (m * F) / 2;
const polar = (r, a) => [r * cos(a), r * sin(a)];
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((tau * i) / n));
const tooth = [
  [-0.27, -1.25],
  [-0.12, 1],
  [0.12, 1],
  [0.27, -1.25],
];
export const vars = {
  open: { min: 0, max: 100, value: 88, label: 'Pull apart', unit: ' %' },
  input: { min: 0, max: 720, value: 36, label: 'Turn cam', unit: '°' },
};

export default (d, v) => {
  const t = (v.input * PI) / 180,
    out = (-(C - F) * t) / F,
    gap = 0.93 * v.open,
    O = [0, 0];
  const wave = a => m * cos(2 * (a - t)),
    oval = r => around(120, a => polar(r + wave(a), a));
  // Material angle measured around the cup. Its derivative on the long axis
  // is C/F so the local pitches match. Invert it to place each tooth corner.
  function rim(u) {
    let a = u + out;
    for (let i = 0; i < 6; i++) a = u + out - sin(2 * (a - t)) / F;
    return a;
  }
  const flex = around(F, a =>
    tooth.map(([p, h]) => {
      const u = rim(a + (p * tau) / F);
      return polar(R + wave(u) + h, u);
    }),
  ).flat();
  const fixed = around(C, a => tooth.map(([p, h]) => polar(R + m - h, a + ((p + 0.5) * tau) / C))).flat();
  d.setup({
    message:
      'A rotating oval presses a flexible cup into a fixed ring in two places. The cup backs up two teeth per turn.',
  });
  d.title('Harmonic drive   ·   Each turn moves the cup back two teeth');
  d.scene3({ yaw: -42, pitch: 19, fit: [25, 90, 1050, 460] }, s => {
    const cup = { name: 'cup', fill: 'blue' },
      cam = { name: 'cam', fill: 'red' };
    // The open end flexes. Deformation fades to zero toward the output flange.
    for (const r of [R - 2, R - 4])
      s.surf((u, a) => [-58 + 58 * u, ...polar(r + u * u * wave(a), a)], { ...cup, u: [0, 1, 10], v: [0, tau, 80] });
    s.cyl('x', O, R - 2, -65, -58, { ...cup, bore: 12, holes: around(8, a => circle(3, 16, ...polar(32, a + out))) });
    s.cyl('x', O, 21, -74, -65, { ...cup, bore: 12 });
    s.prism(flex, 'x', 0, 16, { name: 'flex', fill: 'blue', holes: [oval(R - 4)], width: 1.35 });
    s.line(
      Array.from({ length: 17 }, (_, i) => {
        const u = i / 16,
          a = 2 + out + u * (rim(2) - 2 - out);
        return [-57 * (1 - u), ...polar(R - 1.5 + u * u * wave(a), a)];
      }),
      { color: 'blue', width: 4 },
    );
    s.cyl('x', O, 64, gap, gap + 16, {
      name: 'ring',
      holes: [fixed, ...around(10, a => circle(3, 18, ...polar(58, a)))],
    });

    const x = 2 * gap,
      rail = { name: 'race', fill: 'gray', smooth: true };
    s.prism(oval(R - 4), 'x', x, x + 16, { ...rail, holes: [oval(R - 6)] });
    s.prism(oval(R - 13), 'x', x, x + 16, { ...rail, holes: [oval(R - 15)] });
    around(22, a => s.ball(x + 12.5, ...polar(R - 9.5 + wave(a), a), 3.5, { name: 'balls', fill: 'yellow', width: 1 }));
    s.prism(oval(R - 15), 'x', x, x + 16, {
      ...cam,
      smooth: true,
      holes: around(4, a => circle(6.5, 24, ...polar(20, a + t + PI / 4))),
    });
    s.cyl('x', O, 11, x + 16, x + 48, cam);
    for (const a of [t, t + PI])
      s.line(
        [
          [x + 16.5, ...polar(11, a)],
          [x + 16.5, ...polar(34, a)],
        ],
        { color: 'red', width: 4 },
      );
    s.spin([x + 48, 0, 0], 'x', 22, -65, 135, { color: 'red', width: 3 });
    s.spin([-76, 0, 0], 'x', 28, 255, 95, { color: 'blue', width: 3 });
    if (gap > 12)
      s.path([
        [16, 0, 0],
        [x, 0, 0],
      ]);
    s.label('cam', '1  Wave generator', { color: 'red' });
    s.label('balls', 'Bearing', { color: 'yellow' });
    s.label('ring', '2  Circular spline', { note: '40 teeth, fixed' });
    s.label('flex', '3  Flexspline', { note: '38 teeth', color: 'blue' });
    s.label('cup', 'Output cup', { color: 'blue' });
  });
  d.notes([
    {
      head: 'Squeeze a circle',
      color: 'red',
      text: 'The cam bends the bearing into an oval. The thin cup follows it. The red marks show the long axis.',
    },
    {
      head: 'Two moving contacts',
      text: 'Half the ring has 20 teeth. Half the cup has 19. To keep meshing, the cup shifts back one tooth per half turn.',
    },
    {
      head: 'One turn back in 19',
      color: 'blue',
      tex: '\\omega_{cup}/\\omega_{cam} = -(40-38)/38',
      text: 'The cup turns against the cam. Tooth shapes are simplified.',
    },
  ]);
};
