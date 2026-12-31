// node assets/src/badge.mjs   Two small tags, a logo and its name, to sit inside a line of text: assets/tag-rust-*.svg and assets/tag-haiku-*.svg. Needs hb-view.
// The Rust logo is by the Rust project, CC BY, recolored. See the credit in README.md, and keep it there.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const file = f => fileURLToPath(new URL(f, import.meta.url)),
  path = n => fs.readFileSync(file(`logos/${n}.svg`), 'utf8').match(/ d="([^"]+)"/)[1];
const LOW = 7; // empty room under the tag. "middle" lines a picture up with the middle of small letters, and this lifts it to the middle of the capitals
function letters(text) {
  const src = execFileSync(
      'hb-view',
      [
        '--face-loader=ft',
        '--output-format=svg',
        '--background=none',
        '--ink',
        '--margin=0',
        '--font-size=100',
        file('../../docs/excalifont.woff2'),
        `--text=${text}`,
      ],
      { encoding: 'utf8' },
    ),
    [, w, h] = src.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const shape = Object.fromEntries(
    [...src.matchAll(/<g id="([^"]+)">\s*(?:<path d="([^"]+)")?/g)].map(([, id, d]) => [
      id,
      d?.replace(/\d+\.\d+/g, n => String(Math.round(n * 10) / 10)),
    ]),
  );
  return {
    w: +w,
    h: +h,
    art: [...src.matchAll(/<use xlink:href="#([^"]+)" x="([^"]+)" y="([^"]+)"/g)]
      .map(([, id, x, y]) => (shape[id] ? `<path transform="translate(${x} ${y})" d="${shape[id]}"/>` : ''))
      .join(''),
  };
}
for (const [name, logo, text, looks] of [
  ['rust', 'rust', 'Rust', { light: ['#c2410c', '#c2410c', '#fde4d6'], dark: ['#ff8f55', '#ff8f55', '#2b2c2f'] }],
  [
    'haiku',
    'claude',
    'Claude Haiku 5.5',
    { light: ['#d97757', '#202124', '#f6e6dc'], dark: ['#e08b6d', '#f1eee4', '#2b2c2f'] },
  ],
]) {
  const { w, h, art } = letters(text),
    k = 24 / h,
    W = Math.round(46 + w * k + 13);
  for (const [theme, [mark, ink, tag]] of Object.entries(looks))
    fs.writeFileSync(
      file(`../tag-${name}-${theme}.svg`),
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${44 + LOW}" viewBox="0 0 ${W} ${44 + LOW}" role="img" aria-label="${text}"><rect x="1" y="1" width="${W - 2}" height="42" rx="11" fill="${tag}"${theme === 'dark' ? ` stroke="${mark}" stroke-width="1.8"` : ''}/><path fill="${mark}" transform="translate(10 7) scale(1.25)" d="${path(logo)}"/><g fill="${ink}" stroke="${ink}" stroke-width="3" transform="translate(46 ${((44 - h * k) / 2).toFixed(2)}) scale(${k.toFixed(4)})">${art}</g></svg>\n`,
    );
  console.log(`tag-${name} ${W} x ${44 + LOW}`);
}
