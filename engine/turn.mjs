// The page where a reader turns a still drawing, and the picture of it from six sides.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { fileUrls } from './setup.mjs';
import { ready, RT, launch } from './draw.mjs';
import { compileTex } from './build.mjs';
import { TEX, tex } from './stage.mjs';
import { sketch, valuesOf, hold, keeps } from './live.mjs';
import { opened } from './edits.mjs';
import { put } from './put.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  req = createRequire(path.join(RT, 'x.js')),
  safe = s => s.replace(/<(\/script|!--)/gi, '\\x3C$1');
const font = () => {
  const dir = path.join(RT, 'node_modules/@excalidraw/excalidraw/dist/prod/fonts/Excalifont');
  return fs
    .readdirSync(dir)
    .map(f => fs.readFileSync(path.join(dir, f)))
    .sort((a, b) => b.length - a.length)[0]
    .toString('base64');
};
const esc = s => s.replace(/[&<]/g, c => (c === '&' ? '&amp;' : '&lt;'));
/** What the page needs besides code: every equation it could show, and the line each name comes from. page: also whether its solids can be kept, which saves the reader's computer three drawings. */
export async function facts(file, set, page) {
  await ready();
  TEX.compile = compileTex;
  const url = pathToFileURL(fs.realpathSync(file)).href,
    mod = await import(`${url}?at=${fs.statSync(file).mtimeMs}`),
    { fn, vars } = opened(mod),
    v = { ...valuesOf(vars), ...set },
    at = {};
  [...'0123456789-.'].forEach(tex);
  // `probe` works out where things go without drawing them: the words and equations are the same
  const look = (q, more) => {
      const d = sketch(fn, 'light', q, { keep: [], low: {}, probe: true, ...more });
      d.els.forEach(e => e.type === 'math' && tex(e.tex));
      return d;
    },
    d = look(v, { file: url });
  for (const [k, o] of Object.entries(vars || {}))
    for (let i = 0; i <= 20; i++) look({ ...v, [k]: o.min + ((o.max - o.min) * i) / 20 });
  for (const q of d.log) for (const n of [q.name, q.now]) if (n) at[n] ??= q.on ? [q.line, q.on] : [q.line];
  return {
    math: TEX.table,
    where: { file: path.basename(file), at },
    same: page && keeps(fn, 'light', v, { yaw: 0, pitch: 0, zoom: 1 }, hold(fn, vars, 'light')),
    title: d.meta.title || d.meta.message || path.basename(file),
  };
}
/** The drawing and the engine as one script. */
export async function bundle(code) {
  const js = await req('esbuild').build({
    stdin: { contents: code, resolveDir: here },
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    plugins: [fileUrls],
    nodePaths: [path.join(RT, 'node_modules')],
    logLevel: 'silent',
  });
  return js.outputFiles[0].text;
}
export const data = f =>
  `window.MATH=${safe(JSON.stringify(f.math))};window.WHERE=${safe(JSON.stringify(f.where))}${f.same === undefined ? '' : `;window.SAME=${f.same}`}`;
/** One file that works offline: nothing in it may load anything. */
export const shell = (title, scripts, { csp = '', more = '' } = {}) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'${csp}; style-src 'unsafe-inline'; font-src data:"><title>${esc(title)}</title><style>@font-face{font-family:Excalifont;font-display:block;src:url(data:font/woff2;base64,${font()})}${fs.readFileSync(path.join(here, 'view.css'), 'utf8')}</style></head><body><svg role="img" tabindex="0" xmlns="http://www.w3.org/2000/svg"></svg><div id="play"></div><div id="hint">Drag to turn. Click a part for its name.</div><div id="words"></div><div id="pick" role="status" hidden><b></b><span></span><button>Copy for your AI</button></div><button id="theme" aria-label="Light or dark"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button>${more}${scripts.map(s => `<script>${s}</script>`).join('')}</body></html>`;
/** set: slider values to open with. kept: a list that gets the name of any file that was moved out of the way. */
export async function turnPage(file, out, theme, { set, kept = [] } = {}) {
  const [f, js] = await Promise.all([
    facts(file, set, true),
    ready().then(() =>
      bundle(
        `import * as M from ${JSON.stringify(path.resolve(file))}; import { start } from './view.mjs'; start(M, ${JSON.stringify(theme || '')}, ${JSON.stringify({ set })});`,
      ),
    ),
  ]);
  fs.mkdirSync(out, { recursive: true });
  const to = path.join(out, path.basename(file).replace(/\.m?js$/, '') + '.html');
  const k = put(to, shell(f.title, [data(f), safe(js)]));
  if (k) kept.push(k);
  return to;
}
/** The page seen from six sides, with its sliders at both ends, on one small picture: what a still can't show. */
export async function turnSheet(page, browser, kept = []) {
  const br = browser || (await launch()),
    to = page.replace(/\.html$/, '.turns.png'),
    W = 760,
    H = 560,
    open = [];
  try {
    const shots = await Promise.all(
      [
        [0, 0, 0],
        [60, 0, 1],
        [120, 10, 0.5],
        [180, 0, 0],
        [240, 0, 1],
        [300, 25, 0.5],
      ].map(async ([yaw, pitch, u]) => {
        const p = await br.newPage({
          viewport: { width: W, height: H },
          reducedMotion: 'reduce',
          colorScheme: 'light',
        });
        open.push(p);
        await p.goto(pathToFileURL(path.resolve(page)).href);
        await p.waitForSelector('html[data-ready]');
        if (!(await p.$('#hint'))) return null; // nothing to turn
        const say = await p.evaluate(
          ([yaw, pitch, u]) => {
            document.querySelector('#hint').remove();
            const q = {};
            for (const i of document.querySelectorAll('#play input'))
              q[i.name] = Math.round((+i.min + (i.max - i.min) * u) / i.step) * i.step;
            window.view.set(yaw, pitch, q);
            return [`turned ${yaw}, ${pitch}`, ...Object.entries(q).map(([k, n]) => `${k} ${+n.toFixed(3)}`)].join(
              '   ',
            );
          },
          [yaw, pitch, u],
        );
        return {
          say,
          warn: await p.evaluate(() => {
            const v = document.querySelector('body > svg').getBoundingClientRect(),
              cut = [...document.querySelectorAll('body > svg text')]
                .filter(t => {
                  const b = t.getBoundingClientRect();
                  return b.left < v.left - 1 || b.right > v.right + 1;
                })
                .map(t => t.textContent);
            const blank = document.querySelectorAll('body > svg path').length < 5;
            return [
              ...(blank ? ['A view came out blank.'] : []),
              ...(window.view.warn || []),
              ...cut.map(t => `"${t}" runs off the page.`),
            ];
          }),
          src: 'data:image/png;base64,' + (await p.screenshot()).toString('base64'),
        };
      }),
    );
    if (shots.some(s => !s)) return null;
    const p = await br.newPage({ viewport: { width: 1500, height: 800 } });
    open.push(p);
    await p.setContent(
      `<style>body{margin:0;display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#888;font:15px sans-serif}div{background:#fff}img{width:100%;display:block}b{font-weight:400;padding:4px 8px;display:block}</style>${shots.map(s => `<div><b>${s.say}</b><img src="${s.src}"></div>`).join('')}`,
    );
    const k = put(to, await p.screenshot({ fullPage: true }));
    if (k) kept.push(k);
    return { to, warn: [...new Set(shots.flatMap(s => s.warn))] };
  } finally {
    if (browser) await Promise.all(open.map(p => p.close()));
    else await br.close();
  }
}
