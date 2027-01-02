// A 9:1 cycloidal reducer. Dimensions in mm. Look along the shaft from the output end.
import { circle, spokes } from '../engine/kit.mjs';
const { cos, sin, hypot, PI } = Math,
  tau = 2 * PI;
const N = 9,
  P = N + 1,
  R = 52,
  e = 3,
  roller = 5.5,
  pin = 4.5;
const polar = (r, a, [x, y] = [0, 0]) => [x + r * cos(a), y + r * sin(a)];
const around = (n, fn) => Array.from({ length: n }, (_, i) => fn((i * tau) / n, i));
const ring = around(P, a => polar(R, a));

// In the disc frame a roller traces R exp(iu) - e exp(iPu). Rotate back by
// -t/N and shift u by t/N. At a = 2πk/P the roller is exactly at pin k.
// Move one roller radius inward along the normal to get the working flank.
function profile(t) {
  const c = polar(e, t);
  const steps = 40,
    edge = around(P * steps, a => {
      const b = t + P * a,
        [x, y] = polar(-e, b, polar(R, a, c));
      const [u, v] = polar(-P * e, b, polar(R, a)),
        l = hypot(u, v);
      return [x - (roller * u) / l, y - (roller * v) / l, u / l, v / l];
    });
  // The sampled curve includes each contact. Clip its two adjacent chords
  // to the tangent half-plane so the straight segments cannot nick a roller.
  ring.forEach((_, i) => {
    const j = i * steps,
      [x, y, u, v] = edge[j];
    for (const k of [j - 1, j + 1]) {
      const q = edge.at(k),
        cut = Math.max(0, (q[0] - x) * u + (q[1] - y) * v);
      q[0] -= cut * u;
      q[1] -= cut * v;
    }
  });
  // Test the actual polygon, including the closing edge, against every roller.
  for (const [a, b] of ring) {
    let gap = Infinity;
    edge.forEach(([x, y], i) => {
      const [X, Y] = edge[(i + 1) % edge.length],
        u = X - x,
        v = Y - y;
      const k = Math.max(0, Math.min(1, ((a - x) * u + (b - y) * v) / (u * u + v * v)));
      gap = Math.min(gap, hypot(x + k * u - a, y + k * v - b) - roller);
    });
    if (Math.abs(gap) > 1e-7) throw Error(`Roller clearance ${gap} mm at ${t} rad`);
  }
  return edge.map(([x, y]) => [x, y]);
}

export const vars = {
  open: { min: 0, max: 100, value: 90, label: 'Pull apart', unit: ' %' },
  input: { min: 0, max: 720, value: 45, label: 'Turn input', unit: '°' },
};
export default (d, v) => {
  const t = (v.input * PI) / 180,
    out = -t / N,
    gap = 0.8 * v.open,
    shaft = -1.05 * v.open,
    O = [0, 0];
  const holes = around(6, a => polar(29, a + out));
  d.setup({
    message:
      'An eccentric shaft walks nine lobes around ten fixed pins. The output turns backward once per nine input turns.',
  });
  d.title('Cycloidal drive   ·   Nine turns in, one turn back');
  d.scene3({ yaw: -39, pitch: 23, fit: [28, 95, 1044, 510] }, s => {
    const axle = { name: 'input', fill: 'red' },
      plate = { name: 'plate', fill: 'blue' };
    s.cyl('x', O, 62, -8, 0, {
      name: 'ring',
      bore: 42,
      holes: around(P, a => circle(3, 16, ...polar(54, a + PI / P))),
    });
    for (const p of ring) {
      s.cyl('x', p, roller, 0, 24, { name: 'rollers', fill: 'gray' });
      s.cyl('x', p, 2.6, 24, 25, { name: 'axles', fill: 'yellow', width: 1 });
    }
    s.cyl('x', O, 7, shaft - 35, shaft + 25, axle);
    for (const i of [0, 1]) {
      const a = t + i * PI,
        c = polar(e, a),
        x = 1 + 12 * i,
        z = x + (i + 0.86) * gap;
      s.cyl('x', c, 11, shaft + x, shaft + x + 10, axle);
      s.prism(profile(a), 'x', z, z + 10, {
        name: 'disc' + i,
        fill: i ? 'yellow' : 'violet',
        smooth: true,
        holes: [circle(14, 48, ...c), ...holes.map(([u, v]) => circle(pin + e, 40, u + c[0], v + c[1]))],
      });
      s.cyl('x', c, 14, z, z + 10, { bore: 11, name: 'bearing' + i });
    }
    const x = 26 + 2.86 * gap;
    for (const p of holes) s.cyl('x', p, pin, x - 25, x, { name: 'pins', fill: 'blue' });
    s.in({ rot: ['x', -v.input / N] }, () => {
      s.cyl('x', O, 38, x, x + 9, { ...plate, holes: spokes(O, 15, 24, 6, 7) });
      s.cyl('x', O, 12, x + 9, x + 34, plate);
      s.cyl('x', [0, 30], 3.2, x + 9, x + 10, { name: 'index', fill: 'red' });
    });
    if (gap > 5)
      s.path([
        [shaft + 25, 0, 0],
        [x, 0, 0],
      ]);
    s.spin([shaft - 33, 0, 0], 'x', 23, 50, 270, { color: 'red', width: 3 });
    s.spin([x + 35, 0, 0], 'x', 24, 115, -55, { color: 'blue', width: 3 });
    s.label('input', '1  Eccentric shaft', { color: 'red' });
    s.label('rollers', '10 fixed pins');
    s.label('disc0', '2  Nine lobes', { color: 'violet' });
    s.label('disc1', 'Opposite wobble', { color: 'yellow' });
    s.label('pins', '3  Output pins', { color: 'blue' });
    s.label('plate', 'Output plate', { color: 'blue' });
  });
  d.notes([
    {
      head: 'Two offset cams',
      color: 'red',
      text: 'The discs orbit 3 mm off center, half a turn apart. Their wobbles balance each other.',
    },
    {
      head: 'One extra pin',
      color: 'violet',
      text: 'Each orbit rolls nine lobes past ten pins. The disc turns back one lobe, or 40°.',
    },
    {
      head: 'Only the spin gets through',
      color: 'blue',
      text: 'Each hole is 6 mm wider than its pin. That leaves room for the wobble as the pins carry the slow turn.',
    },
  ]);
};
