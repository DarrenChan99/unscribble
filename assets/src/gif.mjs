#!/usr/bin/env node
// gif.mjs <page.html from draw.mjs --turn> <out.gif or out.webp> [theme=light|dark] [slider name] [seconds]: a loop of the page turning once, with its slider going there and back.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch } from '../../engine/draw.mjs';
const theme = process.argv.includes('theme=dark') ? 'dark' : 'light',
  [file, to, name, secs = 8] = process.argv.slice(2).filter(a => !/^theme=/.test(a)),
  fps = 12,
  N = secs * fps,
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'gif-')),
  br = await launch();
let next = 0;
await Promise.all(
  [0, 1, 2].map(async () => {
    const pg = await br.newPage({
      viewport: { width: 1000, height: 800 },
      reducedMotion: 'reduce',
      colorScheme: theme,
    });
    await pg.goto('file://' + path.resolve(file));
    await pg.waitForSelector('html[data-ready]');
    await pg.addStyleTag({ content: '#hint, #theme { display: none !important } svg { outline: none !important }' });
    const r = await pg.evaluate(n => {
      const i = n && document.querySelector('#play input');
      return i ? [+i.min, +i.max, +i.step] : null;
    }, name);
    while (next < N) {
      const k = next++,
        u = k / N,
        e = (1 - Math.cos(u * 2 * Math.PI)) / 2;
      await pg.evaluate(
        ([a, q]) => window.view.set(a, 0, q),
        [
          r ? 32 * Math.sin(u * 2 * Math.PI) : 360 * u,
          r ? { [name]: Math.round((r[0] + (r[1] - r[0]) * e) / r[2]) * r[2] } : {},
        ],
      );
      await pg.screenshot({ path: path.join(tmp, `${String(k).padStart(4, '0')}.png`) });
    }
  }),
);
await br.close();
const frames = fs
  .readdirSync(tmp)
  .sort()
  .map(f => path.join(tmp, f));
try {
  if (/webp$/.test(to))
    execFileSync(
      'img2webp',
      ['-loop', '0', '-lossy', '-q', '55', '-m', '6', '-d', String(Math.round(1000 / fps)), ...frames, '-o', to],
      { stdio: 'ignore' },
    ); // comes with libwebp. About a third of the GIF
  else
    execFileSync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-framerate',
      String(fps),
      '-i',
      path.join(tmp, '%04d.png'),
      '-vf',
      'scale=760:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none:diff_mode=rectangle',
      to,
    ]);
} finally {
  fs.rmSync(tmp, { recursive: true });
}
console.log(to, Math.round(fs.statSync(to).size / 1024) + ' KB');
