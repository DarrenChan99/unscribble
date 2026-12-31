// walk.mjs <lesson.html ...>: goes through built lessons like a learner, once pressing Go on all the way and once with the clock sped up.
// Fails on a stop with no way on, a click that does nothing, a full desk, a page error or a second clock. About 20 seconds.
import path from 'node:path';
import { launch } from './build.mjs';
const files = process.argv.slice(2).map(f => path.resolve(f)),
  br = await launch();
let bad = 0;
const st = pg =>
  pg.evaluate(() => {
    const p = lesson.player,
      k = p.pending(),
      s = lesson.scenes[p.where()[0]],
      g = [...document.querySelectorAll('#desk .go')].find(b => /Go on|Skip|Start again/.test(b.textContent));
    return {
      t: p.t,
      end:
        p.t >= p.dur - 1e-6 ||
        (s.name === 'summary' && k?.q.kind === 'rest') ||
        (!!k?.q.free && s === lesson.scenes.at(-1)),
      name: s.name,
      playing: p.playing,
      kind: k?.q.kind,
      done: k?.done,
      go: !!g && !g.hidden && g.offsetWidth > 0,
      label: g?.textContent,
      opt: k?.q.options?.findIndex(o => o.ok),
      ans: k?.q.answer,
      over: document.querySelector('#desk').scrollHeight > document.querySelector('#desk').clientHeight + 1,
    };
  });
const GO = pg =>
  pg.evaluate(() =>
    [...document.querySelectorAll('#desk .go')].find(b => /Go on|Skip|Start again/.test(b.textContent)).click(),
  );
async function answer(pg, s) {
  if (s.kind === 'fill')
    await pg.evaluate(() =>
      document.querySelectorAll('.fill select').forEach(h => {
        h.value = 0;
        h.dispatchEvent(new Event('change'));
      }),
    );
  else if (s.opt >= 0) await pg.locator(`.card[data-n="${s.opt}"]`).click();
  else if (s.opt === -1) await pg.locator('.card').first().click();
  else if (s.ans != null) {
    await pg.fill('input[type=text]', String(s.ans));
    await pg.keyboard.press('Enter');
  } else {
    await pg.evaluate(() =>
      [...document.querySelectorAll('#desk .link')].find(b => b.textContent == 'Show me').click(),
    );
    await pg.waitForFunction(() => lesson.player.pending()?.done, null, { timeout: 5000 });
  }
}
async function film(l) {
  const pg = await br.newPage(),
    errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.addInitScript(() => {
    window.lessonHold = true;
  });
  await pg.goto('file://' + l);
  await pg.waitForFunction(() => window.lesson);
  const r = await pg.evaluate(() => {
    const m = lesson.film(['scene']);
    let b = 0;
    for (let t = 0; t < m.dur; t += 0.5) {
      m.seek(t);
      if ([...document.querySelectorAll('#desk .go')].some(x => /Go on/.test(x.textContent))) b++;
    }
    return { secs: Math.round(m.dur), buttons: b };
  });
  if (errs.length || r.buttons) bad++;
  console.log(JSON.stringify({ l: l.split('/').pop(), mode: 'film', ...r, errs }));
  await pg.close();
}
async function walk(l, mode) {
  const pg = await br.newPage({
      viewport: mode === 'skip' ? { width: 1280, height: 800 } : { width: 900, height: 700 },
    }),
    errs = [];
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + l);
  await pg.waitForFunction(() => window.lesson);
  if (mode === 'fast')
    await pg.evaluate(() => {
      const p = lesson.player,
        t = p.tick.bind(p);
      p.tick = d => t(d * 12);
    });
  const dead = [],
    over = [],
    lag = [];
  let n = 0,
    skips = 0,
    drag = null;
  const t0 = Date.now();
  for (; n < 400; n++) {
    const s = await st(pg);
    if (s.over && !over.includes(s.name)) over.push(s.name);
    if (s.end) {
      if (!s.go) dead.push('end');
      break;
    }
    if (s.playing) {
      if (mode === 'fast') {
        await pg.waitForTimeout(60);
        continue;
      }
      if (!s.go) {
        dead.push(s.name + '@play');
        break;
      }
      const a = await pg.evaluate(async () => {
        const p = lesson.player,
          b = p.t,
          x = performance.now();
        [...document.querySelectorAll('#desk .go')].find(b => /Go on|Skip/.test(b.textContent)).click();
        return [p.t - b, performance.now() - x];
      });
      if (!(a[0] > 0)) dead.push(s.name + ' no jump');
      lag.push(a[1]);
      skips++;
      continue;
    }
    if (!s.kind) {
      dead.push(s.name + ' stopped nowhere');
      break;
    }
    if (!s.done) {
      if (s.kind === 'drag' && !drag) {
        const k = pg.locator('.knob').first(),
          b = await k.locator('.dot').boundingBox();
        await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
        await pg.mouse.down();
        for (let i = 1; i <= 30; i++) await pg.mouse.move(b.x + i * 6, b.y - i);
        await pg.mouse.up();
        const e = await k.locator('.dot').boundingBox();
        drag = Math.round(Math.hypot(e.x - b.x, e.y - b.y));
        if ((await st(pg)).done) continue;
      }
      await answer(pg, s);
      if ((await st(pg)).kind === 'pick' && !s.go) await pg.waitForTimeout(30);
      continue;
    }
    if (!s.go) {
      dead.push(s.name + '/' + s.kind);
      break;
    }
    await GO(pg);
  }
  // mash: 40 quick clicks may not start two clocks
  await pg.evaluate(() => {
    lesson.player.seek(0);
    lesson.render();
  });
  await GO(pg);
  await pg.evaluate(() => {
    window.R = 0;
    const p = lesson.player,
      t = p.tick.bind(p);
    p.tick = d => {
      R++;
      t(0);
    };
  });
  for (let i = 0; i < 10; i++) await pg.keyboard.press('Space');
  const r = await pg.evaluate(async () => {
    const p = lesson.player;
    if (!p.playing) document.querySelector('#play').click();
    R = 0;
    let f = 0,
      on = 1;
    const c = () => {
      f++;
      on && requestAnimationFrame(c);
    };
    requestAnimationFrame(c);
    await new Promise(r => setTimeout(r, 500));
    on = 0;
    return [R, f];
  });
  lag.sort((a, b) => b - a);
  if (dead.length || over.length || errs.length || r[0] > r[1] + 2 || lag[0] > 200) bad++;
  console.log(
    JSON.stringify({
      l: l.split('/').pop(),
      mode,
      steps: n,
      skips,
      dead,
      over,
      dragMovedPx: drag,
      worstClickMs: lag[0]?.toFixed(1),
      ticksVsFrames: r,
      secs: ((Date.now() - t0) / 1000).toFixed(0),
      errs,
    }),
  );
  await pg.close();
}
try {
  await Promise.all(files.flatMap(f => [walk(f, 'skip'), walk(f, 'fast'), film(f)]));
} finally {
  await br.close();
}
process.exit(bad ? 1 : 0);
