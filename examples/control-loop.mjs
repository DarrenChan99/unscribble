// Cascade control of a lift, as a control engineer draws it: transfer functions in the blocks, signals on the lines.
// Plant: tau dv/dt + v = K u and dh/dt = v, so V/U = K / (tau s + 1) and H/V = 1 / s.
export default d => {
  const c = d.setup({
    message:
      'The position loop sets the target of the speed loop. Feedforward supplies most of the voltage, and the PI term removes what error is left.',
  });
  d.title('Cascade control of a lift');
  const y = 260,
    r = 22,
    back = 'violet',
    outer = 'blue';
  const block = (id, x, w, tex, name, yy = y, h = 76) => {
    d.box(id, x, yy - h / 2, w, h, '', { fill: c.bg });
    d.math(id, tex, { size: 22 });
    d.text(x + w / 2, yy + h / 2 + 8, name, { size: 18, align: 'center', color: c.mute });
  };
  const sum = (id, x) => {
      d.ellipse(id, x - r, y - r, 2 * r, 2 * r, '', { fill: c.bg });
      d.math(id, '\\Sigma', { size: 20 });
    },
    dot = (x, color = c.ink) => d.circle(x, y, 4, { fill: color, stroke: color }),
    sign = (x, yy, s) => d.text(x, yy, s, { size: 20, align: 'center' });
  const go = (a, b, id) => d.arrow(a, b, { sides: ['right', 'left'], ...(id ? { id } : {}) }),
    signal = (x, tex, yy = y - 34) => d.math(x, yy, tex, { size: 22 });
  sum('s1', 118);
  block('outer', 196, 92, 'k_h', 'position\ncontroller');
  sum('s2', 392);
  block('inner', 472, 132, 'k_p + \\frac{k_i}{s}', 'speed controller');
  sum('s3', 672);
  block('motor', 756, 130, '\\frac{K}{\\tau s + 1}', 'motor and load');
  block('int', 958, 76, '\\frac{1}{s}', 'integrator');
  block('ff', 472, 132, 'k_V', 'feedforward', 132, 56);
  d.freeArrow([
    [40, y],
    [118 - r, y],
  ]);
  go('s1', 'outer');
  go('outer', 's2', 'target');
  go('s2', 'inner');
  go('inner', 's3');
  go('s3', 'motor');
  go('motor', 'int', 'speed');
  d.freeArrow(
    [
      [1034, y],
      [1110, y],
    ],
    { id: 'height' },
  );
  dot(326);
  d.freeArrow(
    [
      [326, y],
      [326, 132],
      [468, 132],
    ],
    { over: ['target'] },
  );
  d.freeArrow([
    [604, 132],
    [672, 132],
    [672, y - r - 4],
  ]);
  dot(922, back);
  d.freeArrow(
    [
      [922, y],
      [922, 382],
      [392, 382],
      [392, y + r + 4],
    ],
    { color: back, over: ['speed'] },
  );
  dot(1070, outer);
  d.freeArrow(
    [
      [1070, y],
      [1070, 442],
      [118, 442],
      [118, y + r + 4],
    ],
    { color: outer, over: ['height'] },
  );
  signal(62, 'h^{*}');
  signal(168, 'e_h');
  signal(342, 'v^{*}');
  signal(445, 'e_v', y - 38);
  signal(724, 'u');
  signal(922, 'v');
  signal(1090, 'h');
  sign(84, y + 6, '+');
  sign(140, y + 36, '−');
  sign(362, y + 6, '+');
  sign(414, y + 36, '−');
  sign(638, y + 6, '+');
  sign(688, y - 52, '+');
  d.text(657, 354, 'inner loop: measured speed', { size: 18, align: 'center', color: back });
  d.text(594, 414, 'outer loop: measured height', { size: 18, align: 'center', color: outer });
  d.notes([
    {
      head: 'Outer loop',
      tex: 'v^{*} = k_h\\,(h^{*} - h)',
      text: 'Proportional is enough: the plant already integrates.',
      color: outer,
    },
    {
      head: 'Inner loop',
      tex: 'u = k_V v^{*} + k_p e_v + k_i\\!\\int\\! e_v\\,dt',
      text: 'The speed error is target minus measured. Tune this loop first, and make it several times faster than the outer loop.',
      color: back,
    },
    {
      head: 'States',
      tex: '\\dot h = v,\\quad \\tau\\,\\dot v = -v + K u',
      text: 'Linear model. Gravity, friction and voltage limits are left out.',
    },
  ]);
};
