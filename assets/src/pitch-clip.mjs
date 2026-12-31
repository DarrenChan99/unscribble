#!/usr/bin/env node
// The pitch without sound: an essay in a chat, then the same answer drawn. A bad diagram, then the same answer taught. Films the built site one settled frame at a time.
// node assets/src/pitch-clip.mjs out.mp4 [width height]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch } from '../../engine/draw.mjs';
const [out = 'pitch.mp4', W = 1920, H = 1080] = process.argv.slice(2),
  FPS = 30,
  page = 'file://' + fileURLToPath(new URL('../../docs/index.html', import.meta.url));
// [seconds, section, from, to]. "end" is the first screen, finished. The names with a dot are parts of the teaching half
const SHOTS = [
  [3.8, 'why', 0.08, 0.84],
  [2.6, 'sketch', 0.1, 0.98],
  [1.7, 'turn', 0.05, 0.97],
  [1, 'cut', 0.08, 0.95],
  [1.4, 'apart', 0.08, 0.97],
  [2.2, 'names', 0.04, 0.93],
  [0.5, 'names', 0.93, 0.93],
  [1.3, '.big'],
  [0.7, '.big>.stuck', 0, 1],
  [3, '.stuck', 0, 1.02],
  [0.5, '.stuck', 1.02, 1.02],
  [0.7, '.stuck>.lesson', 0, 1],
  [9, '.lesson', 0, 1],
  [2.8, 'end'],
];
const frames = SHOTS.flatMap(([sec, id, a, b]) =>
    Array.from({ length: Math.round(sec * FPS) }, (_, i, L) => ({ id, u: i / Math.max(1, sec * FPS - 1), a, b })),
  ),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pitch-')),
  browser = await launch(),
  LANES = 5,
  size = Math.ceil(frames.length / LANES);
try {
  const loop = fs.readFileSync(new URL('../lesson-light.webp', import.meta.url)).toString('base64');
  await Promise.all(
    Array.from({ length: LANES }, async (_, lane) => {
      const p = await browser.newPage({
        viewport: { width: W / 1.5, height: H / 1.5 },
        deviceScaleFactor: 1.5,
        colorScheme: 'light',
      });
      await p.addInitScript(() => {
        window.IntersectionObserver = class {
          observe() {}
          disconnect() {}
        };
      });
      await p.goto(page);
      await p.addStyleTag({
        content:
          '.four { visibility: hidden } header nav, #sketch p.on, #hero .cmd, #hero .free { display: none !important } .hid { opacity: 0 }',
      });
      await p.waitForTimeout(5600);
      let was = '';
      for (let i = lane * size; i < Math.min(frames.length, (lane + 1) * size); i++) {
        const { id, u, a, b } = frames[i],
          part = id[0] === '.',
          v = a + (b - a) * u,
          spot = (part && !id.includes('>')) || id === 'end' ? id : `${id} ${v}`;
        if (spot !== was) {
          was = spot;
          if (part)
            await p.evaluate(
              ([s, u]) => {
                const top = s => {
                  const r = document
                    .querySelector({ '.big': '.teach .big', '.lesson': '.teach .lesson' }[s] || s)
                    .getBoundingClientRect();
                  return (
                    scrollY +
                    r.top -
                    (s === '.lesson' ? 70 : (innerHeight + 40 - Math.min(r.height, innerHeight - 90)) / 2)
                  );
                };
                const [from, to = from] = s.split('>').map(top);
                scrollTo(0, from + (to - from) * u * u * (3 - 2 * u));
              },
              [id, id.includes('>') ? v : 0],
            );
          else
            await p.evaluate(s => {
              const [id, u] = s.split(' ');
              if (id === 'end') return scrollTo(0, 0);
              const [t, h] = site.at(id);
              scrollTo(0, t - 0.45 * innerHeight + u * h);
            }, spot);
          await p.waitForFunction(
            () => {
              const now = scrollY + ' ' + site.T(),
                same = window.lastT === now;
              window.lastT = now;
              return same;
            },
            null,
            { polling: 40 },
          );
          if (!part && id !== 'why') await p.waitForFunction(() => site.ready(), null, { timeout: 15000, polling: 30 });
          await p.waitForTimeout(part ? 200 : 60);
        }
        if (id === '.stuck') await p.evaluate(u => site.chat(u), v);
        if (id.endsWith('.lesson'))
          await p.evaluate(
            async ([data, u]) => {
              // the loop, frame by frame, at the moment u of its length
              const L = (window.loop ??= await (async () => {
                const d = new ImageDecoder({
                  type: 'image/webp',
                  data: Uint8Array.from(atob(data), c => c.charCodeAt(0)),
                });
                await d.tracks.ready;
                await d.completed;
                const c = document.createElement('canvas'),
                  at = [];
                c.width = 960;
                c.height = 760;
                c.style.cssText = 'display:block;position:static;width:100%;height:auto';
                document.querySelector('.window a').replaceWith(c);
                for (let i = 0; i < d.tracks.selectedTrack.frameCount; i++) {
                  const { image } = await d.decode({ frameIndex: i });
                  at.push([image.timestamp, await createImageBitmap(image)]);
                  image.close();
                }
                return { at, g: c.getContext('2d') };
              })());
              const t = u * L.at.at(-1)[0];
              L.g.drawImage(L.at.findLast(f => f[0] <= t)[1], 0, 0, 960, 760);
            },
            [loop, id === '.lesson' ? v : 0],
          );
        await p.screenshot({ path: path.join(tmp, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
      }
    }),
  );
  // Three stretches of one page. Each slides up into the next, like more scrolling.
  const cuts = [0, frames.findIndex(f => f.id[0] === '.'), frames.findIndex(f => f.id === 'end'), frames.length],
    S = 0.45,
    long = i => (cuts[i + 1] - cuts[i]) / FPS,
    slide = at => `xfade=transition=slideup:duration=${S}:offset=${at.toFixed(3)}`;
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    ...[0, 1, 2].flatMap(i => [
      '-framerate',
      String(FPS),
      '-start_number',
      String(cuts[i]),
      '-t',
      String(long(i)),
      '-i',
      path.join(tmp, '%05d.jpg'),
    ]),
    '-filter_complex',
    `[0][1]${slide(long(0) - S)}[a];[a][2]${slide(long(0) + long(1) - 2 * S)}`,
    '-c:v',
    'libx264',
    '-crf',
    '19',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    out,
  ]);
  console.log(`${out}  ${(frames.length / FPS - 2 * S).toFixed(1)} s  ${(fs.statSync(out).size / 1e6).toFixed(1)} MB`);
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
