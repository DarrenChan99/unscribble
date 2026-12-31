// A curved surface: z = x² - y² over a round patch, with its two main slices and the flat spot.
export default d => {
  d.setup({
    message:
      'At the center of a saddle the surface is level, but it is no peak and no valley: it bends up one way and down the other.',
  });
  d.title('A Pringle is flat in the middle, but that is no peak and no valley');
  const f = (x, y) => [x, y, 0.55 * x * x - 0.75 * y * y];
  const lift = ([x, y, z]) => [x, y, z + 0.022];
  d.scene3({ yaw: 28, pitch: 24, fit: [40, 90, 1020, 440] }, s => {
    s.surf((r, a) => f(1.25 * r * Math.cos(a), 0.85 * r * Math.sin(a)), {
      u: [0, 1, 24],
      v: [0, 2 * Math.PI, 72],
      fill: 'yellow',
      name: 'chip',
    });
    const run = (n, g) => Array.from({ length: n + 1 }, (_, i) => g((i / n) * 2 - 1));
    for (const k of [-0.75, -0.5, -0.25, 0.25, 0.5, 0.75]) {
      const h = Math.sqrt(1 - k * k);
      s.line(
        run(30, t => f(1.25 * k, 0.85 * h * t)),
        { strokeWidth: 1, color: 'gray' },
      );
      s.line(
        run(30, t => f(1.25 * h * t, 0.85 * k)),
        { strokeWidth: 1, color: 'gray' },
      );
    }
    s.surf((x, y) => [x, y, 0.02], {
      u: [-0.16, 0.16, 1],
      v: [-0.16, 0.16, 1],
      fill: 'violet',
      name: 'tile',
      width: 1,
    });
    s.line(
      run(40, t => lift(f(1.25 * t, 0))),
      { color: 'red', strokeWidth: 4 },
    );
    s.line(
      run(40, t => lift(f(0, 0.85 * t))),
      { color: 'blue', strokeWidth: 4, hidden: 'dash' },
    );
    s.label([0, 0, 0], 'Level here', { note: 'a tiny tile would lie flat', color: 'violet', side: 'right' });
    s.label(f(-1, 0), 'Long way: bends up', { note: 'the middle is the lowest point', color: 'red', side: 'left' });
    s.label(f(0, -0.72), 'Short way: bends down', {
      note: 'the middle is the highest point',
      color: 'blue',
      side: 'right',
    });
  });
  d.notes([
    {
      head: 'The shape',
      tex: 'z = {\\class{red}{x^2} \\over a^2} - {\\class{blue}{y^2} \\over b^2}',
      text: 'One plus and one minus.',
    },
    {
      head: 'Level at the center',
      tex: '{\\partial z \\over \\partial x} = {\\partial z \\over \\partial y} = 0',
      text: 'Both slopes are zero at (0, 0).',
      color: 'violet',
    },
    {
      head: 'But a saddle',
      tex: '\\class{red}{2 \\over a^2} \\cdot \\class{blue}{-2 \\over b^2} < 0',
      text: 'The two bends have opposite signs, so it is neither a top nor a bottom.',
    },
  ]);
};
