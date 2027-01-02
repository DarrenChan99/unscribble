// draw --quick: a look at a drawing without starting a browser. The engine's own painter makes the picture and resvg, a renderer in Rust, turns it into a PNG.
// It writes only the small .view.png, and runs the layout check. The .excalidraw, .svg and full PNG still come from `draw`.
import fs from 'node:fs';
import path from 'node:path';
import module, { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { put } from './put.mjs';
import { measure, wrap } from './kit.mjs';
import { check } from './check.mjs';
const VIEW = 800,
  PAD = 24,
  NAMES = { 5: 'Excalifont', 6: 'Nunito', 8: 'ComicShanns' };
/** Excalidraw's fonts, unpacked once: resvg reads .ttf and these are .woff2. They come with this package, so --quick doesn't download all of Excalidraw for them. */
export async function fonts(RT, req) {
  const dir = path.join(RT, 'ttf');
  if (fs.existsSync(dir)) return dir;
  const from = fileURLToPath(new URL('fonts', import.meta.url)),
    tmp = `${dir}-${process.pid}`,
    { decompress } = req('wawoff2');
  fs.mkdirSync(tmp);
  for (const n of Object.values(NAMES))
    for (const f of fs.readdirSync(path.join(from, n)))
      if (f.endsWith('.woff2'))
        fs.writeFileSync(
          path.join(tmp, `${n}-${f.slice(0, -6)}.ttf`),
          await decompress(fs.readFileSync(path.join(from, n, f))),
        );
  try {
    fs.renameSync(tmp, dir);
  } catch {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return dir; // another drawing may have got there first
}
const size = (t, z) => ({ width: measure(t, z), height: t.split('\n').length * z * 1.25 });
/** Break a label to fit its shape or arrow, and stretch the shape around it, by Excalidraw's rules. */
const fit = e => {
  if (!e.label?.text) return e;
  const z = e.label.fontSize || 20,
    k = e.type === 'diamond' ? 2 : e.type === 'ellipse' ? Math.SQRT2 : 1,
    xs = e.points?.map(p => p[0]);
  const text = wrap(
      e.label.text,
      xs ? Math.max(0.7 * (Math.max(...xs) - Math.min(...xs)), z * 11) : e.width / k - 10,
      z,
    ),
    q = size(text, z),
    label = { ...e.label, text };
  return xs
    ? { ...e, label }
    : { ...e, label, width: Math.max(e.width, k * (q.width + 10)), height: Math.max(e.height, k * (q.height + 10)) };
};
/** The elements as Excalidraw would finish them, near enough for the layout check: words get a size, and a label becomes words of its own. */
function finished(els) {
  const out = [];
  for (const e of els) {
    const { label, _align, _bind, ...x } = e;
    if (e.type === 'text') {
      const q = size(e.text, e.fontSize);
      out.push({ ...x, ...q, x: _align === 'center' ? e.x - q.width / 2 : _align === 'right' ? e.x - q.width : e.x });
      continue;
    }
    out.push({
      ...x,
      ...(_bind ? { startBinding: { elementId: _bind[0] }, endBinding: { elementId: _bind[1] } } : {}),
    });
    if (label?.text) {
      const z = label.fontSize || 20,
        q = size(label.text, z),
        P = e.points,
        n = P?.length,
        mid = !P
          ? [e.width / 2, e.height / 2]
          : n % 2
            ? P[n >> 1]
            : [0, 1].map(k => (P[n / 2 - 1][k] + P[n / 2][k]) / 2);
      out.push({
        type: 'text',
        id: `${e.id}-words`,
        containerId: e.id,
        text: label.text,
        fontSize: z,
        strokeColor: label.strokeColor || e.strokeColor,
        ...q,
        x: e.x + mid[0] - q.width / 2,
        y: e.y + mid[1] - q.height / 2,
      });
    }
  }
  return out;
}
/** Can this computer do it? If not, the caller draws the usual way. */
export const can = files => !!module.registerHooks && files.every(f => !f.endsWith('.mmd')),
  able = (RT, files) =>
    can(files) &&
    ['@resvg/resvg-js', 'wawoff2'].every(p => fs.existsSync(path.join(RT, 'node_modules', p, 'package.json')));
export async function quick(RT, files, { out, theme, set, paper } = {}) {
  const base = path.join(RT, 'x.js'),
    req = createRequire(base),
    near = p => path.relative(process.cwd(), p) || p;
  module.registerHooks({
    resolve(s, c, next) {
      try {
        return next(s, c);
      } catch (e) {
        if (/^[./]|:/.test(s)) throw e;
        return next(s, { ...c, parentURL: pathToFileURL(base).href });
      }
    },
  }); // the painter's one package lives with the other downloads
  const [{ Kit }, { drawing }, { valuesOf }, { TEX, tex }, { opened }] = await Promise.all(
      ['kit', 'paint', 'live', 'stage', 'edits'].map(n => import(`./${n}.mjs`)),
    ),
    { Resvg } = req('@resvg/resvg-js');
  // Formulas are kept between drawings, because loading MathJax takes longer than most drawings. A formula never changes shape, so its source is the whole key.
  const memo = path.join(RT, 'tex.json');
  let known = {},
    fresh = false;
  try {
    known = JSON.parse(fs.readFileSync(memo, 'utf8'));
  } catch {}
  let compileTex;
  const need = src => {
    if (known[src]) return known[src];
    if (!compileTex) throw Object.assign(Error('tex'), { need: src });
    fresh = true;
    return (known[src] = compileTex(src));
  };
  TEX.compile = need;
  const fontDirs = [await fonts(RT, req)],
    { compile } = await import('./draw.mjs');
  let bad = 0;
  for (const f of files) {
    if (paper) theme = 'light';
    const { fn, vars } = opened(await import(pathToFileURL(path.resolve(f)))),
      v = { ...valuesOf(vars), ...set },
      go = async () => {
        const d = new Kit(theme);
        d.texSize = (t, z) => {
          const m = tex(t);
          return { w: m.w * z, h: m.h * z };
        };
        await fn(d, v);
        const els = d.shown().map(fit);
        return [d, drawing(els, d.meta.theme)];
      };
    let r;
    try {
      r = await go();
    } catch (e) {
      if (!e.need) throw e;
      ({ compileTex } = await import('./build.mjs'));
      r = await go();
    }
    const [d, body] = r;
    const pic = new Resvg(
        `<svg xmlns="http://www.w3.org/2000/svg" font-family="Excalifont" width="4000" height="4000">${body}</svg>`,
        {
          background: d.c.bg,
          font: { fontDirs, loadSystemFonts: false, defaultFontFamily: 'Excalifont' },
          fitTo: { mode: 'width', value: VIEW },
        },
      ),
      b = pic.getBBox();
    b.x -= PAD;
    b.y -= PAD;
    b.width += 2 * PAD;
    b.height += 2 * PAD;
    pic.cropByBBox(b);
    const dir = out || path.dirname(f),
      o = path.join(dir, path.basename(f).replace(/\.m?js$/, '') + (paper ? '.paper.png' : '.view.png'));
    fs.mkdirSync(dir, { recursive: true });
    const onPaper = async () => {
      // ink with grain in it, on cream paper with a faint grid
      const { still } = await import('./paper.mjs'),
        m = 40,
        W = Math.ceil(b.width + 2 * m),
        H = Math.ceil(b.height + 2 * m),
        k = 2,
        w = W * k,
        h = H * k,
        layer = svg =>
          new Resvg(
            `<svg xmlns="http://www.w3.org/2000/svg" font-family="Excalifont" width="${W}" height="${H}">${svg}</svg>`,
            {
              font: { fontDirs, loadSystemFonts: false, defaultFontFamily: 'Excalifont' },
              fitTo: { mode: 'width', value: w },
            },
          ).render().pixels,
        lines = (n, at) => Array.from({ length: Math.ceil(n / 40) }, (_, i) => at(i * 40 + 20)).join('');
      return still(
        [
          layer(`<path stroke="#efe6d2" d="${lines(W, x => `M${x} 0V${H}`)}${lines(H, y => `M0 ${y}H${W}`)}"/>`),
          layer(`<g transform="translate(${m - b.x} ${m - b.y})">${body}</g>`),
        ],
        w,
        h,
        1 / k,
      );
    };
    const kept = put(o, paper ? await onPaper() : pic.render().asPng());
    const sized = d.shown().map(e => {
        if (e.type !== 'math') return e;
        const m = d.texSize(e.tex, e.size);
        return { ...e, type: 'image', x: e.center ? e.x - m.w / 2 : e.x, width: m.w, height: m.h };
      }),
      P = check(finished(compile({ shown: () => sized, pen: d.pen }).els.map(fit)), d.by, { ...d.meta, bg: d.c.bg });
    bad += P.length;
    console.log(
      `${P.length ? 'FAIL' : 'PASS'} ${f} -> look at ${near(o)}   ${paper ? 'ready to post. Draw without --paper for the files you can edit' : 'when it is right, draw without --quick for the files'}`,
    );
    P.slice(0, 12).forEach(p => console.log(`  [${p.rule}] ${p.msg}`));
    [...new Set(d.meta.tips || [])].slice(0, 6).forEach(t => console.log(`  TIP ${t}`));
    if (kept) console.log(`  KEPT ${near(kept)}: that file was changed by hand, or was here before.`);
  }
  if (fresh)
    try {
      fs.writeFileSync(memo, JSON.stringify(Object.fromEntries(Object.entries(known).slice(-300))));
    } catch {}
  return bad ? 1 : 0;
}
