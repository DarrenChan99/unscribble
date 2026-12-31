#!/usr/bin/env node
// Builds the site into docs/: node docs/src/build.mjs   Add --stills to redraw the pictures shown without scripts. Add --demos to rebuild the pages of single drawings.
import { icon } from './icons.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, req, RT } from '../../engine/draw.mjs';
import DRAWINGS, { MORE } from './drawings.mjs';
import { measure, reach } from './alone.mjs';
import { bareJet } from './jet.mjs';
import { NUM, ALT } from '../../assets/src/words.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  docs = path.dirname(here),
  repo = path.dirname(docs),
  names = ['jet-engine', ...DRAWINGS.map(d => d.name)],
  KEEP = {},
  VARS = {},
  REACH = {};
for (const n of names) {
  const m = await import(`../../examples/${n}.mjs`);
  KEEP[n] = measure(n === 'jet-engine' ? { ...m, bare: bareJet } : m);
  const [k, o] = Object.entries(m.vars || {})[0] || [],
    d = DRAWINGS.find(d => d.name === n),
    sweep =
      d &&
      [0, 0.25, 0.5, 0.75, 1].map(u => ({
        yaw: d.yaw[0] + (d.yaw[1] - d.yaw[0]) * u,
        v: Object.fromEntries(
          Object.entries(d.play || (k ? { [k]: [o.min, o.max] } : {})).map(([k, [a, b]]) => [k, a + (b - a) * u]),
        ),
      }));
  if (d) REACH[n] = reach(m, KEEP[n], sweep);
  else {
    const j = { ...m, bare: bareJet };
    REACH.shut = reach(
      j,
      KEEP[n],
      [0, 40].map(yaw => ({ yaw, cut: 105, v: { open: 0 } })),
    );
    REACH.turn = reach(
      j,
      KEEP[n],
      [0, 45, 90, 135, 180, 225, 270, 315].map(yaw => ({
        yaw,
        pitch: 12 * Math.sin((yaw * Math.PI) / 360),
        cut: 105,
        v: { open: 0 },
      })),
    );
    REACH.apart = reach(
      j,
      KEEP[n],
      [0, 15].map(yaw => ({ yaw, cut: 0, v: { open: 100 } })),
    );
  }
  if (m.vars) VARS[n] = Object.fromEntries(Object.entries(m.vars).map(([k, o]) => [k, { min: o.min, max: o.max }]));
}
const virtual = {
  name: 'drawings',
  setup(b) {
    b.onResolve({ filter: /^drawings:/ }, a => ({ path: a.path, namespace: 'drawings' }));
    b.onLoad({ filter: /.*/, namespace: 'drawings' }, a => ({
      resolveDir: here,
      contents:
        a.path === 'drawings:vars'
          ? `export const VARS = ${JSON.stringify(VARS)}, REACH = ${JSON.stringify(REACH)}`
          : `${names.map((n, i) => `import * as M${i} from '../../examples/${n}.mjs';`).join('')}import { bareJet } from './jet.mjs'; export const KEEP = ${JSON.stringify(KEEP)}, MODS = { ${names.map((n, i) => `'${n}': ${i ? `M${i}` : `{ ...M0, bare: bareJet }`}`).join()} };`,
    }));
  },
};
const pack = async entry =>
  (
    await req('esbuild').build({
      entryPoints: [path.join(here, entry)],
      bundle: true,
      minify: true,
      format: 'iife',
      write: false,
      plugins: [virtual],
      nodePaths: [path.join(RT, 'node_modules')],
      logLevel: 'error',
    })
  ).outputFiles[0].text;
fs.writeFileSync(path.join(docs, 'site.js'), await pack('site.mjs'));
fs.writeFileSync(path.join(docs, 'engine.js'), `window.DRAW=function(){${await pack('worker.mjs')}}`); // a function, so it can become a worker even from file://

for (const f of [
  'favicon.svg',
  'mark-light.svg',
  'mark-dark.svg',
  'wordmark-light.svg',
  'wordmark-dark.svg',
  'social.png',
])
  fs.copyFileSync(path.join(repo, 'assets/brand', f), path.join(docs, f));
