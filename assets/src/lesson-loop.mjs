#!/usr/bin/env node
// The loop of the gradient descent lesson on the website: node assets/src/lesson-loop.mjs   Then: node docs/src/build.mjs
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import { launch } from '../../engine/draw.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'loop-')),
  lerp = (a, b, u) => a + (b - a) * u,
  smooth = u => u * u * (3 - 2 * u),
  b = await launch();
try {
  await Promise.all(
    ['light', 'dark'].map(async colorScheme => {
      const p = await b.newPage({ viewport: { width: 960, height: 760 }, colorScheme }),
        frames = [],
        shot = async ms => {
          const f = path.join(tmp, `${colorScheme}-${String(frames.length / 3).padStart(3, '0')}.png`);
          await p.screenshot({ path: f });
          frames.push('-d', String(ms), f);
        },
        seek = t =>
          p.evaluate(t => {
            lesson.player.pause();
            lesson.player.seek(t);
            lesson.render();
          }, t);
      let at = [560, 640];
      const hand = async (x, y) => {
          at = [x, y];
          await p.mouse.move(x, y);
          await p.evaluate(([x, y]) => {
            let c = document.querySelector('#hand');
            if (!c) {
              c = document.createElement('div');
              c.id = 'hand';
              c.style.cssText = 'position:fixed;left:0;top:0;z-index:99;pointer-events:none';
              c.innerHTML =
                '<svg width="24" height="34" viewBox="0 0 24 34"><path d="M2 2V26L8 20.5L12.5 31L17 29L12.5 19H21Z" fill="#fff" stroke="#1e1e1e" stroke-width="2" stroke-linejoin="round"/></svg>';
              document.body.append(c);
            }
            c.style.transform = `translate(${x - 2}px,${y - 2}px)`;
          }, at);
        },
        glide = async (to, n) => {
          const from = at;
          for (let i = 1; i <= n; i++) {
            const u = smooth(i / n);
            await hand(lerp(from[0], to[0], u), lerp(from[1], to[1], u));
            await p.waitForTimeout(60); // the hover color settles
            await shot(100);
          }
        };
      await p.addInitScript(() => {
        window.lessonHold = true;
      });
      await p.goto('file://' + path.join(here, '../../docs/demos/explain-gradient-descent.html'));
      await p.waitForFunction(() => window.lesson, null, { timeout: 60000 });
      const [guess, drag] = await p.evaluate(() => [
        lesson.scenes[0].asks.find(a => a.options).t,
        lesson.scenes[0].asks.find(a => a.kind === 'drag').t,
      ]);

      // the hill turns, then it asks
      for (let i = 0; i < 13; i++) {
        await seek(lerp(1.2, guess - 0.05, i / 12));
        await shot(i ? 100 : 500);
      }
      await seek(guess);
      await shot(600);
      // a guess
      const card = await p.locator('#desk .card').nth(1).boundingBox();
      await glide([card.x + card.width * 0.62, card.y + card.height * 0.5], 6);
      await shot(400);
      await p.mouse.down();
      await p.mouse.up();
      await p.evaluate(() => lesson.player.pause());
      await p.waitForTimeout(80);
      await shot(500);
      // and what happens
      for (let i = 1; i <= 28; i++) {
        await seek(lerp(guess, guess + 6, i / 28));
        await shot(i === 28 ? 1100 : 100);
      }
      // now you try: one side of the hill gets stuck, the other gets there
      await seek(drag);
      await p.waitForTimeout(80);
      await shot(500);
      const k = await p.locator('.knob .hit').first().boundingBox(),
        [x, y] = [k.x + k.width / 2, k.y + k.height / 2];
      await glide([x, y], 6);
      await p.mouse.down();
      await glide([x - 42, y - 14], 8);
      await glide([x + 66, y - 6], 16);
      await p.mouse.up();
      await p.waitForTimeout(150);
      await p.evaluate(() => lesson.player.pause());
      await shot(2000);
      const note = await p.locator('#desk .note').textContent();
      if (!/another valley/.test(note)) throw new Error(`the ball didn’t reach the deepest valley: ${note}`);
      const to = path.join(here, `../lesson-${colorScheme}.webp`);
      await promisify(execFile)('img2webp', ['-loop', '0', '-lossy', '-q', '45', '-m', '4', ...frames, '-o', to]);
      console.log(to, frames.length / 3 + ' frames', Math.round(fs.statSync(to).size / 1024) + ' KB');
      await p.close();
    }),
  );
} finally {
  await b.close();
  fs.rmSync(tmp, { recursive: true });
}
