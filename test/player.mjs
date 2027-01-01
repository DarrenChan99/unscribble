// player.mjs <lesson.html ...>: presses every control the way a hand does, with a real mouse that stays down for a moment, and checks that each press did its job.
// Clicks sent from code skip what goes wrong between mouse down and mouse up, so they can't find a dead button.
import path from 'node:path';
import { launch } from '../engine/build.mjs';
const files = process.argv.slice(2).map(f => path.resolve(f)),
  br = await launch(),
  N = +process.env.N || 12;
let bad = 0;
const state = pg =>
  pg.evaluate(() => {
    const p = lesson.player,
      a = p.pending();
    return {
      t: p.t,
      dur: p.dur,
      playing: p.playing,
      kind: a?.q.kind,
      free: !!a?.q.free,
      done: a?.done,
      last: p.where()[0] === lesson.scenes.length - 1,
    };
  });
async function hands(f) {
  const pg = await br.newPage({ viewport: { width: 1100, height: 760 } }),
    miss = {},
    tried = {},
    errs = [],
    wait = ms => pg.waitForTimeout(ms);
  pg.on('pageerror', e => errs.push(e.message));
  await pg.goto('file://' + f);
  await pg.waitForFunction(() => window.lesson);
  let n = 0;
  const press = async (sel, hold = 40 + 23 * (n++ % 5)) => {
    const b = await pg.locator(sel).first().boundingBox();
    if (!b) return false;
    await pg.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await wait((n * 7) % 17);
    await pg.mouse.down();
    await wait(hold);
    await pg.mouse.up();
    return true;
  };
  const check = (what, ok) => {
      tried[what] = (tried[what] || 0) + 1;
      if (!ok) miss[what] = (miss[what] || 0) + 1;
    },
    seek = t =>
      pg.evaluate(t => {
        lesson.player.seek(t);
        lesson.render();
      }, t),
    GO = '#desk .go:not([type=submit])';
  const rests = await pg.evaluate(() => {
      const p = lesson.player;
      return p.scenes
        .flatMap((s, i) => s.asks.filter(a => a.kind === 'rest' || a.free).map(a => a.t + p.starts[i]))
        .filter(t => t < p.dur - 0.5);
    }),
    some = i => rests[i % rests.length];
  for (let i = 0; i < N && rests.length; i++)
    for (const [what, act] of [
      ['Go on at a stop', () => press(GO)],
      ['Play at a stop', () => press('#play')],
      ['Space at a stop', () => pg.keyboard.press('Space')],
      ['click the picture at a stop', () => press('#stage')],
    ]) {
      await pg.evaluate(() => document.activeElement.blur());
      await seek(some(i));
      await wait(30);
      await act();
      let went = false; // a busy computer may need longer than one look
      for (let k = 0; k < 12 && !went; k++) {
        await wait(130);
        went = (await state(pg)).t > some(i) + 0.03;
      }
      check(what, went);
    }
  for (let i = 0; i < N; i++) {
    const from = await pg.evaluate(u => lesson.player.dur * u + 0.05, i / N);
    await seek(from);
    await pg.keyboard.press('k');
    await wait(60);
    if (!(await state(pg)).playing) continue;
    await press('#play');
    let on = true; // a busy computer may need longer than one look
    for (let k = 0; k < 8 && on; k++) {
      await wait(60);
      on = (await state(pg)).playing;
    }
    // if the lesson came to a stop of its own during the click, the click rightly went on from there
    const stopped = pg.evaluate(x => lesson.player.stops.some(t => t > x && t <= lesson.player.t), from);
    check('Pause while it plays', !on || (await stopped));
    await seek(from);
    await pg.keyboard.press('k');
    await wait(60);
    const a = await state(pg);
    if (!a.playing) continue;
    await press(GO);
    await wait(60);
    const b = await state(pg);
    check(
      'Go on while it plays',
      b.t - a.t > 0.45 ||
        !b.playing ||
        (await pg.evaluate(([x, y]) => lesson.player.stops.some(t => t > x && t <= y), [a.t, b.t])),
    );
  }
  for (const [x0, x1] of [
    [0.1, 0.6],
    [0.7, 0.2],
  ]) {
    const b = await pg.locator('#scrub').boundingBox(),
      y = b.y + b.height / 2;
    await pg.mouse.move(b.x + b.width * x0, y);
    await pg.mouse.down();
    for (let i = 1; i <= 8; i++) await pg.mouse.move(b.x + b.width * (x0 + ((x1 - x0) * i) / 8), y);
    await pg.mouse.up();
    await wait(40);
    check(
      'Drag the time bar',
      Math.abs((await pg.evaluate(() => +document.querySelector('#scrub input').value)) - x1) < 0.06,
    );
  }
  // sliders the reader can play with
  const free = await pg.evaluate(() => {
    const p = lesson.player;
    return p.scenes.flatMap((s, i) =>
      s.asks.filter(a => a.free && (a.sliders || a.slider)).map(a => a.t + p.starts[i]),
    );
  });
  for (const t of free)
    for (let i = 0; i < 4; i++) {
      await seek(0);
      await seek(t);
      await wait(150);
      const val = () => pg.evaluate(() => +document.querySelector('.slide input').value),
        run = '.slide .link',
        loops = () => pg.evaluate(() => +document.querySelector('.slide:has(.link) input').value),
        moves = async () => {
          const a = await loops();
          await wait(160);
          return a !== (await loops());
        };
      if (await pg.locator(run).count()) {
        check('a loop starts by itself', await moves());
        await press(run);
        await wait(40);
        check('Stop a loop', !(await moves()));
        await press(run);
        await wait(40);
        check('Run a loop', await moves());
      }
      const b = await pg.locator('.slide input').first().boundingBox(),
        y = b.y + b.height / 2,
        to = i % 2 ? 0.25 : 0.8;
      await pg.mouse.move(b.x + b.width * 0.5, y);
      await pg.mouse.down();
      await wait(80);
      await pg.mouse.move(b.x + b.width * to, y, { steps: 5 });
      await wait(80);
      const share = () =>
        pg.evaluate(() => {
          const r = document.querySelector('.slide input');
          return (r.value - r.min) / (r.max - r.min);
        });
      check('Drag a slider', Math.abs((await share()) - to) < 0.08);
      await pg.mouse.up();
      await wait(120);
      check('A slider stays where you leave it', Math.abs((await share()) - to) < 0.08);
    }
  {
    // the button never moves, wherever the lesson is
    const at = await pg.evaluate(() => {
      const g = document.querySelector('#desk .go:not([type=submit])'),
        Y = new Map(),
        p = lesson.player;
      for (let t = 0; t <= p.dur; t += 0.25) {
        p.seek(t);
        lesson.render();
        if (!g.hidden) {
          const b = g.getBoundingClientRect(),
            k = Math.round(b.bottom) + ',' + Math.round(b.right);
          Y.set(k, (Y.get(k) || 0) + 1);
        }
      }
      return [...Y];
    });
    check('Go on stays in one place', at.length === 1);
  }
  {
    // back, play, forward: in that order for the eye and for Tab, evenly spaced, and still while the icon changes
    const seen = [];
    for (const [w, h] of [
      [1100, 760],
      [390, 844],
    ]) {
      await pg.setViewportSize({ width: w, height: h });
      seen.push(
        ...(await pg.evaluate(async () => {
          const p = lesson.player,
            out = [],
            look = () => {
              lesson.render();
              const L = [...document.querySelectorAll('#bar button')].slice(0, 3),
                [a, b, c] = L.map(e => e.getBoundingClientRect()),
                mid = r => r.top + r.height / 2;
              out.push({
                face: L[1].dataset.face,
                at: b.left,
                ok:
                  L.map(e => e.id).join() === 'back,play,next' &&
                  b.left > a.right &&
                  Math.abs(b.left - a.right - (c.left - b.right)) < 0.5 &&
                  Math.max(Math.abs(mid(a) - mid(b)), Math.abs(mid(c) - mid(b))) < 0.5,
              });
            };
          p.pause();
          p.seek(0);
          look();
          p.play();
          look();
          p.pause();
          p.seek(p.dur);
          look();
          return out;
        })),
      );
    }
    check(
      'Play sits between back and forward',
      seen.every((s, i) => s.ok && s.at === seen[i - (i % 3)].at) &&
        seen.map(s => s.face).join() === 'play,pause,again,play,pause,again',
    );
  }
  if (errs.length || Object.keys(miss).length) bad++;
  console.log(
    `${errs.length || Object.keys(miss).length ? 'FAIL' : 'ok'} ${path.basename(f)}: ${Object.entries(tried)
      .map(([k, v]) => `${k} ${v - (miss[k] || 0)}/${v}`)
      .join(', ')}${errs.length ? ' ERRORS ' + errs.slice(0, 3) : ''}`,
  );
  await pg.close();
}
// one fault a learner hit, one check each. Every group gets its own page, so they run side by side
async function faults(f) {
  const tried = [],
    miss = [],
    errs = [],
    check = (what, ok) => {
      tried.push(what);
      if (!ok) miss.push(what);
    },
    B = path.basename(f);
  const page = async (o = {}) => {
    const { play, ...c } = o,
      cx = await br.newContext({ viewport: { width: 1100, height: 760 }, ...c }),
      pg = await cx.newPage();
    pg.on('pageerror', e => errs.push(e.message));
    if (!play)
      await pg.addInitScript(() => {
        window.lessonHold = true;
      });
    await pg.goto('file://' + f);
    await pg.waitForFunction(() => window.lesson);
    return pg;
  };
  const T = pg => pg.evaluate(() => lesson.player.t),
    playing = pg => pg.evaluate(() => lesson.player.playing),
    seek = (pg, t) =>
      pg.evaluate(t => {
        lesson.player.seek(t);
        lesson.render();
      }, t),
    note = pg => pg.evaluate(() => document.querySelector('#desk .note')?.textContent || ''),
    done = pg => pg.evaluate(() => !!lesson.player.pending()?.done),
    touch = { hasTouch: true, isMobile: true },
    soon = async fn => {
      for (let i = 0; i < 60; i++) {
        if (await fn()) return true;
        await new Promise(r => setTimeout(r, 50));
      }
      return false;
    };
  const probe = await page(),
    asks = await probe.evaluate(() => {
      const p = lesson.player;
      return p.scenes.flatMap((s, i) =>
        s.asks
          .filter(q => q.kind !== 'rest')
          .map(q => ({
            t: q.t + p.starts[i],
            kind: q.kind,
            free: !!q.free,
            predict: !!q.predict,
            order: q.order,
            ok: q.options?.findIndex(o => o.ok),
            whys: q.options?.map(o => (o.why || '').replace(/[$*\\{}]/g, '').slice(0, 12)),
            answer: q.answer,
            slides: !!q.sliders,
          })),
      );
    }),
    dur = await probe.evaluate(() => lesson.player.dur),
    find = fn => asks.find(fn);
  await probe.context().close();
  const jobs = {
    async scrub() {
      const pg = await page(),
        b = await pg.locator('#scrub').boundingBox(),
        y = b.y + b.height / 2;
      let far = 0;
      await pg.mouse.move(b.x + 9, y);
      await pg.mouse.down();
      for (let i = 0; i <= 24; i++) {
        const x = b.x + 4 + ((b.width - 8) * i) / 24;
        await pg.mouse.move(x, y);
        far = Math.max(
          far,
          await pg.evaluate(x => {
            const r = document.querySelector('#track .now u').getBoundingClientRect();
            return Math.abs(r.right - x);
          }, x),
        );
      }
      await pg.mouse.up();
      check('the knob is under the finger', far <= 4);
      const q = asks[0],
        mark = await pg.locator('#track em').first();
      if (!q.free && (await mark.count())) {
        const m = await mark.boundingBox();
        await pg.mouse.move(m.x + 40, y);
        await pg.mouse.down();
        await pg.mouse.move(m.x + m.width / 2 + 3, y);
        await pg.mouse.up();
        check('letting go on a mark lands on its question', Math.abs((await T(pg)) - q.t) < 1e-6);
      }
      return pg;
    },
    async back() {
      const pg = await page(),
        from = await pg.evaluate(() => {
          const s = lesson.player.stops;
          let k = 1;
          for (let i = 1; i < s.length; i++) if (s[i] - s[i - 1] > s[k] - s[k - 1]) k = i;
          return s[k] - 0.4;
        });
      await seek(pg, from);
      await pg.keyboard.press('ArrowLeft');
      await pg.waitForTimeout(110);
      const mid = await T(pg);
      check('back rewinds, it doesn’t jump', mid < from);
      await pg.keyboard.press('k');
      check(
        'play takes over in the middle of a rewind',
        await soon(
          async () =>
            (await playing(pg)) ||
            (await pg.evaluate(
              () => !!lesson.player.pending(),
            )) /* on a slow machine the rewind is over by now, and waits at a question */,
        ),
      );
      const a = await T(pg);
      await pg.waitForTimeout(500);
      check('and nothing pulls it back', (await T(pg)) >= a);
      await seek(pg, from);
      await pg.keyboard.press('ArrowLeft');
      await pg.keyboard.press('ArrowLeft');
      const want = await pg.evaluate(from => lesson.player.stops.filter(x => x < from - 1e-6).at(-2) ?? 0, from);
      check('back twice goes two steps', await soon(async () => Math.abs((await T(pg)) - want) < 1e-6));
      return pg;
    },
    async memory() {
      const pg = await page(),
        q = find(q => q.predict) || find(q => q.free),
        t = q ? Math.max(1.2, q.t) : 1.2;
      await seek(pg, t);
      if (q?.predict) await pg.keyboard.press('1');
      // after a guess the lesson goes on by itself, 0.9 s later. Pause it once it has
      if (q?.predict) await soon(async () => (await state(pg)).playing);
      else await pg.waitForTimeout(400);
      await pg.evaluate(() => {
        lesson.player.pause();
      });
      const at = await T(pg);
      if (at > 1 && at < dur - 0.3) {
        await soon(() =>
          pg.evaluate(at => Object.values(localStorage).some(v => Math.abs(JSON.parse(v).t - at) < 1e-6), at),
        );
        await pg.reload();
        await pg.waitForFunction(() => window.lesson);
        const back = await soon(async () => Math.abs((await T(pg)) - at) < 0.1);
        check('a refresh comes back to the same place', back);
        if (!back)
          console.log(`  left at ${at}, came back at ${await T(pg)}`, await pg.evaluate(() => ({ ...localStorage })));
        if (q?.predict)
          check(
            'and to the same answers',
            await pg.evaluate(() => lesson.player.done.some(d => Object.keys(d).length)),
          );
        check('without starting by itself', !(await playing(pg)));
        await pg.locator('#seen .link').click();
        check('Start over does', await soon(async () => (await T(pg)) < 1));
      }
      await seek(pg, dur);
      await pg.locator('#play').click();
      await pg.waitForTimeout(60);
      check(
        'Start again forgets the answers',
        await pg.evaluate(() => lesson.player.done.every(d => !Object.keys(d).length)),
      );
      return pg;
    },
    async keys() {
      const pg = await page();
      await pg.keyboard.press('>');
      check('speed keys', (await pg.locator('#speed').textContent()) === '1.25×');
      await pg.keyboard.press('c');
      check('chapters open', await pg.locator('#menu').isVisible());
      await pg.keyboard.press('Escape');
      check('and close', !(await pg.locator('#menu').isVisible()));
      await pg.locator('#name').click();
      const n = await pg.locator('#menu nav button').count();
      await pg
        .locator('#menu nav button')
        .nth(n - 1)
        .click();
      await pg.waitForTimeout(80);
      check('a chapter opens at its start', (await T(pg)) > dur * 0.3);
      const free = asks.findLast(q => q.free && q.slides);
      if (free) {
        await seek(pg, free.t);
        await pg.locator('.slide input').first().focus();
        await pg.keyboard.press('Space');
        await pg.waitForTimeout(80);
        check('Space on a slider doesn’t restart the lesson', (await T(pg)) > free.t - 0.1);
      }
      for (let i = 0; i < 9; i++) {
        await pg.keyboard.press('Tab');
        const ring = await pg.evaluate(() => {
          const e = document.activeElement;
          if (e === document.body) return true;
          const s = getComputedStyle(e.closest('#scrub') || e);
          return s.outlineStyle !== 'none' || !!e.closest('.knob');
        });
        if (!ring) {
          check('focus can be seen', false);
          break;
        }
      }
      return pg;
    },
    async choose() {
      const pg = await page(),
        q = find(q => q.kind === 'pick' && !q.predict);
      if (!q) return pg;
      await seek(pg, q.t);
      const said = new Set();
      for (const [k, n] of q.order.entries())
        if (n !== q.ok) {
          await pg.keyboard.press(String(k + 1));
          const t = await note(pg);
          said.add(t);
          check('a wrong choice says why', t.length > 10 && t.startsWith(q.whys[n].slice(0, 6)));
          check('and lets you try again', !(await done(pg)));
        }
      check('a reason of its own for each', said.size === q.order.length - 1);
      await pg.keyboard.press(String(q.order.indexOf(q.ok) + 1));
      check(
        'the right one goes on',
        await soon(() => pg.evaluate(t => lesson.player.t > t + 0.01 || !!lesson.player.pending()?.done, q.t)),
      ); // a slow computer may already be at the next stop
      return pg;
    },
    async type() {
      const pg = await page(),
        q = find(q => q.kind === 'number');
      if (!q) return pg;
      await seek(pg, q.t);
      for (const raw of ['', 'ten', 'Infinity', String(q.answer + 99)]) {
        await pg.fill('.typed input', raw);
        await pg.keyboard.press('Enter');
        check(`typing "${raw}" gets an answer, and another try`, (await note(pg)).length > 5 && !(await done(pg)));
      }
      await pg.fill('.typed input', '');
      await pg.evaluate(() => document.activeElement.blur());
      await pg.keyboard.type(String(q.answer));
      check('typing works without a click first', (await pg.inputValue('.typed input')) === String(q.answer));
      await pg.fill('.typed input', `${q.answer * 2}/2`);
      await pg.keyboard.press('Enter');
      check('a fraction counts', (await done(pg)) || (await playing(pg)));
      await seek(pg, q.t);
      check(
        'a solved number can’t be changed',
        (await done(pg)) && (await pg.locator('.typed input').evaluate(e => e.readOnly)),
      );
      return pg;
    },
    async fill() {
      const pg = await page(),
        q = find(q => q.kind === 'fill');
      if (!q) return pg;
      await seek(pg, q.t);
      const n = await pg.locator('.fill select').count();
      await pg.locator('.fill select').first().selectOption('1');
      check('a wrong word says why', (await note(pg)).length > 10 && !(await done(pg)));
      for (let i = 0; i < n; i++) await pg.locator('.fill select').nth(i).selectOption('0');
      check('the sentence can be finished', await done(pg));
      check('a finished sentence can’t be changed', (await pg.locator('.fill select:enabled').count()) === 0);
      return pg;
    },
    async calm() {
      const pg = await page({ play: true, reducedMotion: 'reduce' });
      await pg.waitForTimeout(300);
      check('reduced motion: doesn’t start by itself', (await T(pg)) === 0);
      const s = await pg.evaluate(() => lesson.player.stops[1] ?? 0);
      await seek(pg, s);
      await pg.keyboard.press('ArrowLeft');
      check(
        'reduced motion: back is instant',
        await pg.evaluate(
          s => lesson.player.t < s && (lesson.player.t === 0 || lesson.player.stops.includes(lesson.player.t)),
          s,
        ),
      );
      return pg;
    },
    async resize() {
      const pg = await page();
      await pg.keyboard.press('k');
      await pg.waitForTimeout(150);
      const a = await T(pg);
      await pg.setViewportSize({ width: 390, height: 760 });
      await pg.waitForTimeout(200);
      check('resizing doesn’t stop it', await soon(async () => (await T(pg)) > a));
      await pg.evaluate(() => {
        lesson.player.pause();
      });
      const b = await pg.locator('#scrub').boundingBox();
      await pg.mouse.click(b.x + b.width * 0.5, b.y + b.height / 2);
      check(
        'and the bar still fits the finger',
        await pg.evaluate(
          x => Math.abs(document.querySelector('#track .now u').getBoundingClientRect().right - x) < 8,
          b.x + b.width * 0.5,
        ),
      );
      return pg;
    },
    async pinch() {
      const pg = await page({ ...touch, viewport: { width: 390, height: 844 } }),
        c = await pg.context().newCDPSession(pg),
        b = await pg.locator('#stage').boundingBox(),
        x = b.x + b.width / 2,
        y = b.y + b.height / 2,
        send = (type, d) =>
          c.send('Input.dispatchTouchEvent', {
            type,
            touchPoints: d
              ? [
                  { x: x - d, y, id: 1 },
                  { x: x + d, y, id: 2 },
                ]
              : [],
          }),
        was = await pg.locator('#desk .say').textContent(),
        t = await T(pg);
      await send('touchStart', 40);
      for (const d of [50, 65, 80, 100]) await send('touchMove', d);
      await send('touchEnd');
      await pg.waitForTimeout(80);
      check('pinch makes the picture bigger', (await pg.locator('#spin').textContent()) === 'Reset view');
      check(
        'and doesn’t press anything',
        (await T(pg)) === t && was === (await pg.locator('#desk .say').textContent()),
      );
      const d = find(q => q.kind === 'drag');
      if (d) {
        await seek(pg, d.t);
        const w = await pg.evaluate(() => document.querySelector('.knob .hit').getBoundingClientRect().width);
        check('a handle is big enough for a finger', w >= 44);
      }
      return pg;
    },
    ...Object.fromEntries(
      [
        [390, 844],
        [360, 640],
        [844, 390],
      ].map(([w, h]) => [
        `${w}x${h}`,
        async () => {
          const pg = await page({ ...touch, viewport: { width: w, height: h } }),
            bad = await pg.evaluate(() => {
              const L = lesson.player,
                out = [];
              for (const t of L.stops) {
                L.seek(t);
                lesson.render();
                const S = document.querySelector('#stage').getBoundingClientRect(),
                  D = document.querySelector('#desk').getBoundingClientRect(),
                  side = D.left >= S.right - 6;
                for (const e of document.querySelectorAll(
                  '#desk :is(.ask,.say,.card,.go,.note,.slide,.link,select,input), #bar button',
                )) {
                  const b = e.getBoundingClientRect();
                  if (
                    b.width &&
                    (b.right > innerWidth + 1 || b.left < -1 || (!side && !e.closest('#bar') && b.top < D.top - 2))
                  )
                    out.push(e.className || e.id);
                  if (b.width && e.matches('#bar button:not(#name), .card') && (b.width < 40 || b.height < 40))
                    out.push('small ' + (e.id || e.className));
                }
                const N = document.querySelector('#desk .note')?.getBoundingClientRect(),
                  Q = document.querySelector('#desk .body')?.getBoundingClientRect();
                if (N?.height && Q && N.top < Q.bottom - 2) out.push('the note covers the answers');
                const K = document.querySelector('#desk');
                const V = document.querySelector('#stage'),
                  H = document.querySelector('#spin').getBoundingClientRect();
                if (innerHeight === 844 || innerWidth === 844)
                  for (const e of V.querySelectorAll('text')) {
                    const m = e.getScreenCTM(),
                      z = parseFloat(getComputedStyle(e).fontSize) * Math.hypot(m.b, m.d);
                    if (e.textContent.trim() && z < 11) out.push(`${z.toFixed(1)} px words: ${e.textContent}`);
                  }
                if (H.width && innerWidth > innerHeight && H.top < S.bottom)
                  out.push('the turn hint covers the picture');
                if (K.scrollHeight > K.clientHeight + 2) out.push('has to scroll: ' + L.scenes[L.where()[0]].name);
              }
              return [...new Set(out)];
            });
          if (bad.length) console.log(`  ${B} ${w}x${h}: ${bad.join(', ')}`);
          check(`${w} x ${h}: everything is on the page`, !bad.length);
          return pg;
        },
      ]),
    ),
  };
  await Promise.all(
    Object.entries(jobs).map(async ([k, job]) => {
      try {
        await (await job()).context().close();
      } catch (e) {
        check(`${k}: ${e.message.split('\n')[0]}`, false);
      }
    }),
  );
  if (miss.length || errs.length) bad++;
  console.log(
    `${miss.length || errs.length ? 'FAIL' : 'ok'} ${B}: ${tried.length - miss.length} of ${tried.length} learner checks${miss.length ? '\n  ' + [...new Set(miss)].join('\n  ') : ''}${errs.length ? '\n  ERRORS ' + errs.slice(0, 3) : ''}`,
  );
}
try {
  const next = async () => {
    for (let f; (f = files.shift());) await Promise.all([hands(f), faults(f)]);
  };
  await Promise.all([next(), next()]); /* two lessons at a time: more starves the clock */
} finally {
  await br.close();
}
process.exit(bad ? 1 : 0);
