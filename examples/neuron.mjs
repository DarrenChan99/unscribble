// A threshold neuron. Its zero set in three input dimensions is a plane.
const x = [2, 1, 1],
  w = [1, 1, -2];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
export const vars = { bias: { min: -2, max: 2, step: 0.25, value: -0.5, label: 'Bias' } };

export default (d, { bias }) => {
  const score = p => dot(w, p) + bias,
    on = p => score(p) >= 0,
    color = p => (on(p) ? 'green' : 'red');
  const sum = score(x);
  d.setup({
    message:
      'A weighted sum and a threshold split three-dimensional input space with one flat plane. Changing the bias slides it.',
  });
  d.title('One threshold neuron splits space with a plane');
  const center = { align: 'center', overArt: true };
  d.text(86, 130, 'Inputs', { align: 'center', color: 'blue' });
  d.text(203, 130, 'Weights', { align: 'center', color: 'violet' });
  for (let i = 0; i < 3; i++) {
    const y = 216 + 112 * i;
    d.circle(86, y, 28, { fill: 'blue', stroke: 'blue' });
    d.text(86, y - 15, String(x[i]), { ...center, size: 24 });
    d.line(
      [
        [114, y],
        [166, y],
      ],
      { color: 'blue' },
    );
    d.text(205, y - 13, '× ' + w[i], { ...center, color: 'violet' });
    d.freeArrow(
      [
        [241, y],
        [333 - (i === 1 ? 14 : 0), 328 + (i - 1) * 40],
      ],
      { color: 'violet' },
    );
  }
  d.text(376, 130, 'Bias   ' + bias, { align: 'center', color: 'yellow' });
  d.freeArrow(
    [
      [376, 170],
      [376, 267],
    ],
    { color: 'yellow' },
  );
  d.circle(376, 328, 52, { fill: 'yellow', stroke: 'yellow' });
  d.text(376, 297, 'sum', center);
  d.text(376, 327, String(sum), { ...center, size: 24 });
  d.freeArrow(
    [
      [433, 328],
      [498, 328],
    ],
    { color: color(x) },
  );
  d.circle(537, 328, 33, { fill: color(x), stroke: color(x) });
  d.text(537, 311, String(+on(x)), { ...center, size: 27 });
  d.text(536, 378, 'Output', { align: 'center', color: color(x) });
  d.text(376, 454, sum >= 0 ? 'At least zero → on' : 'Below zero → off', { color: color(x), align: 'center' });

  d.scene3({ yaw: -13, pitch: 17, fit: [600, 92, 465, 445] }, s => {
    const plane = (a, b) => [a, b, (a + b + bias) / 2];
    // Wire grid so the samples on the far side stay visible.
    for (let i = 0; i <= 10; i++) {
      const u = 0.3 * i,
        pen = { color: 'violet', width: i === 0 || i === 10 ? 3 : 1, roughness: 0.2 };
      s.line([plane(u, 0), plane(u, 3)], pen);
      s.line([plane(0, u), plane(3, u)], pen);
    }
    const samples = [
      [0.3, 1, 2],
      [1.7, 2.6, 2.9],
      [0.7, 2, 2.5],
      [2.8, 0.2, 2.4],
      [0.93, 0.4, 1.85],
      [0.2, 2.7, 0.3],
      [2.7, 2.3, 0.7],
      [1.25, 1.8, 0.25],
      [0.75, 0.4, 0.3],
      [2.7, 0.3, 0.2],
    ];
    for (const p of samples) s.ball(...p, 0.09, { fill: color(p), width: 1.2 });
    const foot = x.map((v, i) => v - (sum * w[i]) / dot(w, w));
    if (sum) s.line([x, foot], { color: 'ink', dash: true });
    s.ball(...x, 0.17, { fill: color(x), stroke: 'blue', name: 'sample', width: 3 });
  });
  d.notes(
    [
      {
        head: '1  Weight each input',
        color: 'blue',
        tex: '2(1)+1(1)+1(-2)=1',
        text: 'The large dot with a blue rim is this input. Its score is 1 plus the bias.',
      },
      {
        head: '2  Test the sum',
        color: 'green',
        tex: 's=x+y-2z+b',
        text: 'Green dots score zero or more and return 1. Red dots return 0.',
      },
      {
        head: '3  Slide the plane',
        color: 'violet',
        tex: 'z=(x+y+b)/2',
        text: 'The grid marks zero. Move the bias below −1 to switch the large dot off.',
      },
    ],
    { y: 560 },
  );
};
