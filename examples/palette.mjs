// Every color in the skill, light and dark. Lines are for outlines and words, fills are for shading.
import { PEN, PEN_DARK, THEMES } from '../engine/kit.mjs';
export default d => {
  d.setup({
    message: 'Each color is a pair, a strong line and a soft fill, with a brighter set for dark pages.',
    rules: { maxColors: 30 },
  });
  d.title('The palette: a strong line and a soft fill');
  const names = Object.keys(PEN),
    side = (x, title, pen, t) => {
      d.poly(
        [
          [x, 100],
          [x + 470, 100],
          [x + 470, 610],
          [x, 610],
        ],
        { fill: t.bg, stroke: THEMES.light.mute, width: 1 },
      );
      d.text(x + 30, 122, title, { size: 24, color: t.ink });
      names.forEach((n, i) => {
        const y = 200 + i * 68,
          [line, fill] = pen[n];
        d.poly(
          [
            [x + 30, y - 22],
            [x + 110, y - 22],
            [x + 110, y + 22],
            [x + 30, y + 22],
          ],
          { fill, stroke: line, fillStyle: 'hachure' },
        );
        d.freeArrow(
          [
            [x + 130, y],
            [x + 200, y],
          ],
          { strokeColor: line },
        );
        d.text(x + 220, y - 25, n, { color: line });
        d.text(x + 220, y, `${line}  ${fill}`, { size: 18, color: line, font: 'code' });
      });
    };
  side(40, 'On a light page', PEN, THEMES.light);
  side(550, 'On a dark page', PEN_DARK, THEMES.dark);
};
