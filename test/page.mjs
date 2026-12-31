// The turning page in a real browser: parts have names, --set opens it there, a phone can read it, and words can't become code. Then who the watch server lets in.
// node test/page.mjs page.html ...   checks built pages: clicking each label must name its part.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import net from 'node:net';
import { spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { launch, newKit } from '../engine/draw.mjs';
import { turnPage } from '../engine/turn.mjs';
import { edit, names } from '../engine/edit.mjs';
const see = async (br, file, o = {}) => {
  const p = await br.newPage({ viewport: { width: 1100, height: 760 }, reducedMotion: 'reduce', ...o });
  p.bad = [];
  p.on('pageerror', e => p.bad.push(e.message));
  await p.goto(pathToFileURL(path.resolve(file)).href);
  await p.waitForSelector('html[data-ready]');
  return p;
};
/** Click every label that has a name. Returns what is wrong, or ''. */
export async function picks(br, file) {
  const p = await see(br, file);
  try {
    if (!(await p.evaluate(() => !!window.WHERE))) return 'it has no list of part names: build it again';
    const spots = await p.evaluate(() =>
      [...document.querySelectorAll('body > svg text')]
        .filter(t => WHERE.at[t.textContent])
        .map(t => {
          const b = t.getBoundingClientRect();
          return [t.textContent, b.x + b.width / 2, b.y + b.height / 2];
        }),
    );
    if (!spots.length)
      return Object.keys(await p.evaluate(() => WHERE.at)).length ? 'none of its names can be seen' : '';
    for (const [name, x, y] of spots) {
      await p.keyboard.press('Escape');
      await p.mouse.click(x, y);
      const got = await p.evaluate(() => {
        const b = document.querySelector('#pick');
        return b && !b.hidden && getComputedStyle(b).display !== 'none' ? b.innerText : '';
      });
      if (!/\S[\s\S]*:\d+/.test(got)) return `clicking "${name}" doesn't name it`;
    }
    return p.bad[0] || '';
  } finally {
    await p.close();
  }
}
const DRAWING = `export const vars = { travel: { min: 0, max: 50, value: 10 }, turn: { min: 0, max: 360, value: 45 } };
export default (d, v) => { const evil = '</title><script>window.HIT = 1</script><img src=x onerror="window.HIT = 2">'; d.setup({ message: evil }); d.title(evil);
  d.scene3({ fit: [40, 90, 1000, 440] }, s => { s.box(0, 0, 0, 60, 30, 20, { name: 'base' }); s.box(0, 0, 30 + v.travel, 60, 30, 20, { name: 'lid', fill: 'red' }); s.label('base', '1  Same words', { note: 'holds it' }); s.label('lid', 'Same words', { note: '<img src=x onerror="window.HIT = 3">' }); });
  d.notes([{ head: 'Why <b>', text: '</script><script>window.HIT = 4</script>', tex: 'F = ma' }]); };
`;
export default async function (ok, tmp, br) {
  const f = path.join(tmp, 'page.mjs');
  fs.writeFileSync(f, DRAWING);
  const page = await turnPage(f, tmp, '', { set: { travel: 40 } });
  {
    const p = await see(br, page);
    ok(
      '--set opens the turning page there too',
      (await p.evaluate(() => [...document.querySelectorAll('#play input')].map(i => i.value).join())) === '40,45',
    );
    ok(
      'markup in titles, labels and notes stays words',
      (await p.evaluate(
        () => !window.HIT && !document.querySelector('img, svg img') && document.title.startsWith('</title>'),
      )) && !p.bad.length,
    );
    await p.close();
  }
  ok('clicking a label names its part', (await picks(br, page)) === '');
  const stale = path.join(tmp, 'stale.html');
  fs.writeFileSync(stale, fs.readFileSync(page, 'utf8').replace(';window.WHERE=', ';window.GONE='));
  ok("a page that can't name its parts is caught", /build it again/.test(await picks(br, stale)));
  {
    const small = path.join(tmp, 'small.mjs');
    fs.writeFileSync(small, DRAWING.replace('fit: [40, 90, 1000, 440]', 'at: [400, 300]'));
    const p = await see(br, await turnPage(small, tmp));
    ok(
      'a small model with wide labels and no fit still turns',
      !p.bad.length && (await p.evaluate(() => document.querySelectorAll('body > svg path').length)) > 10,
    );
    await p.close();
  }
  {
    // a phone, upright and on its side
    for (const [width, height] of [
      [320, 568],
      [844, 390],
    ]) {
      const p = await see(br, page, { viewport: { width, height }, isMobile: true, hasTouch: true }),
        m = await p.evaluate(() => {
          const s = document.querySelector('body > svg'),
            k = s.getScreenCTM().a,
            px = e => parseFloat(getComputedStyle(e).fontSize);
          return {
            page: Math.min(...[...document.querySelectorAll('#words h1, #words h2, #words p, #words li')].map(px)),
            marks: Math.min(...[...s.querySelectorAll('text')].map(t => t.getAttribute('font-size') * k)),
            said: document.querySelector('#words').textContent,
            over: document.documentElement.scrollWidth > innerWidth,
            hit: window.HIT,
          };
        });
      ok(
        `words are at least 14 px on a ${width} by ${height} phone`,
        m.page >= 14 &&
          m.marks >= 13 &&
          !m.over &&
          !m.hit &&
          ['holds it', 'Why <b>', 'Same words'].every(w => m.said.includes(w)),
      );
      if (width === 320) {
        const at = await p.evaluate(() => {
          const b = [...document.querySelectorAll('body > svg text')]
            .find(t => t.textContent === 'A')
            .getBoundingClientRect();
          return [b.x + b.width / 2, b.y + b.height / 2];
        });
        await p.touchscreen.tap(...at);
        ok(
          'tapping a number names the part',
          (await p.evaluate(() => document.querySelector('#pick b').textContent)) === 'lid',
        );
        await p.setViewportSize({ width: 1100, height: 760 });
        await p.waitForFunction(() => !document.documentElement.classList.contains('phone'));
        ok(
          'a wider window gets the full page back',
          await p.evaluate(
            () =>
              !document.querySelector('#words').textContent &&
              [...document.querySelectorAll('body > svg text')].some(t => /holds it/.test(t.textContent)),
          ),
        );
      }
      await p.close();
    }
  }
  {
    // a chart beside a 3D picture goes under it on a phone, and everything still works there
    const g = path.join(tmp, 'pair.mjs');
    fs.writeFileSync(
      g,
      `export const vars = { lift: { min: 0, max: 40, value: 5 } };
export default (d, v) => { d.setup({ message: 'm' }); d.title('Two things'); d.scene3({ fit: [40, 90, 640, 400] }, s => { s.box(0, 0, v.lift, 60, 30, 20, { name: 'base' }); s.label('base', 'Block'); });
  d.box('chart', 760, 200, 260, 120, 'A chart', { size: 18 }); d.text(760, 340, 'small print', { size: 16 }); };`,
    );
    const pair = await turnPage(g, tmp),
      box = p =>
        p.evaluate(() => {
          const T = [...document.querySelectorAll('body > svg text')],
            q = t => {
              const e = T.find(x => x.textContent === t),
                b = e.getBoundingClientRect();
              return {
                x: b.x + b.width / 2,
                y: b.y + b.height / 2,
                px: e.getAttribute('font-size') * e.getScreenCTM().a,
              };
            };
          return {
            a: q('A'),
            chart: q('A chart'),
            small: q('small print'),
            over: document.documentElement.scrollWidth > innerWidth,
          };
        }),
      p = await see(br, pair, { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true }),
      m = await box(p);
    ok(
      'on a phone a chart goes under the 3D picture and its small print is readable',
      m.chart.y > m.a.y + 60 && m.small.y > m.chart.y && m.small.px >= 10 && !m.over,
    );
    await p.touchscreen.tap(m.chart.x + 60, m.chart.y);
    ok(
      'a part that was moved can still be tapped',
      (await p.evaluate(() => document.querySelector('#pick b').textContent)) === 'chart',
    );
    await p.evaluate(() => window.view.set(120, 20, { lift: 40 }));
    const t = await box(p);
    ok(
      'turning and sliding leave the chart where it is',
      Math.abs(t.chart.x - m.chart.x) + Math.abs(t.chart.y - m.chart.y) < 1,
    );
    const cdp = await p.context().newCDPSession(p);
    await cdp.send('Input.synthesizePinchGesture', {
      x: Math.round(m.chart.x),
      y: Math.round(m.chart.y),
      scaleFactor: 2.5,
      gestureSourceType: 'touch',
    });
    // The test browser only really zooms on a Mac. Elsewhere, check that the page lets two fingers through.
    const zoomed = await (process.platform === 'darwin'
      ? p.waitForFunction(() => visualViewport.scale > 1.5, null, { timeout: 5000 }).catch(() => 0)
      : p.evaluate(() => /pinch-zoom|auto/.test(document.querySelector('body > svg').style.touchAction)));
    ok('two fingers zoom the page', zoomed && !p.bad.length);
    await p.close();
    const wide = await see(br, pair),
      w = await box(wide).catch(() => null),
      side = await wide.evaluate(() => {
        const y = t =>
          [...document.querySelectorAll('body > svg text')].find(x => x.textContent === t).getBoundingClientRect();
        return [y('Block'), y('A chart')].map(b => [b.x, b.y]);
      });
    ok(
      'on a wide page they stay side by side',
      !w && Math.abs(side[0][1] - side[1][1]) < 200 && side[1][0] > side[0][0],
    );
    await wide.close();
  }
  {
    // the first sway of a dense model on a phone: every blade keeps its outline, and then it rests
    const jet = await turnPage(path.join(import.meta.dirname, '../examples/jet-engine.mjs'), tmp),
      at = { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true },
      still = await see(br, jet, at),
      lines = p => p.evaluate(() => document.querySelectorAll('body > svg path').length),
      want = await lines(still);
    await still.close();
    const p = await br.newPage(at);
    await p.goto(pathToFileURL(jet).href);
    await p.waitForSelector('html[data-ready]');
    let least = want;
    for (let i = 0; i < 12; i++) {
      await p.waitForTimeout(150);
      least = Math.min(least, await lines(p));
    }
    ok('a dense model keeps its lines while it sways', least > want * 0.8);
    await p.waitForTimeout(3500);
    const pic = () => p.evaluate(() => document.querySelector('body > svg').innerHTML),
      one = await pic();
    await p.waitForTimeout(500);
    ok('it sways once and then rests, as it was drawn', one === (await pic()) && (await lines(p)) === want);
    await p.close();
  }
  {
    // the drawing's own names come first
    const E = async (...w) => {
      await edit(f, w);
      return (await names(f)).mod.edits || {};
    };
    let e = await E('turn=90');
    ok('a slider called turn is not the view', e.sliders?.turn === 90 && !e.view);
    e = await E('travel', 'reset', 'turn', 'reset');
    ok('reset takes a slider back', !e.sliders);
  }
  {
    // gears inside a ring: the small one fits in the hole, touching on the side asked for
    const inside = ([x, y], P) => {
        let c = false;
        for (let i = 0, j = P.length - 1; i < P.length; j = i++)
          if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
            c = !c;
        return c;
      },
      flat = (s, n, hole) =>
        s.faces.filter(q => q.part.name === n && q.loops.length > 1).map(q => q.loops[hole ? 1 : 0])[0];
    for (const [deg, turn, first] of [
      [0, 0, 'ring'],
      [37, 3, 'ring'],
      [200, 5, 'small'],
    ]) {
      const d = newKit();
      let at, s;
      d.scene3({}, q => {
        s = q;
        const o = { ring: true, name: 'ring' },
          p = { bore: 3, name: 'small' };
        if (first === 'ring') {
          q.gear('z', [0, 0], 54, 2.5, 0, 5, { ...o, turn });
          at = q.mesh('ring', deg, 18, 0, 5, p);
        } else {
          q.gear('z', [0, 0], 18, 2.5, 0, 5, { ...p, turn });
          at = q.mesh('small', deg, 54, 0, 5, o);
        }
      });
      const hole = flat(s, 'ring', true),
        tooth = flat(s, 'small');
      ok(
        `an 18-tooth gear sits inside a 54-tooth ring at ${deg} degrees`,
        Math.abs(Math.hypot(...at) - 45) < 1e-9 && tooth.every(q => inside(q, hole)),
      );
    }
  }
  {
    // watch: this computer only, this page only
    const w = path.join(tmp, 'w.mjs');
    fs.writeFileSync(w, DRAWING);
    const go = (...a) =>
        spawnSync(process.execPath, [path.join(import.meta.dirname, '../engine/watch.mjs'), ...a], { encoding: 'utf8' })
          .stdout,
      u = new URL(go(w, '--no-open').match(/http\S+/)[0]),
      ask = (p, headers = {}, method = 'GET') =>
        new Promise((yes, no) => {
          const r = http.request({ host: '127.0.0.1', port: u.port, path: p, headers, method }, q => {
            let b = '';
            q.on('data', x => (b += x));
            q.on('end', () => yes([q.statusCode, b]));
          });
          r.on('error', no);
          r.end();
        });
    try {
      ok(
        'watch refuses another host name, another site and a missing key',
        (await ask(`/${u.search}`, { host: `evil.example:${u.port}` }))[0] === 403 &&
          (await ask(`/ping${u.search}`, { origin: 'https://evil.example' }))[0] === 403 &&
          (await ask('/'))[0] === 403 &&
          (await ask(`/ping${u.search}`))[0] === 200,
      );
      const got = await Promise.all(
        ['/../../../../etc/hosts', '/%2e%2e/%2e%2e/etc/hosts', '/w.mjs', '//etc/hosts', '/..%2f..%2fpackage.json'].map(
          p => ask(p + u.search),
        ),
      );
      ok(
        'watch gives out no files',
        got.every(([c, b]) => c === 404 && !b),
      );
      ok(
        "a link can't stop it",
        (await ask(`/stop${u.search}`))[0] === 404 && (await ask(`/ping${u.search}`))[0] === 200,
      );
      const out = Object.values(os.networkInterfaces())
        .flat()
        .find(i => i.family === 'IPv4' && !i.internal);
      if (out)
        ok(
          "watch can't be reached from the network",
          await new Promise(yes => {
            const c = net.connect({ host: out.address, port: +u.port, timeout: 1500 });
            c.on('connect', () => {
              c.destroy();
              yes(false);
            });
            c.on('error', () => yes(true));
            c.on('timeout', () => {
              c.destroy();
              yes(true);
            });
          }),
        );
    } finally {
      go(w, '--stop');
    }
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const br = await launch();
  let bad = 0;
  try {
    for (const f of process.argv.slice(2)) {
      const why = await picks(br, f);
      if (why) bad++;
      console.log(why ? `FAIL ${f}: ${why}` : `ok   ${f}`);
    }
  } finally {
    await br.close();
  }
  process.exit(bad ? 1 : 0);
}
