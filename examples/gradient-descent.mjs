// Gradient descent on a landscape with one hill and two valleys. Both balls follow p - step * grad f(p), and nothing else.
import { night } from '../engine/kit.mjs';
// The height is a gentle slope plus round bumps, each [amount, x, y, spread].
const bumps = [
  [2.3, -0.08, 1.5, 1.1],
  [-2.3, -1.6, 0, 1.3],
  [-1.4, 1.6, -0.2, 0.9],
  [0.7, 0.1, -0.6, 0.5],
];
const each = (x, y) => bumps.map(([a, p, q, s]) => [a * Math.exp(-((x - p) ** 2 + (y - q) ** 2) / s), x - p, y - q, s]);
export const f = (x, y) => each(x, y).reduce((z, b) => z + b[0], 0.03 * x * x + 0.35 * y);
export const grad = (x, y) =>
  each(x, y).reduce(([u, v], [b, p, q, s]) => [u - (2 * b * p) / s, v - (2 * b * q) / s], [0.06 * x, 0.35]);
export const walk = (x, y, steps, rate = 0.1) => {
  const P = [[x, y]];
  while (P.length <= steps) {
    const [u, v] = P.at(-1),
      g = grad(u, v);
    P.push([u - rate * g[0], v - rate * g[1]]);
  }
  return P;
};
const X = [-3.4, 3.4],
  Y = [-2, 2.6],
  N = 40,
  floor = -2.8;
const levels = [-9, -1.6, -1.1, -0.6, -0.1, 0.5, 1.1, 1.7, 9],
  colors = ['#37b24d', '#74b816', '#a9e34b', '#d8f5a2', '#fff3bf', '#ffd43b', '#fab005', '#e8590c'];

export const vars = {
  steps: { min: 0, max: 40, step: 1, value: 40, label: 'Steps downhill' },
  start: { min: -0.6, max: 0.6, step: 0.05, value: 0, label: 'Move the start' },
};
export default (d, { steps, start }) => {
  steps = Math.round(steps);
  d.setup({
    message:
      'Gradient descent only feels the slope under its feet, so the starting point decides which valley it ends in.',
  });
  d.title('Walking downhill finds a valley, not always the deepest one');
  d.scene3({ yaw: 18, pitch: 47, fit: [20, 85, 1060, 470], ground: floor }, s => {
    // The ground: small triangles, each cut along the height lines, so every color band is one part with a clean edge.
    const bands = colors.map((c, k) =>
      s.part({ name: 'height ' + (k + 1), fill: d.meta.theme === 'dark' ? night(c) : c, width: 1 }),
    );
    const up = ([x, y]) => {
      const [u, v] = grad(x, y);
      return [-u, -v, 1];
    };
    const keep = (P, z, side) =>
      P.flatMap((p, i) => {
        // the piece of a polygon above or below a height
        const q = P[(i + 1) % P.length],
          a = side * (p[2] - z),
          b = side * (q[2] - z),
          t = a / (a - b);
        return [...(a >= 0 ? [p] : []), ...(a * b < 0 ? [p.map((v, j) => v + t * (q[j] - v))] : [])];
      });
    const at = (i, j) => {
      const x = X[0] + ((X[1] - X[0]) * i) / N,
        y = Y[0] + ((Y[1] - Y[0]) * j) / N;
      return [x, y, f(x, y)];
    };
    for (let i = 0; i < N; i++)
      for (let j = 0; j < N; j++)
        for (const T of [
          [at(i, j), at(i + 1, j), at(i + 1, j + 1)],
          [at(i, j), at(i + 1, j + 1), at(i, j + 1)],
        ])
          bands.forEach((part, k) => {
            const P = keep(keep(T, levels[k], 1), levels[k + 1], -1);
            if (P.length > 2) s.face(part, 0, [P], P.map(up), true);
          });
    // The cut sides of the block
    const wall = (at, range) =>
      s.surf(
        (t, v) => {
          const p = at(t);
          return [...p, floor + v * (f(...p) - floor)];
        },
        { u: [...range, N], v: [0, 1, 1], name: 'block', fill: 'gray', width: 1.4 },
      );
    for (const x of X) wall(t => [x, t], Y);
    for (const y of Y) wall(t => [t, y], X);
    const rim = (n, g) =>
      s.line(
        Array.from({ length: n + 1 }, (_, i) => {
          const [x, y] = g(i / n);
          return [x, y, f(x, y) + 0.02];
        }),
        { width: 2 },
      );
    for (const x of X) rim(N, t => [x, Y[0] + t * (Y[1] - Y[0])]);
    for (const y of Y) rim(N, t => [X[0] + t * (X[1] - X[0]), y]);
    for (const [x, color] of [
      [start - 0.12, 'blue'],
      [start + 0.12, 'red'],
    ]) {
      const P = walk(x, 1.45, steps),
        on = ([x, y], up) => [x, y, f(x, y) + up];
      if (steps)
        s.line(
          P.map(p => on(p, 0.05)),
          { color, width: 4, hidden: 'dash', roughness: 0 },
        );
      s.dots(
        P.map(p => on(p, 0.05)),
        { r: 4, fill: color, name: color + ' steps' },
      );
      s.ball(...on(P.at(-1), 0.25), 0.25, { name: color + ' ball', fill: color === 'blue' ? '#1971c2' : '#e03131' });
    }
    for (const [x, words, color, side] of [
      [-1.4, 'Deepest valley', 'blue', 'left'],
      [1.5, 'Just a valley', 'red', 'right'],
    ]) {
      const [u, v] = walk(x, 0, 200).at(-1);
      s.label([u, v, f(u, v)], words, { note: 'height ' + f(u, v).toFixed(1).replace('-', '−'), color, side });
    }
  });
  d.notes([
    {
      head: 'Feel the slope',
      tex: '\\nabla f = (\\partial f/\\partial x,\\; \\partial f/\\partial y)',
      text: 'The gradient points straight uphill. It knows nothing beyond the spot you stand on.',
    },
    {
      head: 'Step the other way',
      tex: 'p_{k+1} = p_k - 0.1\\,\\nabla f(p_k)',
      text: 'Each dot is one step. Steep ground gives long steps, flat ground short ones.',
      color: 'blue',
    },
    {
      head: 'The start decides',
      text: 'The two balls begin almost side by side on the hill. Move them, and they can end up in the same valley.',
      color: 'red',
    },
  ]);
};
