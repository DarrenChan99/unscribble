// u = x² and y = 3u, on three number lines with the same scale. A nudge is a strip that each step stretches.
// The nudge runs from x - 0.2 to x + 0.2. Since (x + h)² - (x - h)² = 4xh, u moves exactly 2x times as far, for any h.
import { measure } from '../engine/kit.mjs';
const h = 0.2,
  map = [x => x, x => x * x, x => 3 * x * x];
/** How far x, u and y move. */
export const nudge = x => map.map(g => g(x + h) - g(x - h));
export const vars = { x: { min: 0.5, max: 1.5, step: 0.05, value: 1, label: 'Move x' } };
const say = v => String(+v.toFixed(2));

export default (d, { x }) => {
  const [dx, du, dy] = nudge(x),
    rate = say(du / dx),
    total = say(dy / dx);
  d.setup({
    message:
      'A nudge in x is stretched on its way to u, and stretched again on its way to y. The two stretches multiply.',
  });
  d.title('The chain rule: two stretches in a row multiply');
  // Three steps coming down toward you, each centered. o is where its zero stands.
  const lines = [
    ['x', 'x = ' + say(x), 1.75, 'blue'],
    ['u', 'u = x²', 3, 'violet'],
    ['y', 'y = 3u', 9, 'red'],
  ].map(([n, name, to, color], i) => ({ n, name, to, color, o: -to / 2, p: 5 - 2.5 * i, z: 3 - 1.5 * i }));
  d.scene3({ yaw: 14, pitch: 34, fit: [60, 85, 1060, 480] }, s => {
    lines.forEach(({ n, name, to, color, o, p, z }, i) => {
      const [a, b] = [x - h, x + h].map(v => o + map[i](v)),
        next = lines[i + 1];
      s.box(o - 0.35, p - 0.5, z - 0.4, to + 0.7, 1, 0.4, { name: n + ' line', fill: 'gray', width: 1.4 });
      for (let k = 0; k <= to; k++) {
        s.line(
          [
            [o + k, p - 0.5, z + 0.02],
            [o + k, p - 0.1, z + 0.02],
          ],
          { width: 2 },
        );
        s.tag([o + k, p - 0.5, z - 0.2], String(k), { size: 18, hide: true });
      }
      s.tag([o + to + 0.35, p, z - 0.2], name, { size: 28, color, dx: 62 });
      // The nudge, cut into pieces as wide as the nudge in x. Count them.
      for (let k = 0; a + k * dx < b - 1e-9; k++)
        s.box(a + k * dx, p - 0.3, z, Math.min(dx, b - a - k * dx), 0.6, 0.4, {
          name: `${n} block ${k + 1}`,
          fill: color,
          width: 1.6,
        });
      if (!next) return;
      const from = p - 0.5,
        to2 = next.p + 0.5;
      s.surf(
        (v, t) => {
          const X = x - h + 2 * h * v,
            l = o + map[i](X),
            r = next.o + map[i + 1](X);
          return [l + (r - l) * t, from + (to2 - from) * t, z + (next.z - z) * t];
        },
        { u: [0, 1, 8], v: [0, 1, 1], name: 'stretch to ' + next.n, fill: next.color, width: 1.4 },
      );
      for (let k = 0; k <= to; k += i ? 0.5 : 0.25)
        s.line(
          [
            [o + k, from, z],
            [next.o + (i ? 3 * k : k * k), to2, next.z],
          ],
          { width: 1, color: 'gray' },
        );
      s.tag([(o + to + next.o + next.to) / 2 + 1, (from + to2) / 2, (z + next.z) / 2], '× ' + (i ? 3 : rate), {
        size: 44,
        color: next.color,
      });
    });
  });
  let left = 110;
  for (const [words, color] of [
    [rate, 'violet'],
    ['× 3', 'red'],
    ['= ' + total, 'ink'],
  ]) {
    d.text(left, 115, words, { size: 44, color });
    left += measure(words, 44) + 16;
  }
  d.notes([
    {
      head: 'First stretch',
      tex: '\\frac{du}{dx} = 2x = ' + rate,
      text: `Near x = ${say(x)}, u moves ${rate} times as far as x.`,
      color: 'violet',
    },
    {
      head: 'Second stretch',
      tex: '\\frac{dy}{du} = 3',
      text: 'Wherever you are, y moves 3 times as far as u.',
      color: 'red',
    },
    {
      head: 'Together',
      tex: `\\frac{dy}{dx} = \\frac{dy}{du}\\cdot\\frac{du}{dx} = ${total}`,
      text: 'One block in x becomes this many blocks in y. Count them.',
    },
  ]);
};
