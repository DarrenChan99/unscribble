#!/usr/bin/env node
// From the repo root: node assets/src/build.mjs
// Uses the drawing runtime and HarfBuzz's hb-view with FreeType and SVG support, and cwebp.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import path from 'node:path';
import { banner, picture as art } from './banner.mjs';
import { launch, render } from '../../engine/draw.mjs';
import { paper, ink, chalk, svg, stack } from './marks.mjs';

const file = name => fileURLToPath(new URL('../' + name, import.meta.url));
const { displayName = 'Unscribble' } = JSON.parse(fs.readFileSync(file('../package.json')));
const fontFile = file('../docs/excalifont.woff2'),
  font = fs.readFileSync(fontFile).toString('base64');
const write = (name, data) => fs.writeFileSync(file('brand/' + name + '.svg'), data + '\n');
fs.mkdirSync(file('brand'), { recursive: true });

// Keep only the outlines. Expand each use to avoid id collisions when the SVG is inlined.
function outline(text) {
  const source = execFileSync(
    'hb-view',
    [
      '--face-loader=ft',
      '--output-format=svg',
      '--background=none',
      '--ink',
      '--margin=3',
      '--font-size=100',
      fontFile,
      '--text=' + text,
    ],
    { encoding: 'utf8' },
  );
  const [, w, h] = source.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
  const glyphs = new Map(
    [...source.matchAll(/<g id="([^"]+)">\s*(?:<path d="([^"]+)")?/g)].map(([, id, d]) => [
      id,
      d?.replace(/\d+\.\d+/g, n => String(Math.round(+n * 100) / 100)),
    ]),
  );
  const paths = [...source.matchAll(/<use xlink:href="#([^"]+)" x="([^"]+)" y="([^"]+)"/g)].map(([, id, x, y]) => {
    if (!glyphs.has(id)) throw Error(`No outline for ${id}`);
    if (!glyphs.get(id)) return ''; // space
    return `<path transform="translate(${x} ${y})" d="${glyphs.get(id)}"/>`;
  });
  if (!paths.some(Boolean) || !(+w && +h)) throw Error('No lettering. Check hb-view and the display name.');
  return { w: +w, h: +h, paths: paths.join('\n') };
}

const letters = outline(displayName);
function wordmark(dark) {
  const color = dark ? chalk : ink;
  return svg(letters.w, letters.h, `<g stroke="${color}" stroke-width="1.5" fill="${color}">${letters.paths}</g>`);
}

for (const theme of ['light', 'dark']) write('wordmark-' + theme, wordmark(theme === 'dark'));

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'brand-'));
const browser = await launch();
try {
  const page = await browser.newPage();
  async function picture(name, width, height, body) {
    await page.setViewportSize({ width, height });
    await page.setContent(`<style>@font-face{font-family:E;src:url(data:font/woff2;base64,${font})}
      body{margin:0;font-family:E}svg{display:block}</style>${body}`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      if (document.fonts.values().next().value.status === 'error') throw Error('Excalifont did not load');
      for (const label of document.querySelectorAll('text')) {
        if (label.getComputedTextLength() > 520) throw Error('Pitch runs into the drawing');
      }
    });
    const png = name.startsWith('brand/') ? file(name + '.png') : path.join(tmp, 'x.png');
    await page.screenshot({ path: png });
    if (!name.startsWith('brand/')) execFileSync('cwebp', ['-quiet', '-q', '88', png, '-o', file(name + '.webp')]);
  }

  /** The mark by itself, on nothing: its size and its SVG. */
  const mark = async (theme, width) => {
    const { file: f } = await render(stack(theme, width), { theme, browser, out: tmp, name: `mark-${theme}-${width}` }),
      s = fs.readFileSync(f + '.svg', 'utf8'),
      [, w, h] = s.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    return { w: +w, h: +h, svg: s.replace(/<rect x="0" y="0"[^>]*><\/rect>/, '') };
  };
  const within = (m, n, x = (n - (m.w * n) / m.h) / 2) =>
    `<image x="${x}" width="${(m.w * n) / m.h}" height="${n}" href="data:image/svg+xml;base64,${Buffer.from(m.svg).toString('base64')}"/>`;
  const marks = { light: await mark('light', 3), dark: await mark('dark', 3) },
    tab = await mark('light', 9);
  for (const theme of ['light', 'dark']) write('mark-' + theme, (await mark(theme, 6)).svg);
  write(
    'favicon',
    svg(
      64,
      64,
      `<rect width="64" height="64" rx="13" fill="${paper}"/><g transform="translate(4 4)">${within(tab, 56)}</g>`,
    ),
  );
  await picture(
    'brand/icon-512',
    512,
    512,
    `<div style="background:${paper};padding:46px">${svg(420, 420, within(marks.light, 420))}</div>`,
  );

  for (const theme of ['light', 'dark']) {
    const { file: drawing } = await render(art(theme), { theme, browser, out: tmp, name: theme });
    const data = fs.readFileSync(drawing + '.svg').toString('base64');
    const word = {
      svg: wordmark(theme === 'dark'),
      width: letters.w,
      height: letters.h,
      mark: within(marks[theme], 118, 0),
    };
    await picture('banner-' + theme, 2382, 1104, banner(theme, data, word));
    if (theme === 'light') await picture('brand/social', 1280, 640, banner(theme, data, word, true));
  }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
