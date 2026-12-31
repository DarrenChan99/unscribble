#!/usr/bin/env node
// Checks the built site in a real browser: node docs/src/check.mjs   Name parts to run only those: story first question sizes plain weak links center heart. Exit 1 if something is wrong.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch } from '../../engine/draw.mjs';
const pick = process.argv.slice(2),
  docs = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  bad = [],
  ok = (yes, what) => {
    if (!yes) bad.push(what);
  },
  TYPE = {
    html: 'text/html',
    js: 'text/javascript',
    woff2: 'font/woff2',
    webp: 'image/webp',
    png: 'image/png',
    svg: 'image/svg+xml',
  };
const web = http.createServer((q, r) => {
  const f = path.join(
    docs,
    decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/^\/some\/path\//, '') || 'index.html',
  );
  if (!q.url.startsWith('/some/path/') || !f.startsWith(docs) || !fs.existsSync(f)) {
    r.writeHead(404).end();
    return;
  }
  r.writeHead(200, { 'content-type': TYPE[f.split('.').pop()] || 'application/octet-stream' }).end(fs.readFileSync(f));
});
await new Promise(go => web.listen(0, '127.0.0.1', go));
const URLS = {
    web: `http://127.0.0.1:${web.address().port}/some/path/`,
    file: 'file://' + path.join(docs, 'index.html'),
  },
  b = await launch();
/** Runs in the page. Says what isn't centered, and by how much. */
const measure = async () => {
  await document.fonts.ready;
  const out = [],
    pen = document.createElement('canvas').getContext('2d'),
    /** the ink of the capitals: the first line of words in e */
    caps = e => {
      const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
      let t;
      while ((t = walk.nextNode()) && !t.data.trim());
      if (!t) return;
      const probe = document.createElement('i'),
        r = document.createRange();
      probe.style.cssText = 'display:inline-block;width:0;height:0';
      const line = document.createElement('span'); // so that the probe and the words share a line, in a flex row too
      t.replaceWith(line);
      line.append(probe, t);
      const base = probe.getBoundingClientRect().bottom;
      r.selectNodeContents(t);
      const box = r.getClientRects()[0];
      line.replaceWith(t);
      if (!box) return;
      const { left, right } = box,
        c = getComputedStyle(t.parentElement);
      pen.font = `${c.fontWeight} ${c.fontSize} ${c.fontFamily}`;
      const high = pen.measureText('H').actualBoundingBoxAscent;
      return { left, right, mid: base - high / 2, high };
    },
    ink = svg => {
      const m = svg.getScreenCTM(),
        B = [...svg.children].map(e => e.getBBox()),
        lo = Math.min(...B.map(b => b.y)),
        hi = Math.max(...B.map(b => b.y + b.height)),
        left = Math.min(...B.map(b => b.x)),
        w = (parseFloat(getComputedStyle(svg).strokeWidth) || 0) / 2;
      return { mid: m.d * ((lo + hi) / 2) + m.f, left: m.a * (left - w) + m.e };
    },
    name = e => e.innerText.trim().slice(0, 30) || e.className;
  for (const e of document.querySelectorAll('.star, .cmd button, .send')) {
    const b = e.getBoundingClientRect(),
      t = b.width && caps(e);
    if (!t) continue;
    const up = t.mid - (b.top + b.bottom) / 2,
      svg = e.querySelector('svg'),
      side = (svg ? ink(svg).left : t.left) - b.left - (b.right - t.right);
    if (Math.abs(up) > 1) out.push(`"${name(e)}" is ${up.toFixed(1)}px off the middle of its button`);
    if (Math.abs(side) > 2) out.push(`"${name(e)}" has ${side.toFixed(1)}px more room on one side`);
  }
  for (const svg of document.querySelectorAll('h2 > .icon, nav .icon, .star .icon')) {
    const t = svg.getBoundingClientRect().width && caps(svg.parentElement);
    if (!t || (svg.nextElementSibling && !svg.nextElementSibling.offsetWidth)) continue;
    const off = ink(svg).mid - t.mid;
    // and nothing of the icon is cut off at its edge
    const V = svg.viewBox.baseVal,
      look = getComputedStyle(svg),
      half = look.stroke === 'none' ? 0 : parseFloat(look.strokeWidth) / 2;
    for (const e of svg.children) {
      const b = e.getBBox(),
        over = Math.max(V.x - b.x, b.x + b.width - V.x - V.width, V.y - b.y, b.y + b.height - V.y - V.height) + half;
      if (over > 0.7)
        out.push(`the icon of "${name(svg.parentElement)}" sticks out of its frame by ${over.toFixed(1)}`);
    }
    if (Math.abs(off) > Math.max(1, t.high * 0.07))
      out.push(`the icon of "${name(svg.parentElement)}" is ${off.toFixed(1)}px off its words`);
  }
  return out;
};
const open = async (name, o = {}, from = 'web') => {
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, ...o }),
    p = await c.newPage();
  p.on(
    'console',
    m => /error|warning/.test(m.type()) && !/willReadFrequently/.test(m.text()) && bad.push(`${name}: ${m.text()}`),
  );
  p.on('pageerror', e => bad.push(`${name}: ${e.message}`));
  p.on(
    'requestfailed',
    r =>
      /ERR_ABORTED/.test(r.failure()?.errorText) || bad.push(`${name}: ${r.url()} failed (${r.failure()?.errorText})`),
  );
  p.on('response', r => r.status() >= 400 && !/favicon/.test(r.url()) && bad.push(`${name}: ${r.status()} ${r.url()}`));
  await p.goto(URLS[from]);
  return p;
};
const go = async (p, id, u) => {
  await p.evaluate(
    ([id, u]) => {
      const [t, h] = site.at(id);
      scrollTo(0, t - 0.45 * innerHeight + u * h);
    },
    [id, u],
  );
  await p.waitForTimeout(600);
  await p.waitForFunction(() => site.ready(), null, { timeout: 60000 });
  await p.waitForTimeout(120);
};
const picture = p =>
  p.evaluate(() => {
    const c = document.querySelector('canvas'),
      d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
    let h = 0;
    for (let i = 0; i < d.length; i += 4) h = (Math.imul(h, 31) + d[i] + d[i + 1] * 7 + d[i + 2] * 13) | 0;
    return h;
  });
