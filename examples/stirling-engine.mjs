// Alpha Stirling engine. One crank pin, equal rods and bores, axes 90° apart.
// Clockwise rotation brings the hot piston to top dead center first.
// Ideal isothermal gas in each space, uniform pressure, no leaks or losses.
import { linkOutline, spokes } from '../engine/kit.mjs';
const { sin, cos, PI, sqrt } = Math,
  deg = PI / 180,
  radius = 14,
  rod = 64,
  bore = 17;
const position = a => radius * cos(a) + sqrt(rod ** 2 - (radius * sin(a)) ** 2);
const volume = a => (PI * bore ** 2 * (92 - position(a) - 7)) / 1000; // cm³
// Constant gas inventory implies P Σ(V/T) is constant. The transfer passage
// is lumped into a 15 cm³ dead volume at 450 K. Normalize P to its value at 0°.
function state(a) {
  const h = volume(a),
    c = volume(a - PI / 2),
    dead = 15;
  return [h + c + dead, 1 / (h / 600 + c / 300 + dead / 450)];
}
const cycle = Array.from({ length: 361 }, (_, i) => state(i * deg));
const limits = i => [Math.min(...cycle.map(p => p[i])), Math.max(...cycle.map(p => p[i]))];
const [v0, v1] = limits(0),
  [p0, p1] = limits(1);
const plot = ([v, p]) => [757 + (269 * (v - v0)) / (v1 - v0), 422 - (218 * (p - p0)) / (p1 - p0)];
export const vars = { crank: { min: 0, max: 360, value: 94, step: 1, label: 'Turn crank', unit: '°' } };

export default (d, { crank }) => {
  const a = crank * deg,
    angle = 135 - crank,
    pin = [radius * cos(angle * deg), radius * sin(angle * deg)];
  d.setup({
    message:
      'Heating the expanding gas and cooling the compressed gas leaves net work at the shaft. The area inside the loop measures that work.',
  });
  d.title('A Stirling engine turns a temperature gap into work');
  d.scene3({ yaw: -17, pitch: 16, fit: [28, 104, 628, 480], cut: [0, -1, 0, 0] }, s => {
    const bend = 10.5,
      top = 125 / Math.SQRT2,
      trim = bend * Math.tan((3 * PI) / 8);
    const steel = { name: 'crank', fill: 'gray', cut: false },
      brass = { name: 'wheel', fill: 'yellow', cut: false };
    s.in({ rot: ['y', -angle] }, () => {
      s.cyl('y', [0, 0], 43, 26, 36, { ...brass, holes: spokes([0, 0], 12, 36, 6, 5) });
      s.cyl('y', [0, 0], 10, 24, 38, brass);
    });
    s.cyl('y', [0, 0], 5, 11, 42, steel);
    s.cyl('y', [0, 0], 5, -22, -11, steel);
    s.cyl('y', pin, 3, -14, 14, brass);
    for (const side of [-1, 1]) {
      const hot = side < 0,
        fill = hot ? 'red' : 'blue',
        name = hot ? 'hot' : 'cold';
      const L = position(hot ? a : a - PI / 2),
        y = side * 4;
      const center = [(side * L) / Math.SQRT2, L / Math.SQRT2];
      s.prism(linkOutline([0, 0], pin, 7, 5), 'y', side * 8, side * 13, steel);
      s.prism(linkOutline(pin, center, 5, 3.4), 'y', y - 2.7, y + 2.7, { name: 'rods', fill: 'yellow', cut: false });
      s.in({ rot: ['y', side * 45] }, () => {
        s.cyl('z', [0, 0], 21, 37, 92, { name, fill, bore });
        s.cyl('z', [0, 0], 21, 92, 98, { name, fill, bore: 5 });
        for (let z = 48; z < 91; z += 8) s.cyl('z', [0, 0], 24, z, z + 2, { name, fill, bore: 21, width: 1 });
        s.cyl('z', [0, 0], bore, L - 7, L + 7, { name: 'pistons', fill: 'gray' });
        s.cyl('y', [0, L], 2, -17, 17, steel);
        s.cyl('z', [0, 0], 7, 98, 125 - trim, { name: 'pipe', bore: 5 });
      });
      // A 135° elbow tangent to the tilted head and the horizontal pipe.
      for (const r of [5, 7])
        s.surf(
          (u, v) => {
            const rho = bend + r * cos(v);
            return [side * (top - trim + rho * cos(u)), r * sin(v), top - bend + rho * sin(u)];
          },
          { u: [-PI / 4, PI / 2, 22], v: [0, 2 * PI, 24], name: 'pipe' },
        );
      s.cyl('x', [0, top], 7, side * (top - trim), side * 23, { name: 'pipe', bore: 5 });
    }
    s.cyl('x', [0, top], 10, -23, 23, { name: 'regenerator', fill: 'yellow', bore: 5 });
    for (let x = -18; x <= 18; x += 6)
      s.cyl('x', [0, top], 5, x, x + 1, { name: 'mesh', fill: 'yellow', bore: 2, width: 1 });
  });
  d.text(885, 112, 'One turn of the crank', { align: 'center', size: 23 });
  d.freeArrow(
    [
      [729, 447],
      [729, 183],
    ],
    { width: 1.5 },
  );
  d.freeArrow(
    [
      [729, 447],
      [1052, 447],
    ],
    { width: 1.5 },
  );
  d.text(729, 152, 'Pressure', { align: 'center', size: 18 });
  d.text(1000, 458, 'Volume', { align: 'center', size: 18 });
  d.poly(
    cycle
      .filter((_, i) => i % 5 === 0)
      .slice(0, -1)
      .map(plot),
    { fill: 'yellow', hatch: true, stroke: 'yellow', width: 2, smooth: true },
  );
  const [v, p] = state(a);
  d.circle(...plot([v, p]), 8, { fill: 'violet', stroke: 'violet' });
  d.text(885, 510, v.toFixed(1) + ' cm³     ' + (p / cycle[0][1]).toFixed(2) + ' × starting pressure', {
    color: 'violet',
    align: 'center',
    size: 18,
  });
  d.notes(
    [
      {
        head: 'Hot cylinder   ·   600 K',
        color: 'red',
        text: 'The sealed gas takes in heat. The hot piston reaches the end of its stroke a quarter turn before the cold one.',
      },
      {
        head: 'Cold cylinder   ·   300 K',
        color: 'blue',
        text: 'Cool gas takes less work to compress. The gold mesh between the cylinders stores and returns heat as gas passes through.',
      },
      {
        head: 'Follow the dot',
        color: 'violet',
        text: 'In this ideal model the gas expands at higher pressure than it compresses. The shaded area gives the net work per turn.',
      },
    ],
    { y: 618 },
  );
};
