// From the repo root: node assets/src/gallery.mjs [example ...]. Needs img2webp.
import fs from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch } from '../../engine/draw.mjs';
import { facts, bundle, shell, data } from '../../engine/turn.mjs';

// Keep the native drawing and live controls, without title, notes and leader lines. What is drawn flat beside
// the scene goes too, unless it is part of the picture: the network's thin lines, the chain rule's sum.
function panel(draw, flat) {
  return (d, v) => {
    const scene = d.scene3.bind(d);
    let art;
    d.title = d.notes = () => {};
    d.scene3 = (o, fn) => {
      const start = d.els.length,
        s = scene(o, space => {
          fn(space);
          space.labels.length = 0;
        });
      art = d.els.slice(start);
      return s;
    };
    draw(d, v);
    if (!flat) d.els = art;
  };
}
export async function picture(file) {
  const f = await facts(file, null, true);
  const js = await bundle(`import * as M from ${JSON.stringify(path.resolve(file))};
    import { start } from './view.mjs';
    start({...M, default:(${panel})(M.default, ${/neural-network|chain-rule/.test(file)})});`);
  return shell(f.title, [data(f), js.replace(/<(\/script|!--)/gi, '\\x3C$1')]);
}
// Use the player’s painter for the interactive lock.
export async function lesson(name) {
  const js = await bundle(`import lesson from '../examples/explain/${name}.mjs';
    import { scenesOf, expand } from './lesson.mjs';
    import { paint } from './paint.mjs';
    import { THEMES } from './kit.mjs';
    const scene = scenesOf(expand(lesson))[0], theme = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.body.style.background = THEMES[theme].bg;
    document.documentElement.dataset.theme = theme;
    window.view = { set(a, b, q) {
      const f = scene.frame(scene.stops.at(-1), {}, theme, q);
      document.querySelector('svg').innerHTML = f.parts.map(p => paint(p, theme)).join('');
    }};
    document.documentElement.dataset.ready = 1;`);
  return shell(name, [js.replace(/<(\/script|!--)/gi, '\\x3C$1')]);
}
export async function open(br, html, theme, width, height, title) {
  const pg = await br.newPage({ viewport: { width, height }, reducedMotion: 'reduce', colorScheme: theme });
  pg.on('pageerror', e => console.error(e.message));
  await pg.setContent(html);
  await pg.waitForSelector('html[data-ready]', { timeout: 60000 });
  await pg.addStyleTag({
    content: `body{transition:none;padding:16px 20px}body>:not(svg){display:none!important}
    body>svg{height:380px!important;width:600px!important;flex:none}
    body:after{content:${JSON.stringify(title)};font:38px/1.3 Excalifont;text-align:center;margin-top:10px}`,
  });
  await pg.evaluate(() => document.fonts.ready);
  return pg;
}
// One fixed crop around the union of the poses. Never refit a moving part.
export async function frame(pg, poses) {
  await pg.evaluate(list => {
    const svg = document.querySelector('body>svg');
    let l = Infinity,
      t = Infinity,
      r = -Infinity,
      b = -Infinity;
    for (const pose of list) {
      window.view.set(...pose);
      const { x, y, width, height } = svg.getBBox();
      l = Math.min(l, x);
      r = Math.max(r, x + width);
      t = Math.min(t, y);
      b = Math.max(b, y + height);
    }
    if (!(r > l && b > t)) throw Error('Empty scene');
    svg.setAttribute('viewBox', [l - 6, t - 6, r - l + 12, b - t + 12].join(' '));
  }, poses);
}
const n = Math.round;
const shots = {
  'cycloidal-drive': [28, e => [0, 0, { open: n(96 - 88 * e) }]],
  'planetary-gearbox': [44, e => [0, 1, { input: n(144 * e), lift: 80 }]],
  'harmonic-drive': [28, e => [0, 0, { open: n(95 - 92 * e) }]],
  turbocharger: [32, e => [0, 0, { open: n(95 - 95 * e) }]],
  'stirling-engine': [36, u => [0, 0, { crank: n(360 * u) }], true],
  tesseract: [56, e => [0, 0, { turn: n(180 * e) }]],
  'gradient-descent': [44, e => [-10 + 24 * e, 0, { steps: n(24 * e) }]],
  'neural-network': [44, e => [0, 0, { signal: n(60 * e) / 20 }]],
  'chain-rule': [40, e => [0, 0, { x: n(50 + 100 * e) / 100 }]],
  'robot-dog': [32, e => [-14 + 63 * e, 4 * e]],
  heart: [72, u => [360 * u, -4], true, { ms: 5400, max: 1600000, title: '' }], // all the way round, back and all
  watch: [32, e => [-10 + 30 * e, 0, { open: n(100 * e), time: n(60 * e) }]],
  'vector-space': [44, e => [0, 0, { shift: n(40 - 30 * e) / 10 }]],
};
async function record(br, dir, name) {
  const [
      count,
      pose,
      cyclic,
      { ms = 3000, max = 500000, title = name[0].toUpperCase() + name.slice(1).replaceAll('-', ' ') } = {},
    ] = shots[name],
    end = cyclic ? count - 1 : count / 2;
  const poses = Array.from({ length: end + 1 }, (_, i) =>
    pose(cyclic ? i / count : (1 - Math.cos((2 * Math.PI * i) / count)) / 2),
  );
  const html = await picture('examples/' + name + '.mjs');
  for (const theme of ['light', 'dark']) {
    const pg = await open(br, html, theme, 640, 480, title);
    await frame(pg, poses);
    const saved = new Map(),
      files = [];
    for (const p of poses) {
      const key = JSON.stringify(p);
      if (!saved.has(key)) {
        const file = path.join(dir, files.length + '.png');
        await pg.evaluate(q => window.view.set(...q), p);
        await pg.screenshot({ path: file });
        saved.set(key, file);
      }
      files.push(saved.get(key));
    }
    await pg.close();
    if (!cyclic) files.push(...files.slice(1, -1).reverse());
    const to = 'assets/' + name + '-' + theme + '.webp';
    for (const q of [72, 52, 36, 24]) {
      execFileSync(
        'img2webp',
        ['-loop', '0', '-lossy', '-q', String(q), '-m', '4', '-d', String(n(ms / count)), ...files, '-o', to],
        { stdio: 'ignore' },
      );
      if (fs.statSync(to).size <= max) break;
    }
    console.log(to, fs.statSync(to).size);
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gallery-')),
    br = await launch();
  try {
    for (const name of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(shots)) {
      await record(br, dir, name);
    }
  } finally {
    await br.close();
    fs.rmSync(dir, { recursive: true });
  }
  process.exit(0);
}
