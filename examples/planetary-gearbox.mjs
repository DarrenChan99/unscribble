// A simple epicyclic train. Ring fixed, sun driven, output from the carrier.
// With the carrier as reference, S(input - orbit) + R(0 - orbit) = 0.
import { circle, gearOutline, linkOutline } from '../engine/kit.mjs';
const S = 18,
  P = 18,
  R = S + 2 * P,
  count = 3,
  m = 2.5,
  radius = ((S + P) * m) / 2;
const polar = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
if ((R + S) % count || radius * Math.sin(Math.PI / count) <= m * (P / 2 + 1)) throw Error('Planet spacing');
// Reflect the kit's tooth depths about the pitch circle for an internal gear.
// At input zero a planet gap faces the sun. With even P a gap also faces the ring.
const inside = gearOutline(R, m).map(([x, y]) => {
  const k = ((R + 0.25) * m) / Math.hypot(x, y) - 1;
  return [k * x, k * y];
});
export const vars = {
  input: { min: 0, max: 1440, value: 120, label: 'Turn sun', unit: '°' },
  lift: { min: 0, max: 100, value: 82, label: 'Lift carrier', unit: ' %' },
};
export default (d, v) => {
  const O = [0, 0],
    orbit = (v.input * S) / (R + S),
    z = 17 + v.lift * 1.14;
  d.setup({
    message:
      'Three planets roll inside a fixed ring. Their centers carry the output around once for every four turns of the sun.',
  });
  d.title('Planetary gears   ·   Four turns of the sun make one orbit');
  d.scene3({ yaw: 16, pitch: 43, fit: [30, 90, 1040, 570] }, s => {
    const sun = { fill: 'red', name: 'sun' },
      carrier = { fill: 'blue', name: 'carrier' };
    const holes = Array.from({ length: 12 }, (_, i) => circle(3.2, 18, ...polar(78, i * 30)));
    s.cyl('z', O, 85, -3, 16, { name: 'ring', holes: [inside, ...holes], width: 1.35 });
    s.gear('z', O, S, m, 0, 14, { ...sun, turn: v.input, bore: 8, width: 1.4 });
    s.cyl('z', O, 8, -32, 15, { name: 'input', fill: 'red' });
    s.line(
      [
        [0, 0, 15.5],
        [...polar(16, v.input), 15.5],
      ],
      { color: 'red', width: 4 },
    );
    for (let i = 0; i < count; i++) {
      const a = orbit + (i * 360) / count;
      const p = s.mesh('sun', a, P, 0, 14, { name: 'planet' + i, fill: 'yellow', bore: 7, width: 1.4 });
      const spin = a + 180 - (180 - S * (a - v.input)) / P;
      s.line(
        [
          [...p, 14.5],
          [...polar(17, spin).map((x, j) => x + p[j]), 14.5],
        ],
        { color: 'yellow', width: 3 },
      );
      s.cyl('z', p, 7, 0, 14.7, { name: 'bush', bore: 5 });
      s.prism(linkOutline(O, p, 15, 11), 'z', z, z + 8, carrier);
      s.cyl('z', p, 5, z - 17, z + 10, { name: 'axles' });
      s.cyl('z', p, 7, z + 8, z + 10, { name: 'axles' });
      if (v.lift > 2)
        s.path(
          [
            [...p, 14],
            [...p, z - 17],
          ],
          { color: 'blue' },
        );
    }
    s.cyl('z', O, 14, z + 8, z + 34, { ...carrier, bore: 7 });
    s.spin([0, 0, z + 35], 'z', 24, 10, 145, { color: 'blue', width: 3 });
    s.label('sun', '1  Sun', { note: '18 teeth', color: 'red' });
    s.label('planet0', '2  Three planets', { note: '18 teeth each', color: 'yellow' });
    s.label('ring', 'Fixed ring', { note: '54 teeth' });
    s.label('carrier', '3  Carrier', { note: 'slow output', color: 'blue' });
  });
  d.notes([
    {
      head: 'Turn the sun',
      color: 'red',
      text: 'Follow the red mark. The sun drives all three planets in the opposite direction.',
    },
    {
      head: 'Roll along the ring',
      color: 'yellow',
      tex: '18 + 2 \\times 18 = 54',
      text: 'The ring spans the sun plus two planets, measured at their pitch circles.',
    },
    {
      head: 'Follow the centers',
      color: 'blue',
      tex: '1 + 54 / 18 = 4',
      text: 'The carrier joins the three axles. It follows the sun at a quarter of its speed.',
    },
  ]);
};
