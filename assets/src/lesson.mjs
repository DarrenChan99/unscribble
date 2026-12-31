// node assets/src/lesson.mjs from the repo root. Plays the opening of the gradient descent lesson in the real player, with a real mouse:
// the land turns, a wrong guess, the two balls split, then the learner drags the start until the path flips to the other valley.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, open } from '../../engine/build.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'lesson-')), MS = 100;
execFileSync(process.execPath, ['engine/build.mjs', 'examples/explain/gradient-descent.mjs', '--out', dir], { stdio: 'inherit' });
const br = await launch(), ease = u => u * u * (3 - 2 * u);
async function film(theme) {
  const pg = await open(br, path.join(dir, 'gradient-descent.html'), { width: 960, height: 760, theme });
  // screenshots leave the pointer out, so the page draws one where the mouse is
  await pg.evaluate(() => { const c = document.createElement('div'); c.innerHTML = '<svg width="30" height="36" viewBox="0 0 30 36"><path d="M3 2v26l7-6 5 11 5-2-5-11h9z" fill="#fff" stroke="#1e1e1e" stroke-width="2.2" stroke-linejoin="round"/></svg>'; c.style.cssText = 'position:fixed;left:0;top:0;z-index:9;pointer-events:none;transform:translate(900px,800px)'; document.body.append(c); addEventListener('pointermove', e => { c.style.transform = `translate(${e.clientX - 3}px,${e.clientY - 2}px)`; }, true); });
  const [guess, drag] = await pg.evaluate(() => lesson.scenes[0].asks.map(a => a.t)), fogAt = await pg.evaluate(() => lesson.scenes[0].steps[2].t0), frames = []; let mouse = [900, 800], ms = 0;
  const seek = t => pg.evaluate(t => { lesson.player.pause(); lesson.player.seek(t); lesson.render(); }, t);
  async function shot(hold = MS) { const file = path.join(dir, `${theme}-${frames.length}.png`); await pg.screenshot({ path: file }); frames.push('-d', String(hold), file); ms += hold; }
  async function go(x, y, n) { const [a, b] = mouse; for (let i = 1; i <= n; i++) { const u = ease(i / n); await pg.mouse.move(a + (x - a) * u, b + (y - b) * u); await shot(); } mouse = [x, y]; }
  const desk = () => pg.locator('#desk').innerText();

  await seek(1.25); await shot(500);
  for (let i = 1; i <= 13; i++) { await seek(1.25 + (guess - 1.25) * i / 13); await shot(); }
  const card = await pg.locator('#desk .card').filter({ hasText: 'deepest valley' }).boundingBox();
  mouse = [700, 740]; await shot(500); await go(card.x + card.width * .6, card.y + card.height * .6, 6); await shot(300);
  await pg.mouse.down(); await shot(120); await pg.mouse.up(); await pg.evaluate(() => lesson.player.pause()); await shot(500);
  for (let i = 1; i <= 28; i++) { await seek(guess + .03 + (fogAt - .05 - guess) * i / 28); await shot(); }
  if (!/they split/.test(await desk())) throw Error('The wrong guess did not get its answer');
  await shot(1000);
  await seek(drag); const from = await pg.locator('.knob .dot').first().boundingBox(), start = [from.x + from.width / 2, from.y + from.height / 2];
  // where a start at (x, y) on the land is on the screen
  const spot = (x, y) => pg.evaluate(([x, y]) => { const p = lesson.player, h = p.pending().q.handles[0], v = p.frame('light').v, a = h.at(v), b = h.at({ ...v, x, y }), k = document.querySelector('#stage g').getScreenCTM().a; return [(b[0] - a[0]) * k, (b[1] - a[1]) * k]; }, [x, y]);
  const put = async (x, y) => { const [a, b] = await spot(x, y); return [start[0] + a, start[1] + b]; }, left = await put(-1.1, 1.5), right = await put(.6, 1.5);
  await shot(500); await go(...start, 6); await pg.mouse.down(); await go(...left, 8); await go(...right, 16); await pg.mouse.up();
  await pg.waitForFunction(() => /another valley/.test(document.querySelector('#desk').innerText), null, { timeout: 5000 }); // the drag reached the deepest valley
  await shot(2000);
  if (pg.errors.length) throw Error(pg.errors.join('\n')); await pg.close();
  const to = `assets/lesson-${theme}.webp`; execFileSync('img2webp', ['-loop', '0', '-lossy', '-q', '42', '-m', '6', ...frames, '-o', to], { stdio: 'ignore' });
  const bytes = fs.statSync(to).size; console.log(to, bytes, `${(ms / 1000).toFixed(1)} s, ${frames.length / 3} frames`); if (bytes > 900000) throw Error('Lesson exceeds 900 KB');
}
try { for (const theme of ['light', 'dark']) await film(theme); } // one at a time: two tabs at once can hang a screenshot
finally { await br.close(); fs.rmSync(dir, { recursive: true }); }
process.exit(0);
