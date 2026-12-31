#!/usr/bin/env node
// Two moments of the real moon lesson, for the teaching picture: node assets/src/lesson.mjs   Then: node assets/src/readme.mjs teach
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { launch } from '../../engine/draw.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  out = path.join(here, 'lesson'),
  b = await launch();
fs.mkdirSync(out, { recursive: true });
try {
  for (const colorScheme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 900, height: 700 }, deviceScaleFactor: 1.5, colorScheme }),
      pick = t => p.getByRole('button', { name: t }).first(),
      shot = async n => {
        const f = path.join(out, `${n}-${colorScheme}`);
        await p.screenshot({ path: f + '.png', clip: { x: 0, y: 84, width: 900, height: 484 } });
        execFileSync('cwebp', ['-quiet', '-q', '86', f + '.png', '-o', f + '.webp']);
        fs.rmSync(f + '.png');
      };
    await p.goto('file://' + path.join(here, '../../docs/demos/explain-moon.html'));
    await p.waitForFunction(() => window.lesson, null, { timeout: 60000 });
    const to = (n, more = 0) =>
      p.evaluate(
        ([n, more]) => {
          const L = window.lesson,
            a = L.scenes[0].asks.filter(a => a.options)[n];
          L.player.pause?.();
          L.player.seek(a.t + more);
          L.render();
        },
        [n, more],
      );
    await to(1);
    await p.waitForTimeout(900);
    await shot('ask');
    await pick('When Earth is in the middle').click();
    await p.waitForFunction(
      () =>
        /whole lit half faces us/.test(document.body.textContent) &&
        window.lesson.player.t > window.lesson.scenes[0].asks.filter(a => a.options)[1].t + 2.4,
      null,
      { timeout: 60000 },
    );
    await p.evaluate(() => window.lesson.player.pause?.());
    await p.waitForTimeout(500);
    await shot('show');
    await p.close();
  }
} finally {
  await b.close();
}
