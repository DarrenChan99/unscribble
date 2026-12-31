#!/usr/bin/env node
// clip.mjs <page.html from draw.mjs --turn> <out.mp4> "<what you type>" [slider name] [size=1080x1080]: a short clip for a post. The request is typed, the drawing appears, then it turns and its slider goes there and back.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch } from '../../engine/draw.mjs';
const size = process.argv.find(a => /^size=/.test(a))?.slice(5) || '1080x1080',
  [W, H] = size.split('x').map(Number),
  [file, to, say, name] = process.argv.slice(2).filter(a => !/^size=/.test(a)),
  fps = 30,
  type = 1.6,
  wait = 0.5,
  move = 9,
  N = Math.round((type + wait + move) * fps),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-')),
  br = await launch();
let next = 0;
try {
  await Promise.all(
    [0, 1, 2, 3].map(async () => {
      const pg = await br.newPage({ viewport: { width: W, height: H }, reducedMotion: 'reduce', colorScheme: 'light' });
      await pg.goto('file://' + path.resolve(file));
      await pg.waitForSelector('html[data-ready]');
      await pg.addStyleTag({
        content: `#hint,#theme,#play{display:none!important} body>svg{outline:none!important;margin-top:120px} #say{position:fixed;left:40px;right:40px;top:36px;height:84px;border:3px solid #1e1e1e;border-radius:20px;font:40px Excalifont;display:flex;align-items:center;padding:0 28px;background:#fff}#say i{width:3px;height:44px;background:#1971c2;margin-left:6px}`,
      });
      await pg.evaluate(() => {
        const b = document.createElement('div');
        b.id = 'say';
        b.innerHTML = '<span></span><i></i>';
        document.body.append(b);
      });
      const r = await pg.evaluate(n => {
          const i = n && document.querySelector('#play input');
          return i ? [+i.min, +i.max, +i.step] : null;
        }, name),
        mid = r ? r[0] : 0;
      while (next < N) {
        const k = next++,
          t = k / fps,
          u = Math.max(0, (t - type - wait) / move),
          e = (1 - Math.cos(u * 2 * Math.PI)) / 2;
        await pg.evaluate(
          ([words, shown, a, q]) => {
            document.querySelector('#say span').textContent = words;
            document.querySelector('body > svg').style.opacity = shown;
            window.view.set(a, 0, q);
          },
          [
            say.slice(0, Math.ceil(say.length * Math.min(1, t / type))),
            Math.max(0, Math.min(1, (t - type - 0.15) / 0.35)),
            r ? 34 * Math.sin(u * 2 * Math.PI) : 360 * u,
            r ? { [name]: Math.round((mid + (r[1] - r[0]) * e) / r[2]) * r[2] } : {},
          ],
        );
        await pg.screenshot({ path: path.join(tmp, `${String(k).padStart(5, '0')}.png`) });
      }
    }),
  );
  execFileSync('ffmpeg', [
    '-y',
    '-v',
    'error',
    '-framerate',
    String(fps),
    '-i',
    path.join(tmp, '%05d.png'),
    '-c:v',
    'libx264',
    '-crf',
    '18',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    to,
  ]);
  console.log(to, Math.round(fs.statSync(to).size / 1024) + ' KB');
} finally {
  await br.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