for (const t of ['light', 'dark'])
  for (const f of [
    `lesson-${t}`,
    `web-app-${t}`,
    `agent-loop-${t}`,
    `small-model-${t}`,
    ...['rust', 'light', 'swap', 'yours', 'teach', 'words', 'moat'].flatMap(n => [`${n}-${t}`, `${n}-phone-${t}`]),
  ])
    fs.copyFileSync(path.join(repo, `assets/${f}.webp`), path.join(docs, `${f}.webp`));
for (const n of ['rust', 'haiku'])
  for (const t of ['light', 'dark'])
    fs.copyFileSync(path.join(repo, `assets/tag-${n}-${t}.svg`), path.join(docs, `tag-${n}-${t}.svg`));
/** width and height of a webp, for the page to hold its place */
const size = f => {
  const b = fs.readFileSync(path.join(docs, f)),
    k = b.toString('latin1', 12, 16),
    [w, h] =
      k === 'VP8X'
        ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1]
        : k === 'VP8L'
          ? [(b.readUInt32LE(21) & 0x3fff) + 1, ((b.readUInt32LE(21) >> 14) & 0x3fff) + 1]
          : [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  return `width="${w}" height="${h}"`;
};
const fig = n => {
  const phone = fs.existsSync(path.join(docs, `${n}-phone-light.webp`))
    ? ['dark', 'light']
        .map(
          t =>
            `<source media="(max-width: 600px)${t === 'dark' ? ' and (prefers-color-scheme: dark)' : ''}" srcset="${n}-phone-${t}.webp" ${size(`${n}-phone-${t}.webp`)}>`,
        )
        .join('')
    : '';
  return `<picture>${phone}<source media="(prefers-color-scheme: dark)" srcset="${n}-dark.webp"><img class="fig" src="${n}-light.webp" ${size(`${n}-light.webp`)} loading="lazy" alt="${ALT[n]}"></picture>`;
};
const tag = (n, alt, w) =>
  `<picture><source media="(prefers-color-scheme: dark)" srcset="tag-${n}-dark.svg"><img class="tag" src="tag-${n}-light.svg" width="${w}" height="51" alt="${alt}"></picture>`;
const site = JSON.parse(fs.readFileSync(path.join(repo, 'package.json'))).homepage; // the public address, set by scripts/address.mjs. Only link previews need it
const cap = s => s[0].toUpperCase() + s.slice(1),
  still = (n, alt) =>
    `<picture><source media="(prefers-color-scheme: dark)" srcset="stills/${n}-dark.webp"><img src="stills/${n}-light.webp" width="1000" height="640" loading="lazy" alt="${alt}"></picture>`;
