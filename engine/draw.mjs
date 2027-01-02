#!/usr/bin/env node
// draw.mjs <drawing.mjs | chart.mmd> [--out dir] [--theme light|dark|both] [--compare ref.png] [--crop x,y,w,h] [--set name=number,...] [--quick] [--turn]   Writes .excalidraw, .svg, .png and a small .view.png, and checks the layout. --quick makes only the small picture, with no browser, in about a third of a second. --turn adds a page where the reader turns the 3D. Exit 1 if a check fails.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import module, { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
import { install, installed, installedSmall, owned, claim, askStar } from './setup.mjs';
import { Kit, FONT } from './kit.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { check } from './check.mjs';
import { valuesOf } from './live.mjs';
import { opened } from './edits.mjs';
import { plain, where } from './plain.mjs';
import { put } from './put.mjs';
import { linkPoints } from './links.mjs';
export { elbow } from './links.mjs';
export const RT = path.resolve(process.env.EXCALIDRAW_RUNTIME || path.join(os.homedir(), '.cache/excalidraw-skill')),
  req = createRequire(path.join(RT, 'x.js'));
if (owned(RT)) module.enableCompileCache?.(path.join(RT, 'compiled')); // Node 22.8 and newer: loading Playwright is a fifth of a small drawing
/** Formulas as plain shapes: some browsers skip an SVG image inside an SVG. */
const flat = svg => {
  const im = {};
  for (const m of svg.matchAll(/<symbol id="([^"]+)"><image href="data:image\/svg\+xml;base64,([^"]+)"/g))
    im[m[1]] = Buffer.from(m[2], 'base64').toString();
  return svg.replace(/<use href="#([^"]+)"([^>]*)>(<\/use>)?/g, (all, id, at) => {
    const s = im[id];
    if (!s) return all;
    const w = at.match(/width="([\d.]+)"/)[1],
      h = at.match(/height="([\d.]+)"/)[1];
    return s
      .replace(/<svg[^>]*>/, t =>
        t
          .replace(/\s(width|height|preserveAspectRatio)="[^"]*"/g, '')
          .replace('<svg', `<svg width="${w}" height="${h}" preserveAspectRatio="none"`),
      )
      .replace(/\bid="/g, `id="${id}-`)
      .replace(/href="#/g, `href="#${id}-`);
  });
};
const BLOOD = process.env.EXCALIDRAW_BLOOD_BROWSER; // path of the blood-browser program
const FONTS = path.join(RT, 'fonts2-0.18.0.css'),
  VIEW = 1000;
// On a Mac, a browser started inside Codex's sandbox crashes, and the Mac shows a crash window for each one. A sandbox can't hold another, so that is how to tell.
const CAGED =
  'No browser can start inside this sandbox. For a picture, add --quick. For the editable files, run this command outside the sandbox: ask the person to allow it.';
const caged = () =>
  process.platform === 'darwin' &&
  Object.keys(process.env).some(k => k.startsWith('CODEX_')) &&
  spawnSync('/usr/bin/sandbox-exec', ['-p', '(version 1)(allow default)', '/usr/bin/true']).status !== 0;
