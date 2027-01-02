#!/usr/bin/env node
// build.mjs <lesson.mjs> [--out dir] [--stills] [--film] [--look]
//   always    <out>/<name>.html, one file that works offline
//   --stills  key frames and the one-page summary as .excalidraw, .svg and .png, run through the excalidraw checker
//   --film    <out>/<name>.mp4 (--theme dark for a dark one)
//   --look    contact sheets of every stop, light and dark, 900 and 1280 wide, to check by eye
//   --at a=0,45  adds the last scene with its slider at those values
import { put } from './put.mjs';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { fileUrls } from './setup.mjs';
import { spawn, execFileSync } from 'node:child_process';
import { render, mathSvg, ready, RT, launch } from './draw.mjs';
import { TEX, tex } from './stage.mjs';
import { scenesOf, expand, fair } from './lesson.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  req = createRequire(path.join(RT, 'x.js'));

/** MathJax's nested groups, flattened to [path, x, y, scale, color name]. Sizes are for a font size of 1. */
export function compileTex(src) {
  const s = mathSvg(src),
    [vx, vy, vw, vh] = s
      .match(/viewBox="([^"]+)"/)[1]
      .split(' ')
      .map(Number),
    k = (parseFloat(s.match(/width="([\d.]+)ex/)[1]) * 0.46) / vw,
    r = (n, d = 4) => +n.toFixed(d),
    stack = [],
    g = [];
  let at = { x: 0, y: 0, s: 1, c: '' };
  if ((s.match(/<svg/g) || []).length > 1)
    throw Error(`${src}: brackets that stretch this far can't be drawn on. Use k.matrix, or \\bigl( and \\bigr).`);
  for (const [, close, tag, attrs, self] of s.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
    if (tag === 'svg') continue;
    if (close) {
      if (tag === 'g') at = stack.pop();
      continue;
    }
    const a = n => attrs.match(new RegExp(`(?:^|\\s)${n}="([^"]*)"`))?.[1],
      t = a('transform') || '',
      [, tx = 0, ty = 0] = t.match(/translate\(([-\d.]+)[ ,]+([-\d.]+)\)/) || [],
      sc = t.includes('scale(1,-1)') ? 1 : +(t.match(/scale\(([-\d.]+)\)/)?.[1] || 1),
      n = { x: at.x + tx * at.s, y: at.y + ty * at.s, s: at.s * sc, c: a('class')?.trim() || at.c };
    if (tag === 'g') {
      if (!self) {
        stack.push(at);
        at = n;
      }
      continue;
    }
    const d =
      tag === 'path'
        ? a('d')
        : tag === 'rect'
          ? (([x, y, w, h]) => `M${x} ${y}H${x + w}V${y + h}H${x}Z`)(['x', 'y', 'width', 'height'].map(q => +a(q) || 0))
          : null;
    if (d) g.push([d, r((n.x - vx) * k), r((-n.y - vy) * k), +(n.s * k).toPrecision(5), n.c]);
  }
  return { w: r(vw * k), h: r(vh * k), b: r(-vy * k), g };
}
/** Run every scene through its whole length, so every equation a page could ask for is in the file. */
export function collect(lesson) {
  TEX.compile = compileTex;
  const scenes = scenesOf(lesson);
  [...'0123456789-.'].forEach(tex);
  const text = s => {
      for (const m of String(s).matchAll(/\$([^$]+)\$/g)) tex(m[1]);
    },
    walk = o => {
      for (const v of Object.values(o || {})) typeof v === 'string' ? text(v) : typeof v === 'object' && walk(v);
    };
  for (const s of scenes) {
    const picks = s.asks.filter(a => a.options);
    for (const held of [{}, ...picks.flatMap(a => a.options.map((_, i) => ({ [a.id]: { [a.id]: i } })))]) {
      for (let t = 0; t <= s.dur; t += 0.2)
        s.frame(t, held).parts.forEach(p => p.els.forEach(e => e.type === 'math' && tex(e.tex)));
      for (const st of s.steps) text(typeof st.text === 'function' ? st.text(s.vals(st.t0, held)) : st.text || '');
    }
    s.asks.forEach(walk);
  }
  return scenes;
}
/** A moment as plain kit elements, so it can be saved as a real Excalidraw drawing. */
function freeze(d, frame) {
  for (const p of frame.parts) {
    const [px, py] = p.pivot,
      r = (p.rot * Math.PI) / 180,
      at = (x, y) => {
        const a = (x - px) * p.scale,
          b = (y - py) * p.scale;
        return [px + p.dx + a * Math.cos(r) - b * Math.sin(r), py + p.dy + a * Math.sin(r) + b * Math.cos(r)];
      },
      moved = p.dx || p.dy || p.rot || p.scale !== 1,
      id = n => `${p.name}-${n}`;
    for (const { groupIds, ...e } of p.els) {
      const n = {
        ...e,
        id: id(e.id),
        ...(e.from ? { from: id(e.from), to: id(e.to) } : {}),
        ...(e.on ? { on: e.on.map(id) } : {}),
        opacity: Math.round((e.opacity ?? 100) * p.alpha),
      };
      if (moved && e.points) n.points = e.points.map(q => at(...q));
      else if (moved && e.type !== 'text' && e.type !== 'math') {
        const w = e.width * p.scale,
          h = e.height * p.scale,
          [cx, cy] = at(e.x + e.width / 2, e.y + e.height / 2);
        Object.assign(n, { x: cx - w / 2, y: cy - h / 2, width: w, height: h, angle: r });
      } else if (moved) {
        const h = e.type === 'text' ? e.fontSize * 1.25 * e.text.split('\n').length : tex(e.tex).h * e.size,
          [cx, cy] = at(e.x, e.y + h / 2);
        Object.assign(n, {
          x: cx,
          y: cy - (h * p.scale) / 2,
          ...(e.type === 'text' ? { fontSize: e.fontSize * p.scale, angle: r } : { size: e.size * p.scale }),
        });
      }
      d.group(p.name, () => d.add(n));
    }
  }
}
const safe = s => s.replace(/<(\/script|!--)/gi, '\\x3C$1');
/** One file that works offline: nothing in it may load anything. */
function shell(title, css, body) {
  const dir = path.join(RT, 'node_modules/@excalidraw/excalidraw/dist/prod/fonts/Excalifont'),
    font = fs
      .readdirSync(dir)
      .map(f => fs.readFileSync(path.join(dir, f)))
      .sort((a, b) => b.length - a.length)[0];
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; font-src data:"><title>${title.replace(/[&<]/g, c => (c === '&' ? '&amp;' : '&lt;'))}</title><style>@font-face{font-family:Excalifont;font-display:block;src:url(data:font/woff2;base64,${font.toString('base64')})}${fs.readFileSync(path.join(here, css), 'utf8')}</style></head><body>${body}</body></html>`;
}
async function page(file, out) {
  await ready();
  const js = await req('esbuild').build({
    stdin: {
      contents: `import L from ${JSON.stringify(path.resolve(file))}; import { TEX } from './stage.mjs'; import { start } from './player.mjs'; import { expand } from './lesson.mjs'; TEX.table = window.LESSON_TEX; start(expand(L));`,
      resolveDir: here,
    },
    bundle: true,
    minify: true,
    format: 'iife',
    write: false,
    plugins: [fileUrls],
    nodePaths: [path.join(RT, 'node_modules')],
    logLevel: 'error',
  });
  const lesson = expand((await import(pathToFileURL(path.resolve(file)))).default),
    scenes = collect(lesson);
  fs.mkdirSync(out, { recursive: true });
  const to = path.join(out, path.basename(file).replace(/\.m?js$/, '') + '.html');
  const kept = put(
    to,
    shell(
      lesson.title,
      'page.css',
      `<script>window.LESSON_TEX=${safe(JSON.stringify(TEX.table))}</script><script>${safe(js.outputFiles[0].text)}</script>`,
    ),
  );
  if (kept) console.log(`  KEPT ${kept}: that page was changed by hand, or was here before.`);
  lesson.warn = [...(lesson.warn || []), ...fair(lesson, scenes)];
  for (const s of scenes) s.space?.warn.forEach(w => lesson.warn.push(`3D in ${s.name}: ${w}`));
  return { lesson, scenes, html: to };
}
/** A page of the built lesson that doesn't start by itself. */
export async function open(
  browser,
  html,
  { width = 1280, height = 800, theme = 'light', scale = 1, reduce = false } = {},
) {
  const pg = await browser.newPage({
      viewport: { width, height },
      deviceScaleFactor: scale,
      reducedMotion: reduce ? 'reduce' : 'no-preference',
    }),
    errors = [];
  pg.on('pageerror', e => errors.push(e.message));
  pg.on('console', m => m.type() === 'error' && errors.push(m.text()));
  await pg.addInitScript(t => {
    window.lessonTheme = t;
    window.lessonHold = true;
  }, theme);
  await pg.goto(pathToFileURL(html).href);
  await pg.waitForFunction(() => 'ready' in document.documentElement.dataset);
  pg.errors = errors;
  return pg;
}
export { launch };

async function film(br, html, theme) {
  const to = html.replace(/\.html$/, theme === 'dark' ? '-dark.mp4' : '.mp4'),
    fps = 24,
    page = async () => {
      const pg = await open(br, html, { width: 1280, height: 720, theme, scale: 1.5 });
      pg.dur = await pg.evaluate(() => (window.movie = lesson.film(['scene'])).dur);
      return pg;
    };
  // several pages film at once, each a second at a time, and the frames go to ffmpeg in order
  const pages = await Promise.all(
      Array.from({ length: Math.max(1, Math.min(4, os.availableParallelism() - 1)) }, page),
    ),
    N = Math.ceil(pages[0].dur * fps),
    run = fps,
    K = Math.ceil(N / run),
    ahead = pages.length * 3;
  const ff = spawn(
      'nice',
      [
        '-n',
        '10',
        'ffmpeg',
        '-y',
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-c:v',
        'mjpeg',
        '-i',
        '-',
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-preset',
        'medium',
        '-crf',
        '20',
        '-pix_fmt',
        'yuv420p',
        '-movflags',
        '+faststart',
        to,
      ],
      { stdio: ['pipe', 'inherit', 'inherit'] },
    ),
    closed = new Promise((ok, no) => ff.on('close', c => (c ? no(Error('ffmpeg ' + c)) : ok())));
  const parts = Array.from({ length: K }, () => {
    let done, fail;
    const p = new Promise((a, b) => {
      done = a;
      fail = b;
    });
    p.catch(() => {});
    return { p, done, fail };
  });
  let next = 0,
    wrote = 0,
    wake = [];
  const shoot = async pg => {
    let old, shot;
    while (next < K) {
      const k = next++;
      while (k > wrote + ahead) await new Promise(r => wake.push(r));
      const out = [];
      try {
        for (let i = k * run; i < Math.min(N, (k + 1) * run); i++) {
          const state = await pg.evaluate(t => {
            const s = movie.seek(t);
            return (
              s.split('|')[0] + document.querySelector('#stage').innerHTML + document.querySelector('#desk').innerHTML
            );
          }, i / fps);
          if (state !== old) {
            shot = await pg.screenshot({ type: 'jpeg', quality: 94 });
            old = state;
          }
          out.push(shot);
        }
        parts[k].done(out);
      } catch (e) {
        parts[k].fail(e);
        throw e;
      }
    }
  };
  const crew = Promise.all(pages.map(shoot));
  crew.catch(() => {});
  for (; wrote < K; wrote++, wake.splice(0).forEach(r => r())) {
    for (const s of await parts[wrote].p) if (!ff.stdin.write(s)) await new Promise(r => ff.stdin.once('drain', r));
    parts[wrote].p = null;
    if (wrote % 20 === 0) console.log(`  film ${Math.round((wrote / K) * 100)}%`);
  }
  await crew;
  ff.stdin.end();
  await closed;
  await Promise.all(pages.map(p => p.close()));
  return `${to} (${Math.round(pages[0].dur)} s)`;
}
/** Every stop of every scene in one picture per 12 stops. */
async function look(br, html, out, at) {
  fs.mkdirSync(out, { recursive: true });
  const bad = [];
  fs.readdirSync(out)
    .filter(f => /^sheet-(light|dark)-\d+\.png$/.test(f))
    .forEach(f => fs.rmSync(path.join(out, f)));
  await Promise.all(
    [
      ['light', 1280, 800],
      ['dark', 900, 700],
      ['light', 390, 844],
    ].map(async ([theme, width, height]) => {
      const phone = width < 640; // the phone is only checked, not pictured
      const pg = await open(br, html, { width, height, theme }),
        stops = await pg.evaluate(() => lesson.player.stops),
        names = [];
      for (const [i, t] of stops.entries()) {
        const f = path.join(out, `${theme}-${String(i).padStart(3, '0')}.png`),
          r = await pg.evaluate(t => {
            const L = lesson,
              p = L.player;
            p.seek(t);
            L.render();
            const d = document.querySelector('#desk'),
              out =
                [...d.querySelectorAll('*')].some(e => e.scrollWidth > e.clientWidth + 3 && e.clientWidth) ||
                d.scrollHeight > d.clientHeight + 2;
            const w = document.querySelector('#wall').getBoundingClientRect(),
              v = p.where()[0],
              cut = [...document.querySelectorAll('#stage text')]
                .filter(e => {
                  const b = e.getBoundingClientRect();
                  return b.left < w.left - 1 || b.right > w.right + 1 || b.top < w.top - 1 || b.bottom > w.bottom + 1;
                })
                .map(e => e.textContent);
            return { name: L.scenes[v].name, out, cut };
          }, t);
        if (r.out) bad.push(`${theme} ${width}: the desk is too full at stop ${i} (${r.name})`);
        if (r.cut.length) bad.push(`${theme} ${width}: cut off at stop ${i} (${r.name}): ${r.cut.join(' / ')}`);
        if (phone) continue;
        await pg.screenshot({ path: f });
        names.push(f);
      }
      for (const [k, n] of (!phone && at) || []) {
        const f = path.join(out, `${theme}-${String(names.length).padStart(3, '0')}.png`),
          ok = await pg.evaluate(
            ([k, n]) => {
              const L = lesson,
                p = L.player,
                main = L.scenes.findLastIndex(s => !s.def.kind);
              p.seek(p.starts[main] + L.scenes[main].stops.at(-1));
              if (!p.pending()) return false;
              p.hold({ [k]: n });
              L.render();
              const at = p.pending().q.sliders?.findIndex(q => q.of === k) ?? -1,
                R = document.querySelectorAll('#desk input[type=range]')[at];
              if (R) {
                R.value = n;
                R.dispatchEvent(new Event('input'));
              }
              return true;
            },
            [k, n],
          );
        if (!ok) {
          bad.push('--at needs a play slider');
          break;
        }
        await pg.screenshot({ path: f });
        names.push(f);
      }
      bad.push(...pg.errors);
      await pg.close();
      for (let i = 0; i < names.length; i += 12)
        execFileSync('ffmpeg', [
          '-y',
          '-v',
          'error',
          '-start_number',
          String(i),
          '-i',
          path.join(out, `${theme}-%03d.png`),
          '-frames:v',
          '1',
          '-vf',
          `scale=620:-1,tile=3x${Math.ceil(Math.min(12, names.length - i) / 3)}:padding=6:color=gray`,
          path.join(out, `sheet-${theme}-${String(i / 12).padStart(2, '0')}.png`),
        ]);
      names.forEach(f => fs.rmSync(f));
    }),
  );
  return [...new Set(bad)];
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2),
    has = k => {
      const i = a.indexOf(k);
      return i >= 0 && !!a.splice(i, 1);
    },
    opt = k => {
      const i = a.indexOf(k);
      return i < 0 ? undefined : a.splice(i, 2)[1];
    },
    out = opt('--out'),
    theme = opt('--theme') || 'light',
    at = opt('--at')
      ?.split(/,(?=\w+=)/)
      .flatMap(q => {
        const [k, v] = q.split('=');
        return v.split(',').map(n => [k, +n]);
      }),
    F = has('--film'),
    S = has('--stills'),
    K = has('--look') || !!at,
    file = a[0];
  if (!file) {
    console.error(
      'Usage: node build.mjs <lesson.mjs> [--out dir] [--stills] [--film] [--look] [--at slider=0,45,90] [--theme dark]',
    );
    process.exit(2);
  }
  const dir = out || path.join(path.dirname(file), path.basename(file).replace(/\.m?js$/, '')),
    { lesson, scenes, html } = await page(file, dir);
  console.log(
    `page    ${html}  ${Math.round(fs.statSync(html).size / 1024)} KB, ${Math.round(scenes.reduce((s, x) => s + x.dur, 0))} s`,
  );
  let bad = 0;
  lesson.warn?.forEach(w => {
    bad++;
    console.log('CHECK   ' + w);
  });
  if (F || S || K) {
    const br = await launch();
    process.once('SIGINT', () => br.close().finally(() => process.exit(1)));
    try {
      if (S)
        for (const s of scenes.filter(s => !s.def.kind))
          for (const th of s.name === 'summary' ? ['light', 'dark'] : [theme]) {
            // the last stop of each scene, with the learner's part done the way the demo does it
            const held = Object.fromEntries(
                s.asks.map(q => [q.id, q.demo || (q.options ? { [q.id]: q.options.findIndex(o => o.ok) } : {})]),
              ),
              fr = s.frame(s.stops.at(-1), held, th),
              r = await render(
                s.name === 'summary'
                  ? lesson.summary
                  : d => {
                      d.setup({ message: lesson.title, rules: { maxColors: 12, ...s.def.rules } });
                      freeze(d, fr);
                    },
                {
                  out: path.join(dir, 'stills'),
                  name: s.name + (th === 'dark' ? '-dark' : ''),
                  theme: th,
                  browser: br,
                },
              );
            bad += r.problems.length;
            console.log(`${r.problems.length ? 'CHECK ' : 'still '}  ${r.file}.png`);
            r.problems.forEach(p => console.log(`  [${p.rule}] ${p.msg}`));
          }
      if (K) {
        const b = await look(br, html, path.join(dir, 'look'), at);
        bad += b.length;
        b.forEach(x => console.log('CHECK   ' + x));
        console.log(`look    ${path.join(dir, 'look')}/sheet-*.png`);
      }
      if (F) console.log('film    ' + (await film(br, html, theme)));
    } finally {
      await br.close();
    }
  }
  process.exit(bad ? 1 : 0);
}