try {
  for (const [name, job] of [
    // one at a time, to be kind to the computer
    [
      'story',
      async () => {
        // the story runs backwards exactly, and a grabbed drawing goes back to it
        const p = await open('story');
        await p.waitForTimeout(3300);
        const seen = [];
        for (const q of [
          ['sketch', 0.5],
          ['turn', 0.4],
          ['cut', 0.6],
          ['names', 0.5],
          ['color', 0.7],
        ]) {
          await go(p, ...q);
          seen.push([q, await picture(p)]);
        }
        for (const [q, h] of seen.reverse()) {
          await go(p, ...q);
          ok((await picture(p)) === h, `${q.join(' ')} looks different after scrolling back`);
        }
        await go(p, 'you', 0.4);
        const still = await picture(p);
        let was, thrown, after;
        for (let go = 0; go < 3 && !(after > thrown + 5); go++) {
          /* a busy computer lets go late, and a pause before letting go is not a throw */ was = await p.evaluate(
            () => site.hand()[0],
          );
          await p.mouse.move(900, 400);
          await p.mouse.down();
          for (let i = 1; i < 8; i++) await p.mouse.move(900 + i * 22, 400 + i * 3);
          await Promise.all([p.mouse.move(1076, 424), p.mouse.up()]);
          thrown = await p.evaluate(() => site.hand()[0]);
          await p.waitForTimeout(700);
          after = await p.evaluate(() => site.hand()[0]);
        }
        ok(thrown - was > 20, 'dragging does not turn the engine');
        ok(after > thrown + 5, 'a throw has no momentum');
        // while the hand moves, the picture has to follow. It once waited until the hand stopped
        await p.mouse.move(700, 420);
        await p.mouse.down();
        const before = await p.evaluate(() => site.stats().shows);
        for (let i = 0; i < 60; i++) {
          await p.mouse.move(700 + 200 * Math.sin(i / 12), 420);
          await p.waitForTimeout(16);
        }
        const drew = (await p.evaluate(() => site.stats().shows)) - before;
        await p.mouse.up();
        ok(drew >= 6, `the engine lags behind the hand: ${drew} new pictures in a second of dragging`);
        await p.waitForTimeout(1600);
        ok((await picture(p)) !== still, 'the turned engine was not redrawn');
        const y = await p.evaluate(() => scrollY);
        await p.mouse.wheel(0, 40);
        await p.waitForTimeout(500);
        const left = await p.evaluate(() => site.hand()[0]);
        ok(left !== 0, 'one small scroll snaps the engine back');
        for (let i = 0; i < 12; i++) await p.mouse.wheel(0, 150);
        for (let i = 0; i < 12; i++) await p.mouse.wheel(0, -153.4);
        await p.evaluate(y => scrollTo(0, y), y);
        await p.waitForTimeout(800);
        await p.waitForFunction(() => site.ready());
        await p.waitForTimeout(150);
        ok((await picture(p)) === still, 'scrolling on does not take the engine back to the story');
        await p.focus('canvas');
        await p.keyboard.press('ArrowLeft');
        await p.waitForTimeout(300);
        ok((await p.evaluate(() => site.hand()[0])) !== 0, 'arrow keys do not turn it');
      },
    ],
    [
      'first',
      async () => {
        // the first screen says what this is and how to get it, without scrolling
        for (const [width, height] of [
          [390, 844],
          [1440, 900],
          [1280, 650],
        ]) {
          const name = `first screen ${width}`,
            p = await open(name, { viewport: { width, height } });
          await p.waitForTimeout(5600);
          await p.waitForFunction(() => site.ready(), null, { timeout: 40000 }).catch(() => {});
          const s = await p.evaluate(() => {
            const r = q => document.querySelector(q).getBoundingClientRect();
            return { cmd: r('#hero .cmd').bottom, line: document.querySelector('h1').innerText, ink: site.ready() };
          });
          ok(s.cmd < height, `${name}: the install command is below the fold`);
          ok(/AI responses[^]*draw/.test(s.line), `${name}: the pitch is missing`);
          ok(s.ink, `${name}: no drawing`);
          await p.context().close();
        }
      },
    ],
    [
      'question',
      async () => {
        // the question, by button and by touching the drawing
        const p = await open('question', {}, 'file');
        await go(p, 'learn', 0.5);
        await p.click('.picks button:text("Compressor")');
        ok(/squeezes/.test(await p.textContent('.answer')), 'no answer for a wrong pick');
        await p.click('.picks button:text("Last turbines")');
        ok(/^Yes/.test(await p.textContent('.answer')), 'the right pick is not accepted');
        await p.waitForTimeout(900);
        const spot = await p.evaluate(() => {
          for (let y = 100; y < 800; y += 12)
            for (let x = 500; x < 1400; x += 12) if (site.part(x, y) === 'combustor') return [x, y];
        });
        ok(spot, 'the combustor cannot be found in the drawing');
        if (spot) {
          await p.mouse.click(...spot);
          ok(/nothing in there turns/.test(await p.textContent('.answer')), 'touching a part does not answer');
        }
        await go(p, 'sheet', 0.7);
        const pins = await p.$$eval('.pins a', A => A.map(a => a.getBoundingClientRect().toJSON()));
        ok(
          pins.every(r => r.left >= 0 && r.right <= 1440 && r.top > 60 && r.bottom <= 900),
          'a name on the sheet is off the screen',
        );
        ok(
          !pins.some((r, i) =>
            pins.some((q, j) => j > i && r.left < q.right && q.left < r.right && r.top < q.bottom && q.top < r.bottom),
          ),
          'two names on the sheet overlap',
        );
      },
    ],
    [
      'sizes',
      async () => {
        for (const [w, h] of [
          [390, 844],
          [768, 1024],
          [1440, 900],
          [1920, 1080],
        ])
          for (const colorScheme of ['light', 'dark']) {
            const name = `${w} ${colorScheme}`,
              p = await open(name, { viewport: { width: w, height: h }, colorScheme }, w === 768 ? 'file' : 'web');
            await p.waitForTimeout(300);
            for (const [id, u] of [
              ['learn', 0.5],
              ['sheet', 0.8],
            ])
              await go(p, id, u);
            await p.evaluate(() => scrollTo(0, 1e6));
            await p.waitForTimeout(100);
            const s = await p.evaluate(() => {
              scrollTo(500, scrollY);
              return scrollX;
            });
            ok(!s, `${name}: scrolls sideways`);
            await p.context().close();
          }
      },
    ],
    [
      'plain',
      async () => {
        for (const [name, o] of [
          ['no scripts', { javaScriptEnabled: false }],
          ['reduced motion', { reducedMotion: 'reduce' }],
        ])
          for (const width of [390, 1440]) {
            const p = await open(name, { ...o, viewport: { width, height: 900 } });
            await p.waitForTimeout(400);
            const blank = await p
              .locator('h1, h2, .say p:not(.on), .pins a')
              .evaluateAll(E =>
                E.filter(
                  e => !e.classList.contains('answer') && (!e.offsetHeight || getComputedStyle(e).opacity < 1),
                ).map(e => e.textContent),
              )
              .catch(() => []);
            ok(!blank.length, `${name}: hidden words: ${blank}`);
            const imgs = await p.locator('.world img').count();
            ok(imgs > 10, `${name}: drawings missing`);
            for (let i = 0; i < imgs; i++) await p.locator('.world img').nth(i).scrollIntoViewIfNeeded();
          }
      },
    ],
    [
      'weak',
      async () => {
        // something is missing or breaks: the words and the finished pictures have to be there
        const worker = code => `{ const B = Blob; window.Blob = function (a, o) { return new B([${code}], o); }; }`;
        for (const [name, code, stop] of [
          ['site.js is blocked', '', '**/site.js'],
          ['engine.js is blocked', '', '**/engine.js'],
          ['no WebAssembly', 'delete window.WebAssembly'],
          ['the workers crash', worker(`'throw Error()'`)],
          ['the workers cannot draw', worker(`'delete self.WebAssembly;', ...a`)],
        ]) {
          const c = await b.newContext({ viewport: { width: 1440, height: 900 } }),
            p = await c.newPage();
          if (stop) await p.route(stop, r => r.abort());
          await p.addInitScript(code);
          await p.goto(URLS.web);
          await p.waitForFunction(() => !document.documentElement.className, null, { timeout: 15000 }).catch(() => {});
          const s = await p.evaluate(() => ({
            hidden: [...document.querySelectorAll('.world h2, .world .say p:not(.on, .answer)')].filter(
              e => !e.offsetHeight || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true }),
            ).length,
            pictures: [...document.querySelectorAll('.world picture img')].filter(e => e.offsetHeight).length,
          }));
          ok(!s.hidden && s.pictures > 10, `${name}: ${s.hidden} hidden texts, ${s.pictures} pictures`);
          await c.close();
        }
        // one slow worker: after a turn, the exact picture still follows
        const c = await b.newContext({ viewport: { width: 1440, height: 900 } }),
          p = await c.newPage();
        await p.addInitScript(
          `Object.defineProperty(navigator, 'hardwareConcurrency', { get: () => 2 });` +
            worker(
              `...a, ';const go = self.onmessage; self.onmessage = e => { const t = performance.now() + 120; while (performance.now() < t); go(e); }'`,
            ),
        );
        await p.goto(URLS.web);
        await p.waitForFunction(() => window.site?.stats().shows);
        await go(p, 'you', 0.4);
        for (let i = 0; i < 6; i++) {
          await p.mouse.move(800, 400);
          await p.mouse.down();
          for (let k = 1; k < 12; k++) await p.mouse.move(800 + k * (9 + i), 400 + k);
          await p.mouse.up();
          await p
            .waitForFunction(() => site.ready(), null, { timeout: 6000 })
            .catch(() => bad.push('a slow computer never gets the exact picture after a turn'));
        }
        await c.close();
      },
    ],
    [
      'links',
      async () => {
        const p = await open('links'),
          dead = (await p.$$eval('a[href]', A => A.map(a => a.getAttribute('href')))).filter(
            h => !/^(https?:|#|data:|mailto:)/.test(h) && !fs.existsSync(path.join(docs, h)),
          );
        ok(!dead.length, `links to nothing: ${[...new Set(dead)].join(', ')}`);
        // a drawing, a lesson and the last list: the logo there brings you back to the same spot
        for (const s of ['.pins a', '#lessons a', '#more a']) {
          await p.goto(URLS.web);
          await p.waitForFunction(() => window.site?.stats().workers);
          const at = await p.evaluate(s => {
            const a = document.querySelector(s);
            scrollTo(0, a.getBoundingClientRect().top + scrollY - 300);
            return new Promise(go => setTimeout(() => go(scrollY), 300));
          }, s);
          await Promise.all([p.waitForURL(/demos/), p.evaluate(s => document.querySelector(s).click(), s)]);
          await Promise.all([p.waitForURL(/path\/(index\.html)?$/), p.click('#home')]);
          await p.waitForTimeout(700);
          const now = await p.evaluate(() => scrollY);
          ok(Math.abs(now - at) < 5, `${s}: the way back lands ${Math.round(now - at)}px off`);
        }
        // a click on a drawing opens it, not only a click on its name
        for (const u of [0.6, 0.95]) {
          // the second is at the end, where the sheet slides away with the page
          await p.goto(URLS.web);
          await p.waitForFunction(() => window.site?.stats().workers);
          await p.evaluate(u => {
            const [t, h] = site.at('sheet');
            scrollTo(0, t - 0.45 * innerHeight + u * h);
          }, u);
          await p.waitForTimeout(1500);
          const wrong = await p.evaluate(() =>
            [...document.querySelectorAll('.pins a')].flatMap(a => {
              const r = a.getBoundingClientRect(),
                [x, y] = [r.x + r.width / 2, r.y - 70],
                got = y > 70 && y < innerHeight && x > 0 && x < innerWidth ? site.opens(x, y) : a.dataset.name;
              return got === a.dataset.name ? [] : `${a.dataset.name} opens ${got}`;
            }),
          );
          ok(!wrong.length, `clicking a drawing at ${u}: ${wrong.join(', ')}`);
        }
        {
          const r = await p.locator('.pins a[data-name="tesseract"]').boundingBox();
          await p.mouse.click(r.x + r.width / 2, r.y - 70);
          await p.waitForTimeout(500);
          ok(p.url().endsWith('demos/tesseract.html'), 'a click on the 4D cube does not open it');
        }
        for (const f of fs.readdirSync(path.join(docs, 'demos'))) {
          await p.goto(URLS.web + 'demos/' + f);
          await p.waitForTimeout(150);
          ok(await p.evaluate(() => document.querySelector('svg')?.childElementCount > 0), `demos/${f} is blank`);
          ok(
            await p.evaluate(() => {
              const a = document.querySelector('#home'),
                r = a?.getBoundingClientRect();
              return r && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('#home') === a;
            }),
            `demos/${f} has no way back to the main page`,
          );
        }
      },
    ],
    [
      'center',
      async () => {
        // words sit in the middle of their button, and an icon sits level with the words beside it. By the ink, not by the boxes
        for (const width of [1440, 390]) {
          const p = await open(`center ${width}`, { viewport: { width, height: 900 } });
          for (const what of await p.evaluate(measure)) bad.push(`${width}: ${what}`);
        }
      },
    ],
    [
      'heart',
      async () => {
        // the heart: it comes alive when it is near, then turns by mouse, by key and by finger
        for (const [name, o] of [
          ['heart', {}],
          ['heart by touch', { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }],
        ]) {
          const p = await open(name, o);
          await p.locator('#heart').scrollIntoViewIfNeeded();
          const f = await (await p.waitForSelector('.turner iframe', { timeout: 60000 })).contentFrame();
          await f.waitForSelector('html[data-ready]', { timeout: 60000 });
          await p.locator('.turner').scrollIntoViewIfNeeded();
          await p.waitForTimeout(4500);
          const look = () => f.evaluate(() => document.querySelector('svg').innerHTML),
            cue = () => f.evaluate(() => document.querySelector('#cue').className),
            box = await p.locator('.turner').boundingBox(),
            x = box.x + box.width / 2,
            y = Math.min(box.y + box.height / 2, 700);
          let was = await look();
          ok((await cue()) === '', `${name}: no cue`);
          if (o.hasTouch) {
            const c = await p.context().newCDPSession(p),
              at = (type, d) =>
                c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + d, y }] });
            await at('touchStart', 0);
            for (let i = 1; i < 8; i++) await at('touchMove', i * 12);
            await at('touchEnd');
          } else {
            await p.mouse.move(x, y);
            await p.mouse.down();
            for (let i = 1; i < 8; i++) await p.mouse.move(x + i * 20, y);
            await p.mouse.up();
          }
          await p.waitForTimeout(900);
          ok((await look()) !== was, `${name}: dragging does not turn it`);
          ok((await cue()) === 'gone', `${name}: the cue stays`);
          if (!o.hasTouch) {
            was = await look();
            await p.keyboard.press('ArrowRight');
            await p.waitForTimeout(900);
            ok((await look()) !== was, `${name}: arrow keys do not turn it`);
          }
          await p.context().close();
        }
      },
    ],
  ])
    if (!pick.length || pick.includes(name))
      try {
        await job();
      } catch (e) {
        bad.push(`${name}: ${e.stack}`);
      }
} catch (e) {
  bad.push(e.stack);
} finally {
  await b.close();
  web.close();
}
for (const s of new Set(bad)) console.log('FAIL ' + s);
console.log(bad.length ? `${bad.length} problems` : 'PASS site');
process.exit(bad.length ? 1 : 0);
