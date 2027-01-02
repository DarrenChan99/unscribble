// External spur gears. The tooth profiles are schematic, the pitch and phase are calculated.
import { circle, linkOutline, spokes } from '../engine/kit.mjs';
export const vars = { input: { min: 0, max: 1080, value: 60, label: 'Turn motor', unit: '°' } };

export default (d, { input }) => {
  const small = 12,
    big = 36,
    m = 3,
    A = [0, 0],
    B = [(m * (big + small)) / 2, 0],
    output = (-input * small) / big;
  d.setup({
    message:
      'It takes three turns of a 12-tooth gear to move all 36 teeth of the output past it. The shafts turn in opposite directions.',
  });
  d.title('One gear pair trades speed for torque');
  d.scene3({ yaw: 29, pitch: 19, fit: [28, 95, 1044, 460] }, s => {
    // A narrow bearing support leaves the mesh visible from the motor side.
    s.prism(linkOutline(A, B, 33, 23), 'y', 21, 28, { name: 'bridge', holes: [circle(9), circle(15, 32, ...B)] });
    const motor = { name: 'motor', fill: 'gray' };
    s.cyl('y', A, 27, 28, 83, motor);
    for (const y of [30, 41, 52, 63, 74]) s.cyl('y', A, 29.5, y, y + 4, motor);
    s.cyl('y', A, 21, 83, 90, motor);
    for (const q of [-1, 1])
      s.tube(
        [
          [q * 10, 90, 0],
          [q * 10, 100, 0],
          [q * 9, 109, -5],
          [q * 7, 113, -16],
          [q * 7, 113, -33],
        ],
        2,
        { fill: q > 0 ? 'red' : 'gray', width: 1.2 },
      );
    s.cyl('y', A, 6, -6, 28, { name: 'input' });
    s.cyl('y', B, 15, 18, 33, { name: 'bearing', bore: 9 });
    s.cyl('y', B, 9, -35, 38, { name: 'output' });
    s.gear('y', A, small, m, 0, 14, { fill: 'red', name: 'pinion', turn: input, bore: 6, width: 1.5 });
    // The mesh helper turns the outline. Rotate its spoke cutouts with it too.
    const holes = spokes(A, 19, 43, 6, 6).map(loop =>
      loop.map(([x, z]) => {
        const a = (output * Math.PI) / 180;
        return [B[0] + x * Math.cos(a) - z * Math.sin(a), z * Math.cos(a) + x * Math.sin(a)];
      }),
    );
    s.mesh('pinion', 0, big, 0, 14, { fill: 'blue', name: 'wheel', bore: 9, holes, width: 1.5 });
    s.cyl('y', B, 16, -8, 0, { fill: 'blue', name: 'wheel', bore: 9 });
    for (const [p, t, r, color] of [
      [A, input, 14, 'red'],
      [B, output, 47, 'blue'],
    ]) {
      s.in({ at: [p[0], 0, 0], rot: ['y', -t] }, () =>
        s.line(
          [
            [7, -0.6, 0],
            [r, -0.6, 0],
          ],
          { width: 4, color },
        ),
      );
    }
    s.spin([0, -8, 0], 'y', 28, 80, 260, { color: 'red', width: 3 });
    s.spin([B[0], -10, 0], 'y', 64, 65, -65, { color: 'blue', width: 3 });
    s.label('motor', 'Motor');
    s.label('pinion', '12 teeth', { note: 'fast input', color: 'red' });
    s.label('wheel', '36 teeth', { note: 'slow output', color: 'blue' });
    s.label('output', 'Output shaft');
  });
  d.notes([
    {
      head: 'Count teeth',
      color: 'red',
      text: 'One turn of the motor moves 12 teeth past the meeting point. That advances the big gear by just a third of a turn.',
    },
    {
      head: 'Reverse direction',
      color: 'blue',
      tex: '\\omega_{out}/\\omega_{in}=-12/36',
      text: 'The rims move together where they meet, so the shafts spin opposite ways.',
    },
    {
      head: 'Triple the lever arm',
      tex: '\\tau = F r',
      text: 'The same tangential force acts three times farther out. Ideally that gives three times the torque. Friction takes a little.',
    },
  ]);
};
