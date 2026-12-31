// Backgrounds, made from a mood and a seed, only from things found on a desk: paint, ink, pencil, paper. Each is drawn once per scene and kept, so it costs nothing per frame.
// Bare paper is the default. Use one of these only when the place matters to the story, like a night sky. An idea, like how an AI learns, needs none.
import { CREAM, FX, INK, lerp, mix, noise, rnd } from './fx.mjs';
/** The painted window most scenes happen in. Its edge is a dry brush, never a ruler. Big things may break out of it onto the bare paper. */
export const WINDOW = (() => {
  const P = [],
    go = (a, b, n, s) => {
      for (let i = 0; i < n; i++) {
        const u = i / n,
          o = noise(i * 0.9, s) * 3.2;
        P.push(a[0] === b[0] ? [a[0] + o, lerp(a[1], b[1], u)] : [lerp(a[0], b[0], u), a[1] + o]);
      }
    };
  go([22, 236], [518, 236], 30, 1);
  go([518, 236], [518, 708], 28, 2);
  go([518, 708], [22, 708], 30, 3);
  go([22, 708], [22, 236], 28, 4);
  return P;
})();
/** Brush strokes in slightly different mixes of one paint.  */
const paint = (fx, color, s, { lean = -4 } = {}) => {
  fx.poly(WINDOW, color);
  fx.inside(WINDOW, () => {
    for (let i = 0; i < 85; i++) {
      const y = 236 + 476 * rnd(i, s + 2),
        x = -60 + 560 * rnd(i, s + 3),
        l = 120 + 260 * rnd(i, s + 4);
      fx.line(
        [
          [x, y],
          [x + l / 2, y + lean + noise(i, s) * 5],
          [x + l, y],
        ],
        mix(color, rnd(i, s + 5) > 0.5 ? '#ffffff' : INK, 0.05 + 0.1 * rnd(i, s + 6)),
        3 + 16 * rnd(i, s + 7),
        0.5,
      );
    }
  });
};
/** Each mood takes (fx, seed, { color }). */
export const MOODS = {
  /** A night sky painted on the page: strokes of blue, stars left as bare paper, constellations in pencil. */
  space(fx, s, { color = '#22386b' }) {
    paint(fx, color, s);
    fx.inside(WINDOW, () => {
      // drifts of lighter pencil, for far-off gas
      for (let k = 0; k < 3; k++)
        for (let i = 0; i < 46; i++) {
          const u = rnd(i, s + k * 9),
            x = 540 * u,
            y = [330, 600, 470][k] + (270 - x) * 0.55 + (rnd(i, s + k * 9 + 1) - 0.5) * 120,
            l = 16 + 34 * rnd(i, s + 8);
          fx.line(
            [
              [x, y],
              [x + l, y - l * 0.62],
            ],
            ['#4f8fc9', '#5a6fc4', '#3fa0a8'][k],
            1.6,
            0.5,
          );
        }
      for (let i = 0; i < 120; i++)
        fx.dot(
          540 * rnd(i, s + 20),
          240 + 470 * rnd(i, s + 21),
          0.7 + 1.5 * rnd(i, s + 22) ** 4,
          CREAM,
          0.5 + 0.5 * rnd(i, s + 23),
        );
      for (let i = 0; i < 9; i++)
        fx.spark(
          40 + 460 * rnd(i, s + 24),
          252 + 440 * rnd(i, s + 25),
          4 + 5 * rnd(i, s + 26),
          i % 3 ? CREAM : '#ffd98a',
        );
      for (const [x0, y0, k] of [
        [44, 268, 1],
        [408, 640, 2],
      ]) {
        let x = x0,
          y = y0;
        const P = [[x, y]];
        for (let i = 0; i < 4; i++) P.push([(x += 20 + 14 * rnd(i, s + k)), (y += (rnd(i, s + k + 5) - 0.45) * 44)]);
        fx.pen(P, '#a9c1ea', 1.1, s + k, 0.7);
        for (const p of P) fx.dot(...p, 2.6, CREAM);
      }
    });
  },
  /** Any painted window, one color. */
  paint(fx, s, { color = '#c4502a' }) {
    paint(fx, color, s, { lean: 9 });
  },
  /** Day: a wash of blue pencil, a sun, clouds in pen. */
  sky(fx, s, _) {
    for (let i = 0; i < 130; i++) {
      const y = 236 + 480 * rnd(i, s),
        x = -40 + 560 * rnd(i, s + 1),
        l = 60 + 170 * rnd(i, s + 2);
      fx.line(
        [
          [x, y],
          [x + l, y - l * 0.16],
        ],
        i % 3 ? '#a8d5ef' : '#c4e4f4',
        2 + 5 * rnd(i, s + 3),
        0.55,
      );
    }
    fx.ball(476, 286, 30, '#ffd043', s).shine(476, 286, 40, '#f0a020', 0, { n: 18 });
    [
      [70, 292, 0.8],
      [452, 640, 0.7],
      [56, 668, 0.85],
    ].forEach(([x, y, k], n) => {
      const B = Array.from({ length: 5 }, (_, i) => [
          x + (i - 2) * 26 * k,
          y - (i === 2 ? 20 : i % 2 ? 13 : 0) * k,
          (18 + 7 * rnd(i, s + n)) * k,
        ]),
        base = y + 14 * k,
        edge = [];
      for (const [i, [cx, cy, r]] of B.entries())
        for (let j = 0; j <= 12; j++) {
          const q = Math.PI + (j / 12) * Math.PI,
            p = [cx + Math.cos(q) * r, Math.min(base, cy + Math.sin(q) * r)];
          if (!B.some(([ax, ay, ar], m) => m !== i && Math.hypot(p[0] - ax, p[1] - ay) < ar - 0.5)) edge.push(p);
        }
      edge.sort((p, q) => p[0] - q[0]);
      fx.poly(edge, '#ffffff').pen(edge, '#4c6472', 1.8, s + n, 1, 1, true);
      for (let i = 0; i < 9; i++) {
        const a = lerp(edge[0][0] + 10, edge.at(-1)[0] - 12, i / 8);
        fx.line(
          [
            [a, base - 3],
            [a + 7 * k, base - 11 * k],
          ],
          '#8fb3c6',
          1.2,
        );
      }
    });
  },
};
/** Draws a page of this mood and returns the SVG. */
export const backdrop = ({ mood, seed = 1, ...o }) => {
  const fx = new FX();
  MOODS[mood](fx, seed, o);
  return fx.front;
};