/** Playwright's own Chromium, or any Chromium already on this machine. */
export async function launch() {
  if (caged()) throw Error(CAGED);
  if (BLOOD && fs.existsSync(FONTS)) {
    // Blood Browser: small and quick to start, still young, so only when asked for. It stalls on building the font cache, so Chromium makes the first drawing
    const port = await new Promise(ok => {
      const s = http.createServer().listen(0, '127.0.0.1', () => {
        const { port } = s.address();
        s.close(() => ok(port));
      });
    });
    const p = spawn(BLOOD, ['serve', '--cdp', '--port', String(port), '--allow-private-networks'], {
        stdio: ['ignore', 'pipe', 'pipe'],
      }),
      stop = () => p.kill(),
      end = () => process.exit(1);
    process.once('exit', stop);
    process.once('SIGTERM', end);
    process.once('SIGINT', end);
    await new Promise((ok, no) => {
      const f = b => /listening/.test(b) && ok();
      p.stdout.on('data', f);
      p.stderr.on('data', f);
      p.once('error', no);
      p.once('exit', c => no(Error(`Blood Browser stopped with code ${c}`)));
    });
    const b = await req('playwright').chromium.connectOverCDP(`http://127.0.0.1:${port}`),
      close = b.close.bind(b);
    b.close = async () => {
      await close().catch(() => {});
      process.off('exit', stop);
      process.off('SIGTERM', end);
      process.off('SIGINT', end);
      stop();
    };
    return b;
  }
  const { chromium } = req('playwright'),
    memo = path.join(RT, 'browser.txt'),
    known = fs.existsSync(memo) && fs.readFileSync(memo, 'utf8');
  if (known)
    try {
      return await chromium.launch({ executablePath: known, args: ['--no-sandbox'] });
    } catch {}
  try {
    return await chromium.launch();
  } catch (e) {
    if (/MachPortRendezvous|bootstrap_check_in/.test(e.message)) throw Error(CAGED, { cause: e }); // the next browser would crash too
    const roots = [
        process.env.PLAYWRIGHT_BROWSERS_PATH,
        '/opt/pw-browsers',
        path.join(os.homedir(), '.cache/ms-playwright'),
        '/root/.cache/ms-playwright',
      ].filter(Boolean),
      found = [
        process.env.CHROMIUM_PATH,
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
        '/usr/bin/google-chrome',
      ].filter(Boolean);
    for (const r of roots)
      try {
        for (const f of fs.readdirSync(r, { recursive: true }))
          if (/(^|\/)(chrome|chrome-headless-shell|headless_shell)$/.test(f)) found.push(path.join(r, f));
      } catch {}
    for (const executablePath of found)
      if (fs.existsSync(executablePath) && fs.statSync(executablePath).isFile())
        try {
          const b = await chromium.launch({ executablePath, args: ['--no-sandbox'] });
          fs.writeFileSync(memo, executablePath);
          return b;
        } catch {}
    for (const channel of ['chrome', 'msedge'])
      try {
        return await chromium.launch({ channel });
      } catch {}
    throw /Executable doesn't exist/.test(e.message)
      ? Error(
          'No browser to draw with. Run `node ' +
            path.join(path.dirname(fileURLToPath(import.meta.url)), '../cli.mjs') +
            ' doctor --fix`, or install Google Chrome.',
          { cause: e },
        )
      : e;
  }
}
export async function ready(mmd) {
  claim(RT);
  if (!installed(RT)) await install(RT);
  // Mermaid gets its own bundle: it is big, and most drawings don't need it.
  // Split, so the page only loads what it uses: 1.3 MB instead of 8.4.
  const js = path.join(RT, mmd ? 'web-mermaid' : 'web');
  if (!fs.existsSync(path.join(js, 'main.js')))
    await req('esbuild').build({
      stdin: {
        contents: `import {convertToExcalidrawElements as conv,exportToSvg,serializeAsJSON} from '@excalidraw/excalidraw';${mmd ? "import {parseMermaidToExcalidraw as mermaid} from '@excalidraw/mermaid-to-excalidraw';" : ''}window.K={conv,exportToSvg,serializeAsJSON${mmd ? ',mermaid' : ''}};`,
        resolveDir: RT,
        sourcefile: 'main.js',
      },
      entryNames: 'main',
      bundle: true,
      minify: true,
      format: 'esm',
      splitting: true,
      outdir: js,
      define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env': '{}' },
      loader: { '.woff2': 'dataurl', '.css': 'empty' },
      logLevel: 'error',
    });
}
/** One equation as SVG text, sized in ex. \class{blue}{x} marks a term to color. */
export function mathSvg(src) {
  const q = p => req('mathjax-full/js/' + p),
    ad = q('adaptors/liteAdaptor.js').liteAdaptor();
  q('handlers/html.js').RegisterHTMLHandler(ad);
  let s = ad.innerHTML(
    q('mathjax.js')
      .mathjax.document('', {
        InputJax: new (q('input/tex.js').TeX)({ packages: q('input/tex/AllPackages.js').AllPackages }),
        OutputJax: new (q('output/svg.js').SVG)({ fontCache: 'none' }),
      })
      .convert(src, { display: true }),
  );
  if (/data-mjx-error/.test(s)) throw Error('Bad LaTeX: ' + src);
  return s;
}
function tex(src, scale, color, pen) {
  const s = mathSvg(src).replace(/class=" ?(\w+)"/g, (m, k) =>
    k in pen ? `fill="${pen[k][0]}" stroke="${pen[k][0]}"` : m,
  );
  const w = parseFloat(s.match(/width="([\d.]+)ex/)[1]) * scale,
    h = parseFloat(s.match(/height="([\d.]+)ex/)[1]) * scale;
  return {
    w,
    h,
    url:
      'data:image/svg+xml;base64,' +
      Buffer.from(
        s
          .replace(/width="[\d.]+ex"/, `width="${w}"`)
          .replace(/height="[\d.]+ex"/, `height="${h}"`)
          .replace(/currentColor/g, color),
      ).toString('base64'),
  };
}
export function compile(d) {
  const files = {},
    els = [],
    by = {},
    shown = d.shown();
  for (const e of shown)
    if (e.type === 'math') {
      const m = tex(e.tex, e.size * 0.46, e.color, d.pen);
      files[e.id] = { id: e.id, mimeType: 'image/svg+xml', dataURL: m.url, created: 1, lastRetrieved: 1 };
      by[e.id] = {
        type: 'image',
        id: e.id,
        fileId: e.id,
        status: 'saved',
        x: e.center ? e.x - m.w / 2 : e.x,
        y: e.y,
        width: m.w,
        height: m.h,
        scale: [1, 1],
        ...(e.groupIds ? { groupIds: e.groupIds } : {}),
      };
    } else by[e.id] = e;
  for (const e of shown) {
    if (e.type === 'math') {
      els.push(by[e.id]);
      continue;
    }
    const { of, from, to, via, sides, route, free, over, on, zone, art, closed, overArt, points, label, hatch, ...x } =
      e;
    let P = points;
    if (from) P = linkPoints(e, by);
    if (P)
      els.push({
        ...x,
        x: P[0][0],
        y: P[0][1],
        points: P.map(p => [p[0] - P[0][0], p[1] - P[0][1]]),
        ...(from ? { _bind: [from, to] } : {}),
        ...(label
          ? {
              label: {
                fontFamily: FONT.hand,
                fontSize: 18,
                strokeColor: x.strokeColor,
                ...(typeof label === 'string' ? { text: label } : label),
              },
            }
          : {}),
      });
    else els.push({ ...x, ...(label ? { label } : {}) });
  }
  return { els, files };
}
export const newKit = theme => {
  const d = new Kit(theme);
  d.texSize = (t, size) => tex(t, size * 0.46, '#000000', d.pen);
  return d;
};
/** Work the drawing out on another thread, so it doesn't hold up the browser. */
const offThread = (file, theme, set) => {
  const p = new Promise((ok, no) => {
    const w = new Worker(fileURLToPath(import.meta.url), { workerData: { draw: path.resolve(file), theme, set } });
    w.once('message', m => (m.error ? no(Object.assign(Error(m.error), { stack: m.stack })) : ok(m)));
    w.once('error', no);
  });
  p.catch(() => {});
  return p;
};
if (!isMainThread && workerData?.draw) {
  try {
    const d = newKit(workerData.theme);
    const { fn, vars } = opened(await import(pathToFileURL(workerData.draw)));
    await fn(d, { ...valuesOf(vars), ...workerData.set });
    const { els, files } = compile(d);
    parentPort.postMessage({
      els,
      files,
      d: {
        c: d.c,
        meta: d.meta,
        by: d.by,
        edits: Object.keys(d.edits || {}).filter(k => k !== 'sliders' && !/^view/.test(k) && !d.used?.has(k)),
      },
    });
  } catch (e) {
    parentPort.postMessage({ error: e.message, stack: e.stack });
  }
}
/** file: a path, or a drawing function with a name. theme redraws it for the other page color. browser: reuse one that is already running. */
export async function render(file, { out = 'out', name, theme, browser, compare, crop, set } = {}) {
  const fn = typeof file === 'function' && file,
    mmd = !fn && /\.mmd$/.test(file) ? fs.readFileSync(file, 'utf8') : null;
  await ready(mmd);
  let d, els, files; // before launch(): on a first run the browser package is not installed yet
  const work = !mmd && !fn && offThread(file, theme, set);
  if (!work) d = newKit(theme);
  const own = !browser && launch();
  if (own) own.catch(() => {}); // after the worker, because loading Playwright holds this thread up
  if (mmd) {
    const say = k => mmd.match(new RegExp(`^%%\\s*${k}:\\s*(.+)$`, 'm'))?.[1].trim();
    d.setup({ message: say('message'), title: say('title'), theme: say('theme') || 'light' });
  } // settings are Mermaid comments
  else if (fn) await fn(d);
  if (!work) ({ els, files } = compile(d));
  const dist = path.join(RT, 'node_modules/@excalidraw/excalidraw/dist/prod');
  // The page's own files are handed over without a local server: agents often run where opening a port is not allowed.
  const SITE = 'http://drawing.invalid',
    serve = r => {
      const u = decodeURIComponent(new URL(r.request().url()).pathname);
      if (u === '/')
        return r.fulfill({
          contentType: 'text/html',
          body:
            '<!DOCTYPE html><meta charset=utf-8><script>window.EXCALIDRAW_ASSET_PATH="/a/";' +
            (BLOOD ? 'delete window.Worker' : '') +
            '</script><script type="module" src="/web' +
            (mmd ? '-mermaid' : '') +
            '/main.js"></script>',
        });
      const f = /^\/web(-mermaid)?\//.test(u) ? path.join(RT, u) : path.join(dist, u.replace(/^\/a\//, ''));
      return f.startsWith(RT + path.sep) && fs.existsSync(f)
        ? r.fulfill({ path: f, ...(/\.js$/.test(f) ? { contentType: 'text/javascript' } : {}) })
        : r.fulfill({ status: 404 });
    };
  const br = browser || (await own),
    o = path.join(out, name || path.basename(file).replace(/\.(m?js|mmd)$/, '')),
    pages = [];
  let res, kept;
  try {
    const [pg, p2, small] = await Promise.all([
      br.newPage(),
      br.newPage({ deviceScaleFactor: 2 }),
      br.newPage({ deviceScaleFactor: 2 }),
    ]);
    pages.push(pg, p2, small);
    await Promise.all([
      work && work.then(r => ({ d, els, files } = r)),
      pg
        .route(SITE + '/**', serve)
        .then(() => pg.goto(SITE))
        .then(() =>
          pg.evaluate(() => {
            if (!window.K) throw Error('Excalidraw did not load');
          }),
        )
        .catch(e => {
          throw Error(`Excalidraw did not load from ${RT}. Delete that folder and draw again.`, { cause: e });
        }),
    ]);
    const bg = d.c.bg,
      pad = d.meta.pad;
    let fonts = fs.existsSync(FONTS) ? fs.readFileSync(FONTS, 'utf8') : '';
    res = JSON.parse(
      await pg.evaluate(
        async sent => {
          // one string each way: Playwright copies objects value by value, which took longer than the drawing
          let { els, files, bg, pad, mmd, c, title, fonts } = JSON.parse(sent);
          // Load the real fonts first. Text is measured with them, so a fallback font would make every size wrong.
          const all =
              Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('') +
              '°±×→←↑↓·−≈≠≤≥÷√∞∑∫∂∆…–—‘’“”•²³₀₁₂₃₄₅₆₇₈₉αβγδεζηθικλμνξοπρστυφχψωΓΔΘΛΞΠΣΦΨΩ',
            probe = fonts ? [] : K.conv([5, 6, 8].map(f => ({ type: 'text', x: 0, y: 0, fontFamily: f, text: all })));
          const css = fonts
              ? [fonts]
              : (await K.exportToSvg({ elements: probe, files: {} })).outerHTML.match(/@font-face\s*{[^}]*}/g) || [],
            st = document.createElement('style');
          st.textContent = css.join('\n');
          document.head.append(st);
          await Promise.all([...document.fonts].map(f => f.load()));
          if (!document.fonts.check('20px Excalifont')) throw Error('Excalifont did not load');
          if (mmd) {
            // Mermaid does the layout, then every shape gets this skill's look
            const m = await K.mermaid(mmd, { themeVariables: { fontSize: '20px' } }),
              S = m.elements.filter(e => e.type !== 'arrow' && e.type !== 'line' && e.type !== 'text'),
              holds = (a, b) =>
                a !== b &&
                b.x >= a.x &&
                b.y >= a.y &&
                b.x + b.width <= a.x + a.width &&
                b.y + b.height <= a.y + a.height;
            els = m.elements.map((e, i) => {
              const z = S.includes(e) && S.some(o => holds(e, o)),
                l = e.label && {
                  ...e.label,
                  fontFamily: 5,
                  fontSize: e.type === 'arrow' ? 18 : 20,
                  strokeColor: z ? c.mute : c.ink,
                };
              return {
                ...e,
                id: e.id || `m${i}`,
                strokeColor: z ? c.mute : c.ink,
                strokeWidth: 2,
                roughness: 1,
                fillStyle: 'solid',
                ...(S.includes(e)
                  ? {
                      backgroundColor: z
                        ? 'transparent'
                        : e.backgroundColor && !/^(transparent|#ffffff)$/i.test(e.backgroundColor)
                          ? e.backgroundColor
                          : e.type === 'diamond'
                            ? c.accentSoft
                            : c.soft,
                      strokeStyle: z ? 'dashed' : 'solid',
                      ...(e.type === 'rectangle' ? { roundness: { type: 3 } } : {}),
                    }
                  : {}),
                ...(l ? { label: l } : {}),
                _zone: z,
              };
            });
            for (const e of els)
              if (e.type === 'arrow' && e.points?.length > 1) {
                const P = e.points.map(p => [...p]),
                  pull = (a, b) => {
                    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
                    if (L > 24) {
                      a[0] += ((b[0] - a[0]) / L) * 7;
                      a[1] += ((b[1] - a[1]) / L) * 7;
                    }
                  };
                pull(P[0], P[1]);
                pull(P.at(-1), P.at(-2));
                e.x += P[0][0];
                e.y += P[0][1];
                e.points = P.map(p => [p[0] - P[0][0], p[1] - P[0][1]]);
              } // Mermaid's arrows touch the boxes: leave the gap Excalidraw leaves
            files = m.files || {};
            const top = Math.min(...els.map(e => e.y)),
              left = Math.min(...els.map(e => e.x));
            if (title)
              els.push({
                type: 'text',
                id: 'title',
                x: left,
                y: top - 84,
                text: title,
                fontSize: 32,
                fontFamily: 5,
                strokeColor: c.ink,
              });
          }
          const zones = els.filter(e => e._zone).map(e => e.id);
          const out = K.conv(
              els.map(({ _bind, _align, _zone, ...e }) => e),
              { regenerateIds: false },
            ),
            by = Object.fromEntries(out.map(e => [e.id, e]));
          for (const e of els) {
            if (e._align === 'center') by[e.id].x = e.x - by[e.id].width / 2;
            if (e._align === 'right') by[e.id].x = e.x - by[e.id].width;
            if (e._bind) {
              const [a, b] = e._bind;
              Object.assign(by[e.id], {
                startBinding: { elementId: a, focus: 0, gap: 8 },
                endBinding: { elementId: b, focus: 0, gap: 8 },
              });
              for (const s of [a, b])
                by[s].boundElements = [...(by[s].boundElements || []), { type: 'arrow', id: e.id }];
            }
          }
          const appState = { exportBackground: true, viewBackgroundColor: bg };
          return JSON.stringify({
            css: css.join('\n'),
            out,
            zones,
            svg: await (async () => {
              // The fonts are already cached, cut down to the usual letters. Letting Excalidraw cut them again on every draw is most of the wait.
              const words = out.filter(e => e.type === 'text'),
                plain = fonts && words.every(e => [...e.text].every(ch => ch === '\n' || all.includes(ch))),
                svg = (
                  await K.exportToSvg({ elements: out, files, appState, exportPadding: pad, skipInliningFonts: plain })
                ).outerHTML;
              if (!plain) return svg;
              const used = new Set(words.map(e => ({ 5: 'Excalifont', 6: 'Nunito', 8: 'Comic Shanns' })[e.fontFamily])),
                css = fonts
                  .match(/@font-face\s*{[^}]*}/g)
                  .filter(f => [...used].some(u => u && f.includes(u)))
                  .join('\n');
              return svg.replace(
                /<style class="style-fonts">[\s\S]*?<\/style>/,
                () => `<style class="style-fonts">${css}</style>`,
              );
            })(),
            json: K.serializeAsJSON(out, appState, files, 'local'),
          });
        },
        JSON.stringify({ els, files, bg, pad, mmd, c: d.c, title: d.meta.title, fonts }),
      ),
    );
    if (!fonts) fs.writeFileSync(FONTS, res.css); // building this takes a third of a second, so keep it
    fs.mkdirSync(out, { recursive: true });
    kept = [];
    const save = (ext, b) => {
      const k = put(o + ext, b);
      if (k) kept.push(k);
    };
    save('.excalidraw', res.json);
    save('.svg', res.svg);
    const [w, h] = res.svg
      .match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/)
      .slice(1)
      .map(v => Math.ceil(+v));
    const k = VIEW / Math.max(w, h) / 2,
      load = async page => {
        await page.setViewportSize({ width: w, height: h });
        await page.setContent(`<style>html{background:${bg}}body{margin:0}svg{display:block}</style>${flat(res.svg)}`);
        await page.evaluate(() => document.fonts.ready);
      };
    await Promise.all([
      load(p2)
        .then(() => shot(p2, w, h))
        .then(b => save('.png', b)),
      load(small)
        .then(() =>
          small.evaluate(k => {
            const s = document.querySelector('svg');
            s.setAttribute('width', s.viewBox.baseVal.width * k);
            s.setAttribute('height', s.viewBox.baseVal.height * k);
          }, k),
        )
        .then(() => small.screenshot({ clip: { x: 0, y: 0, width: w * k, height: h * k } }))
        .then(b => save('.view.png', b)),
    ]); // the small one is cheap to look at
    if (crop) {
      const [x, y, cw, ch] = crop;
      await p2.setContent(`<style>html{background:${bg}}body{margin:0}svg{display:block}</style>${flat(res.svg)}`);
      save('.crop.png', await p2.screenshot({ clip: { x, y, width: cw, height: ch } }));
    }
    if (compare) {
      const b = f => `data:image/${/png$/.test(f) ? 'png' : 'jpeg'};base64,` + fs.readFileSync(f).toString('base64'),
        H = 1100,
        p3 = await br.newPage({ viewport: { width: 2000, height: H } });
      pages.push(p3);
      await p3.setContent(
        `<style>body{margin:0;display:flex;gap:12px;background:#000;width:max-content}img{height:${H}px}</style><img src="${b(compare)}"><img src="${b(o + '.png')}">`,
      );
      save('.compare.png', await p3.locator('body').screenshot());
    }
  } finally {
    if (browser) await Promise.all(pages.map(p => p.close()));
    else await br.close();
  }
  return {
    problems: check(res.out, mmd ? Object.fromEntries(res.zones.map(z => [z, { zone: true }])) : d.by, {
      ...d.meta,
      bg: d.c.bg,
    }),
    count: res.out.length,
    out: res.out,
    file: o,
    kept,
    tips: [...new Set(d.meta.tips || [])],
    lost: work ? d.edits : [],
  };
}
/** The same picture as page.screenshot, packed faster: about 50 ms less on every drawing, files a fifth bigger. */
async function shot(page, width, height) {
  if (BLOOD) return page.screenshot();
  const c = await page.context().newCDPSession(page),
    { data } = await c.send('Page.captureScreenshot', {
      format: 'png',
      optimizeForSpeed: true,
      clip: { x: 0, y: 0, width, height, scale: 2 },
    });
  return Buffer.from(data, 'base64');
}
/** Where and how a drawing was last drawn, so an edit redraws the same files. */
const LAST = path.join(RT, 'last.json'),
  lasts = () => {
    try {
      return JSON.parse(fs.readFileSync(LAST, 'utf8'));
    } catch {
      return {};
    }
  };
export const lastDraw = file => lasts()[path.resolve(file)];
const remember = (file, how) => {
  try {
    const L = lasts(),
      k = path.resolve(file);
    delete L[k];
    L[k] = how;
    fs.writeFileSync(LAST, JSON.stringify(Object.fromEntries(Object.entries(L).slice(-200))));
  } catch {}
};
/** An error as { line, msg }. Node doesn't say where a typing mistake is, so the bundler is asked. */
export function whatWent(e, file) {
  if (/^SyntaxError/.test(e.stack || ''))
    if (installed(RT))
      try {
        req('esbuild').transformSync(fs.readFileSync(file, 'utf8'), { format: 'esm', logLevel: 'silent' });
      } catch (x) {
        return plain(x, file);
      }
    else {
      const s = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' }).stderr.split(/\r?\n/),
        line = +s[0].match(/:(\d+)$/)?.[1];
      if (line) return { line, msg: `${e.message}, near: ${s[1].trim().slice(0, 80)}` };
    } // --quick alone has no bundler, but Node can say where when asked
  return plain(e, file);
}
const near = p => {
  const r = path.relative(process.cwd(), path.resolve(p));
  return r.length < path.resolve(p).length && !r.startsWith('../..') ? r : p;
};
/** Draw files, write them, and print what to fix. Returns 0 if all is well. The page to turn and the picture are made at the same time, in one browser. */
export async function draw(files, { out, theme, turn, compare, crop, set, checkOnly } = {}) {
  try {
    claim(RT);
  } catch (e) {
    console.log(`ERROR ${e.message}`);
    return 1;
  }
  let bad = 0,
    br;
  const told = k =>
    console.log(
      `  KEPT ${near(k)}: that file was changed by hand, or was here before. The new one doesn't have what is in it.`,
    );
  const up = turn && (await ready(), launch()),
    themes = theme === 'both' ? ['light', 'dark'] : [theme];
  if (up) up.catch(() => {});
  try {
    for (const f of files)
      try {
        if (!fs.existsSync(f)) throw Error(`There is no file ${f}.`);
        const dir = out || path.dirname(f),
          at = fs.statSync(f).mtimeMs,
          todo = [];
        br ??= up && (await up);
        const paged =
          turn &&
          !/\.mmd$/.test(f) &&
          import('./turn.mjs').then(async T => {
            const kept = [],
              page = await T.turnPage(f, dir, theme === 'both' ? '' : theme, { set, kept });
            return { page, kept, sheet: await T.turnSheet(page, br, kept) };
          });
        if (paged) paged.catch(() => {});
        for (const th of themes) {
          const r = await render(f, {
            out: dir,
            theme: th,
            compare,
            crop,
            set,
            browser: br || undefined,
            ...(theme === 'both' ? { name: `${path.basename(f).replace(/\.(m?js|mmd)$/, '')}-${th}` } : {}),
          });
          bad += r.problems.length;
          todo.push(...r.problems.map(p => p.msg));
          console.log(
            `${r.problems.length ? 'FAIL' : 'PASS'} ${f}  ${r.count} elements -> look at ${near(r.file)}.view.png`,
          );
          r.kept.forEach(told);
          r.problems.slice(0, 25).forEach(p => console.log(`  [${p.rule}] ${p.msg}`));
          if (r.problems.length > 25) console.log(`  ...and ${r.problems.length - 25} more`);
          r.tips.slice(0, 6).forEach(t => console.log(`  TIP ${t}`));
          if (r.lost?.length) console.log(`  NOTE saved edits that match nothing here: ${r.lost.join(', ')}`);
        }
        if (paged) {
          const { page, sheet, kept } = await paged;
          console.log(`TURN ${near(page)}${sheet ? `  look at every side -> ${near(sheet.to)}` : ''}`);
          kept.forEach(told);
          sheet?.warn.forEach(w => console.log(`  CHECK when turned: ${w}`));
        }
        if (!set && !crop && !compare && !checkOnly)
          remember(f, { out: path.resolve(dir), theme, turn: !!turn, at, todo });
      } catch (e) {
        bad++;
        const p = whatWent(e, f);
        console.log(`ERROR ${where(f, p.line)}  ${p.msg}`);
        if (process.env.DEBUG) console.error(e);
      }
  } finally {
    if (br) await br.close();
  }
  return bad ? 1 : 0;
}
if (isMainThread && process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2),
    has = k => a.includes(k) && !!a.splice(a.indexOf(k), 1),
    turn = has('--turn'),
    paper = has('--paper'),
    look = has('--quick') || paper,
    checkOnly = has('--check-only'),
    watch = has('--watch'),
    opt = k => {
      const i = a.indexOf(k);
      return i < 0 ? undefined : a.splice(i, 2)[1];
    },
    out = opt('--out'),
    compare = opt('--compare'),
    theme = opt('--theme'),
    crop = opt('--crop')?.split(',').map(Number),
    sets = opt('--set'),
    set =
      sets &&
      Object.fromEntries(
        sets
          .split(',')
          .filter(Boolean)
          .map(q => q.split('='))
          .map(([k, n]) => [k, +n]),
      );
  const finish = c => {
    if (!c) askStar(RT);
    process.exit(c);
  };
  if (watch)
    import('./watch.mjs')
      .then(w => w.main(a))
      .then(c => {
        if (c !== null) process.exit(c);
      });
  else if (!a.length) {
    console.error(
      'Usage: node draw.mjs <drawing.mjs | chart.mmd> [--out dir] [--quick] [--turn] [--watch] [--theme light|dark|both] [--compare ref.png] [--crop x,y,w,h] [--set name=number,...]',
    );
    process.exit(2);
  } else if (look)
    import('./quick.mjs')
      .then(async Q => {
        claim(RT);
        const small = Q.can(a);
        if (small ? !installedSmall(RT) : !installed(RT))
          await install(RT, small).catch(e => {
            if (!installed(RT)) throw e;
          }); // offline with only an older full setup: the browser still draws it
        if (Q.able(RT, a)) return Q.quick(RT, a, { out, theme, set, paper });
        console.log(
          '  TIP --quick needs Node 22.15 and a fresh setup (doctor --fix), so this was drawn the usual way.',
        );
        return draw(a, { out, theme, set });
      })
      .then(finish, e => {
        const p = whatWent(e, a[0]);
        console.log(`ERROR ${where(a[0], p.line)}  ${p.msg}`);
        if (process.env.DEBUG) console.error(e);
        process.exit(1);
      });
  else draw(a, { out, theme, turn, compare, crop, set, checkOnly }).then(finish); // not awaited here: build.mjs needs this file to have finished loading
}