const gallery = `<div class="off gallery">${DRAWINGS.map(d => `<a href="demos/${d.name}.html">${still(d.name, `${cap(d.ask)}, drawn by hand.`)}</a>`).join('')}</div>`;
const logo = n =>
    fs
      .readFileSync(path.join(repo, `assets/src/logos/${n}.svg`), 'utf8')
      .replace(/<title>.*?<\/title>/, '')
      .replace(/id="([^"]+)"/g, `id="${n}-$1"`)
      .replace(/url\(#/g, `url(#${n}-`)
      .trim(),
  agents = [
    ['claude', 'Claude Code'],
    ['openai', 'Codex'],
    ['cursor', 'Cursor'],
    ['githubcopilot', 'GitHub Copilot'],
    ['antigravity', 'Antigravity'],
    ['grok', 'Grok'],
    ['opencode', 'OpenCode'],
    ['kimi', 'Kimi Code'],
    ['qwen', 'Qwen Code'],
    ['mistral', 'Mistral Vibe'],
  ]
    .map(([n, t]) => `<li role="img" aria-label="${t}" title="${t}">${logo(n)}</li>`)
    .join('');
const pins = [['jet-engine', 'a jet engine'], ...DRAWINGS.map(d => [d.name, d.pin || d.ask])]
    .map(([n, a]) => `<a data-name="${n}" href="demos/${n}.html">${a.split(',')[0]}</a>`)
    .join(''),
  more = MORE.map(([n, a]) => `<li><a href="demos/${n}.html">${a}</a></li>`).join(''),
  alts = {};
let html = fs
  .readFileSync(path.join(here, 'page.html'), 'utf8')
  .replace('/*CSS*/', () => fs.readFileSync(path.join(here, 'site.css'), 'utf8'))
  .replace('<!--rust-->', tag('rust', 'Rust', 127))
  .replace('<!--haiku-->', tag('haiku', 'Claude Haiku 5.5', 261))
  .replace(/<!--fig:([\w-]+)-->/g, (_, n) => fig(n))
  .replace(/\{\{(kb|surfaces|strokes)\}\}/g, (_, k) => NUM[k])
  .replace(/<!--icon:(\w+)-->/g, (_, n) => icon(n))
  .replace('<!--gallery-->', () => gallery)
  .replace('<!--agents-->', () => agents)
  .replace('<!--pins-->', () => pins)
  .replace('<!--more-->', () => more)
  .replaceAll('{{SITE}}', site)
  .replaceAll('{{SITE_ENCODED}}', encodeURIComponent(site))
  .replace(/<!--still:(\w+)(?::([^>]*?))?-->/g, (_, n, alt) => still(n, (alts[n] ??= alt)));
fs.writeFileSync(path.join(docs, 'index.html'), html);
{
  // the heart to turn right on the page: the drawing alone, on the page's own paper. Its cue goes at the first touch or key
  const { picture } = await import('../../assets/src/gallery.mjs'),
    page = await picture(path.join(repo, 'examples/heart.mjs'));
  fs.writeFileSync(
    path.join(docs, 'demos/heart-live.html'),
    page
      .replace('</head>', () => `<style>${fs.readFileSync(path.join(here, 'heart-live.css'), 'utf8')}</style></head>`)
      .replace(
        '<div id="play">',
        () =>
          `<div id="cue" aria-hidden="true"><svg viewBox="0 0 150 34"><path d="M8 17C45 27 105 27 142 17M20 7 8 17l14 8M130 7l12 10-14 8"/></svg>Drag me</div><div id="play">`,
      )
      .replace(
        '</body>',
        () =>
          `<script>for (const e of ['pointerdown', 'keydown']) addEventListener(e, a => { if (a.key !== 'Tab') document.getElementById('cue').className = 'gone'; }); new IntersectionObserver(E => document.getElementById('cue').classList.toggle('away', !E.at(-1).isIntersecting)).observe(document.getElementById('cue')); document.querySelector('svg').setAttribute('aria-label', 'A hand-drawn heart. Drag it, or press the arrow keys, to turn it.');</script></body>`,
      ),
  );
}
fs.writeFileSync(
  path.join(docs, 'llms.txt'),
  fs.readFileSync(path.join(here, 'llms.txt'), 'utf8').replaceAll('{{SITE}}', site),
);
const kb = f => (fs.statSync(path.join(docs, f)).size / 1024).toFixed(0) + ' KB';
console.log(['index.html', 'site.js', 'engine.js'].map(f => `${f} ${kb(f)}`).join('   '));

if (process.argv.includes('--demos')) {
  const { turnPage } = await import('../../engine/turn.mjs'),
    { render } = await import('../../engine/draw.mjs'),
    os = await import('node:os'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'site-')),
    each = async (list, fn) => {
      for (const x of list) await fn(x); // one at a time, so it stays light on the computer
    };
  await each([...names, ...MORE.map(m => m[0])], async n => {
    fs.rmSync(path.join(docs, `demos/${n}.html`), { force: true }); // made here, so there is no hand edit to keep
    await turnPage(path.join(repo, `examples/${n}.mjs`), path.join(docs, 'demos'));
  });
  await render(path.join(repo, 'examples/jet-engine.mjs'), { out: tmp, set: { open: 100 } });
  fs.copyFileSync(path.join(tmp, 'jet-engine.excalidraw'), path.join(docs, 'jet-engine.excalidraw'));
  const lessons = [...html.matchAll(/demos\/explain-([\w-]+)\.html/g)].map(m => m[1]),
    run = (await import('node:util')).promisify((await import('node:child_process')).execFile);
  await each(lessons, async n => {
    await run('node', [
      path.join(repo, 'engine/build.mjs'),
      path.join(repo, `examples/explain/${n}.mjs`),
      '--out',
      tmp,
    ]);
    fs.copyFileSync(path.join(tmp, n + '.html'), path.join(docs, `demos/explain-${n}.html`));
  });
  fs.rmSync(tmp, { recursive: true });
  console.log(`${names.length + MORE.length} drawings and ${lessons.length} lessons in demos/`);
}
// every page here is one click from the main page. The engine's own pages don't get this: they belong to whoever made them
const subject = Object.fromEntries([
  ['jet-engine', 'a jet engine'],
  ...DRAWINGS.map(d => [d.name, d.pin || d.ask]),
  ...MORE,
]);
const home = `<!--home-->${fs.readFileSync(path.join(here, 'home.html'), 'utf8')}<!--/home-->`;
for (const f of fs.readdirSync(path.join(docs, 'demos')).filter(f => f.endsWith('.html'))) {
  const file = path.join(docs, 'demos', f),
    page = fs
      .readFileSync(file, 'utf8')
      .replace(/<!--home-->[^]*?<!--\/home-->/, '')
      .replace(/default-src 'none'; (img-src 'self' file:; )?/, "default-src 'none'; img-src 'self' file:; "),
    end = page.lastIndexOf('</body>'),
    what = subject[f.slice(0, -5)] ?? (f.startsWith('explain-') ? page.match(/<title>([^<|]*?)(?::|<)/)[1] : ''),
    kind = f.startsWith('explain-') ? 'interactive lesson' : 'hand-drawn diagram';
  // a search result names the subject. The drawing's own sentence goes under it
  const name = f === 'jet-engine.html' ? 'apart' : f.slice(0, -5).replace('-live', ''),
    flat = fs.existsSync(path.join(docs, `stills/${name}-light.webp`)); // lazy: it only loads if it is shown
  let whole =
    page.slice(0, end) +
    home.replace(
      '<!--picture-->',
      flat
        ? `<picture><source media="(prefers-color-scheme: dark)" srcset="../stills/${name}-dark.webp"><img loading="lazy" src="../stills/${name}-light.webp" width="1000" height="640" alt="${what || 'a hand-drawn heart'}"></picture>`
        : '',
    ) +
    page.slice(end);
  if (what && !whole.includes('| Unscribble</title>'))
    whole = whole.replace(
      /<title>([^<]*)<\/title>/,
      (_, t) =>
        `<title>${what[0].toUpperCase() + what.slice(1)}: ${kind} | Unscribble</title>${kind[0] === 'h' ? `<meta name="description" content="${t.replaceAll('"', '&quot;')}">` : ''}`,
    );
  if (f === 'heart-live.html')
    whole = whole.replace(
      /(<meta name="robots" content="noindex">)?<title>/,
      '<meta name="robots" content="noindex"><title>',
    );
  fs.writeFileSync(file, whole);
}
fs.writeFileSync(
  path.join(docs, 'robots.txt'),
  fs.readFileSync(path.join(here, 'robots.txt'), 'utf8').replaceAll('{{SITE}}', site),
);
fs.writeFileSync(
  path.join(docs, 'sitemap.txt'),
  [
    '',
    ...fs
      .readdirSync(path.join(docs, 'demos'))
      .filter(f => f.endsWith('.html') && f !== 'heart-live.html')
      .map(f => `demos/${f}`),
  ]
    .map(f => site + f + '\n')
    .join(''),
);
if (process.argv.includes('--stills')) {
  // drawn by the page itself, so they match it
  const b = await launch(),
    dir = path.join(docs, 'stills'),
    moments = [
      ['jet', 'sketch', 0.92],
      ['cut', 'cut', 0.93],
      ['apart', 'names', 0.97],
      ['green', 'color', 0.8],
      ...DRAWINGS.map(d => [d.name, 'sheet', 0.8]),
    ];
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir);
  try {
    for (const colorScheme of ['light', 'dark']) {
      const p = await b.newPage({ viewport: { width: 1440, height: 900 }, colorScheme });
      await p.goto('file://' + path.join(docs, 'index.html'));
      await p.waitForFunction(() => window.site?.stats().workers);
      for (const [name, id, u] of moments) {
        await p.evaluate(
          ([id, u]) => {
            const [t, h] = site.at(id);
            scrollTo(0, t - 0.45 * innerHeight + u * h);
          },
          [id, u],
        );
        await p.waitForTimeout(600);
        await p.waitForFunction(() => site.ready());
        await p.waitForTimeout(100);
        fs.writeFileSync(
          path.join(dir, `${name}-${colorScheme}.webp`),
          Buffer.from(
            (
              await p.evaluate(
                a => site.still(...a),
                [name === 'apart', DRAWINGS.some(d => d.name === name) ? name : ''],
              )
            ).split(',')[1],
            'base64',
          ),
        );
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
  console.log(
    `stills ${fs.readdirSync(dir).reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0) >> 10} KB in all`,
  );
}
