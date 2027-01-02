// Two radial machines on one shaft. The scrolls wind opposite ways because
// mass flow gathers in the compressor scroll and leaves the turbine scroll.
const { sin, cos, PI, sqrt } = Math;
export const vars = {
  open: { min: 0, max: 100, value: 65, label: 'Slide housings off', unit: ' %' },
  turn: { min: 0, max: 360, value: 0, label: 'Turn shaft', unit: '°' },
};
export default (d, { open, turn }) => {
  d.setup({
    message: 'Exhaust drives the turbine. A common shaft carries the power to a compressor on the fresh-air side.',
  });
  d.title('A turbo uses exhaust to squeeze fresh air');
  d.scene3({ yaw: 28, pitch: 16, fit: [28, 105, 1044, 525], cut: [0, -1, 0, 0] }, s => {
    s.cyl('x', [0, 0], 4, -65, 65, { name: 'shaft', fill: 'yellow', cut: false });
    s.lathe(
      [
        [9, -28],
        [20, -28],
        [20, -23],
        [14, -19],
        [14, 19],
        [20, 23],
        [20, 28],
        [9, 28],
        [9, -28],
      ],
      { name: 'body', axis: 'x' },
    );
    for (const side of [-1, 1]) {
      const cold = side < 0,
        fill = cold ? 'blue' : 'red',
        name = cold ? 'compressor' : 'turbine';
      const wheel = { name, fill, cut: false, width: 1.3 },
        housing = { name: name + ' case', fill: 'gray', width: 1.4 };
      const lathe = (P, o) =>
        s.lathe(
          P.map(([r, x]) => [r, side * x]),
          { ...o, axis: 'x' },
        );
      s.cyl('x', [0, 0], 9, 11 * side, 26 * side, { name: 'bearings', bore: 4, fill: 'yellow' });
      lathe(
        [
          [4, 32],
          [30, 32],
          [30, 35],
          [17, 38],
          [9, 45],
          [7, 57],
          [4, 62],
          [4, 32],
        ],
        wheel,
      );
      const count = cold ? 10 : 12;
      for (let i = 0; i < count; i++) {
        s.surf(
          (u, v) => {
            const r = 8 + 22 * u * u + 9 * v * (1 - u);
            const a = (turn / 180 + (2 * i) / count + side * (0.22 * u + 0.1 * v)) * PI;
            const x = 34 + (1 - u) ** 2 * (19 + 4 * v) + 8 * v;
            return [side * x, r * cos(a), r * sin(a)];
          },
          { ...wheel, u: [0, 1, 10], v: [0, 1, 5] },
        );
      }
      lathe(
        [
          [5, 28],
          [37, 28],
          [37, 31.5],
          [5, 31.5],
          [5, 28],
        ],
        { name: 'body' },
      );
      s.in({ at: [side * 0.65 * open, 0, 0] }, () => {
        // The scroll area grows linearly with accumulated flow. A slot along
        // the inside edge connects it to the passage around the wheel.
        const scroll = (u, v) => {
          const r = sqrt(30 + 195 * u),
            b = v * (PI - Math.asin(4.6 / r));
          const a = side * (1 - u) * 1.87 * PI,
            y = 34 + r * (1 + cos(b));
          return [side * (39 + r * sin(b)), y * cos(a), y * sin(a)];
        };
        s.surf(scroll, { ...housing, u: [0, 1, 72], v: [-1, 1, 28] });
        lathe(
          [
            [37, 43.6],
            [30, 43.6],
            [24, 51],
            [20, 66],
            [20, 87],
            [25, 87],
            [25, 82],
            [23, 82],
            [23, 65],
            [28, 53],
            [37, 47],
            [37, 43.6],
          ],
          housing,
        );
        s.cyl('z', [side * 39, 49], 15, 0, -side * 69, { ...housing, bore: 12 });
        s.cyl('z', [side * 39, 49], 19, -side * 65, -side * 71, { ...housing, bore: 12 });
        const p = x => [x * side, 0, 0],
          q = z => [side * 39, 49, -side * z];
        s.arrow(...(cold ? [p(118), p(74)] : [p(74), p(118)]), { color: fill, width: 4 });
        s.arrow(...(cold ? [q(65), q(102)] : [q(102), q(65)]), { color: fill, width: 4 });
      });
    }
    s.label([35, -2, 26], '1  Turbine', { part: 'turbine', color: 'red', note: 'in from below' });
    s.label('shaft', '2  Shared shaft', { color: 'yellow', side: 'right' });
    s.label([-35, -2, -25], '3  Compressor', { part: 'compressor', color: 'blue', note: 'air exits above' });
  });
  d.notes([
    {
      head: 'Hot side',
      color: 'red',
      text: 'Exhaust spirals inward and turns the turbine. It leaves along the axis, toward the tailpipe.',
    },
    {
      head: 'One rotating assembly',
      color: 'yellow',
      text: 'Both wheels turn at the same speed. Only the shaft crosses between the two gas passages.',
    },
    {
      head: 'Cold side',
      color: 'blue',
      text: 'Fresh air enters at the center. The wheel flings it outward. Slowing the air in a wider passage raises its pressure.',
    },
  ]);
};
