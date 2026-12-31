// Ideal radial ball bearing. On the fixed race the contact speed is zero.
// On the inner race it is Ω(R-r). Solving for center speed and spin gives
// V = Ω(R-r)/2, ω_cage = V/R, ω_ball = -V/r in the fixed frame.
import { circle } from '../engine/kit.mjs';
const R = 32,
  r = 8,
  count = 9;
const polar = (l, a) => [l * Math.cos(a), l * Math.sin(a)];
export const vars = { inner: { min: 0, max: 960, step: 1, value: 600, label: 'Turn inner race', unit: '°' } };

export default (d, { inner }) => {
  const a = (inner * Math.PI) / 180,
    travel = (a * (R - r)) / 2,
    orbit = travel / R,
    spin = -travel / r;
  d.setup({
    message:
      'With the outer ring fixed, the balls roll around slower than the inner ring. Each ball spins the other way.',
  });
  d.title('A bearing ball spins one way and orbits the other');
  d.scene3({ yaw: 22, pitch: 48, fit: [30, 95, 1040, 475], cut: [0, -1, 0, 13] }, s => {
    // Groove radius 9 mm. It kisses the 8 mm ball only at its equator.
    for (const side of [-1, 1]) {
      const groove = Array.from({ length: 17 }, (_, i) => {
        const z = (i - 8) * 0.75;
        return [R + side * (Math.sqrt(81 - z * z) - 1), z];
      });
      const back = R + side * 14,
        lip = groove[0][0],
        outside = side > 0;
      s.lathe([[back, -10], [lip, -10], ...groove, [lip, 10], [back, 10], [back, -10]], {
        name: outside ? 'outer' : 'inner',
        fill: outside ? 'gray' : 'blue',
        cut: outside,
        n: 96,
      });
    }
    const centers = Array.from({ length: count }, (_, i) => polar(R, orbit + (i * 2 * Math.PI) / count));
    // The two cage rails sit outside the ball equators. Their pockets clear the balls.
    for (const z of [-8.2, 7.2])
      s.cyl('z', [0, 0], 37, z, z + 1, {
        name: 'cage',
        fill: 'yellow',
        bore: 27,
        holes: centers.map(p => circle(3.8, 24, ...p)),
        width: 1.2,
      });
    centers.forEach(([x, y], i) => {
      const p = polar(R, orbit + ((i + 0.5) * 2 * Math.PI) / count);
      s.cyl('z', p, 1.6, -8.6, 8.6, { fill: 'yellow', name: 'rivets', width: 1 });
      s.ball(x, y, 0, r, { name: i ? 'balls' : 'tracked', fill: i ? 'gray' : 'red', cut: false, width: 1.4 });
    });
    const [x, y] = centers[0];
    s.line(
      Array.from({ length: 12 }, (_, i) => {
        const [u, v] = polar(i / 3, spin);
        return [x + u, y + v, Math.sqrt(r * r - u * u - v * v) + 0.12];
      }),
      { color: 'red', width: 4 },
    );
    s.line(
      [
        [...polar(18, a), 10.1],
        [...polar(26, a), 10.1],
      ],
      { color: 'blue', width: 5 },
    );
    s.spin([0, 0, 11], 'z', 14, inner - 140, inner, { color: 'blue', width: 3 });
    s.spin([0, 0, 10], 'z', 51, -30, 60, { color: 'yellow', width: 3 });
    s.label('inner', 'Inner race', { note: 'turns the balls', color: 'blue' });
    s.label('outer', 'Fixed outer race');
    s.label('tracked', 'Follow this ball', { color: 'red' });
    s.label('cage', 'Cage', { note: 'keeps them apart', color: 'yellow' });
  });
  d.notes([
    {
      head: 'One turn in',
      color: 'blue',
      text: 'At a radius of 24 mm, the moving race travels 48π mm per turn. Assume rolling without slip.',
    },
    {
      head: 'The center travels half',
      color: 'yellow',
      tex: '24\\pi / (2\\pi \\cdot 32)=3/8',
      text: 'The outer contact is still. Halfway across the ball, its center moves at half the inner contact speed.',
    },
    {
      head: 'The ball spins backward',
      color: 'red',
      tex: '-24\\pi / (2\\pi \\cdot 8)=-1.5',
      text: 'The red stripe makes one and a half turns backward while the cage advances 135°.',
    },
  ]);
};
