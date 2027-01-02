// Ideal hover mixer. Four equal arms. Thrust and drag torque scale with rpm².
// Positive yaw is counterclockwise from above, so speed up the clockwise props.
import { roundRect, linkOutline } from '../engine/kit.mjs';
export const vars = { yaw: { min: -40, max: 40, step: 1, value: 32, label: 'Shift thrust', unit: ' %' } };
export default (d, { yaw }) => {
  const q = yaw / 100,
    speed = dir => Math.sqrt(1 - dir * q);
  d.setup({
    message:
      'To yaw in place, speed up one diagonal pair and slow down the other. Keep the sum of all four thrusts constant.',
  });
  d.title('A quadcopter can turn without changing total lift');
  d.scene3({ yaw: 22, pitch: 34, fit: [25, 100, 1050, 495], ground: 0 }, s => {
    const frame = { name: 'frame', fill: 'gray' };
    for (const z of [24, 45]) s.prism(roundRect(-34, -51, 68, 102, 13), 'z', z, z + 4, frame);
    for (const x of [-24, 24]) for (const y of [-39, 39]) s.cyl('z', [x, y], 3.5, 28, 45, frame);
    s.prism(roundRect(-26, -36, 52, 72, 5), 'z', 30, 41, { name: 'controller', fill: 'green' });
    s.prism(roundRect(-23, -39, 46, 78, 7), 'z', 49, 69, { name: 'battery', fill: 'gray' });
    for (const y of [-22, 14]) s.box(-24, y, 50, 48, 8, 20, { name: 'straps', fill: 'violet' });
    s.box(-15, -64, 24, 30, 17, 25, frame);
    s.cyl('y', [0, 36], 11, -73, -64, frame);
    s.cyl('y', [0, 36], 8, -74, -73, { name: 'lens', fill: 'blue' });
    for (const x of [-85, 85])
      for (const y of [-85, 85]) {
        const dir = Math.sign(x * y),
          fill = dir > 0 ? 'blue' : 'red',
          p = [x, y],
          rpm = speed(dir);
        s.prism(linkOutline([0.28 * x, 0.28 * y], p, 9, 14), 'z', 36, 44, frame);
        s.cyl('z', p, 5, 4, 36, frame);
        s.ball(x, y, 5, [8, 8, 5], frame);
        s.cyl('z', p, 14, 44, 50, frame);
        s.cyl('z', p, 16, 50, 64, { name: 'motors', fill: 'yellow' });
        s.cyl('z', p, 13, 64, 67, frame);
        s.cyl('z', p, 7, 67, 78, { name: fill, fill });
        // Higher leading edge on each handed blade. Twist decreases toward the tip.
        for (const side of [0, 180])
          s.in({ at: [x, y, 72], rot: ['z', side + dir * 32] }, () => {
            s.surf(
              (u, v) => {
                const chord = 4 + 6 * Math.sin(Math.PI * u),
                  pitch = 0.47 - 0.32 * u;
                return [5 + 60 * u, chord * v - dir * 9 * u * u, dir * chord * v * pitch + 1 - v * v];
              },
              { u: [0, 1, 14], v: [-1, 1, 4], name: fill, fill, width: 1.5 },
            );
          });
        s.spin([x, y, 77], 'z', 46, dir > 0 ? 92 : -64, dir > 0 ? 167 : -155, { color: fill, width: 2.5 });
        s.arrow([x, y, 83], [x, y, 83 + 57 * rpm * rpm], { color: fill, width: 4 });
      }
    if (yaw) s.spin([0, 0, 82], 'z', 42, 0, 180 * Math.sign(yaw), { color: 'violet', width: 4 });
    s.label('red', 'Clockwise', { color: 'red', note: speed(-1).toFixed(2) + ' × hover rpm' });
    s.label('blue', 'Counterclockwise', { color: 'blue', note: speed(1).toFixed(2) + ' × hover rpm' });
  });
  const change = dir => (100 * speed(dir) ** 2).toFixed(0) + '%';
  d.notes([
    {
      head: 'Red pair',
      color: 'red',
      text:
        'Each makes ' +
        change(-1) +
        ' of its hover thrust. The red props spin clockwise, so the frame feels a counterclockwise twist.',
    },
    {
      head: 'Blue pair',
      color: 'blue',
      text:
        'Each makes ' +
        change(1) +
        ' of its hover thrust. Its twist opposes red. In this model thrust and drag torque scale with rpm squared.',
    },
    {
      head: 'From above',
      color: 'violet',
      text:
        (yaw ? 'The frame tends to turn ' + (yaw > 0 ? 'counterclockwise.' : 'clockwise.') : 'The twists cancel.') +
        ' Diagonal pairs keep roll and pitch balanced. The four upward forces still add to the same lift.',
    },
  ]);
};
