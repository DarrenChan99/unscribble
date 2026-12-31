#!/usr/bin/env node
// watch.mjs <drawing.mjs> [--no-open] [--stop]   A local page that redraws each time the file is saved, sketching in what changed.
// From a terminal it runs until Ctrl-C. From an agent it answers at once and goes on by itself: it ends when the page is closed, or 20 minutes after the last save.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { ready, RT, lastDraw, whatWent } from './draw.mjs';
import { facts, bundle, shell, data } from './turn.mjs';
import { TEX } from './stage.mjs';
import { fileUrls, local, owned } from './setup.mjs';
import { plain, where } from './plain.mjs';
const me = fileURLToPath(import.meta.url),
  here = path.dirname(me),
  DIR = path.join(RT, 'watching'),
  MIN = 60e3,
  spot = file =>
    path.join(DIR, crypto.createHash('sha1').update(path.resolve(file)).digest('hex').slice(0, 12) + '.json');
const ask = (w, what) =>
    new Promise(ok => {
      const r = http.request(
        {
          method: what === 'stop' ? 'POST' : 'GET',
          host: '127.0.0.1',
          port: w.port,
          path: `/${what}?key=${w.key}`,
          timeout: 1500,
        },
        q => {
          q.resume();
          ok(q.statusCode === 200);
        },
      );
      r.on('error', () => ok(false));
      r.on('timeout', () => {
        r.destroy();
        ok(false);
      });
      r.end();
    }),
  load = f => {
    try {
      return JSON.parse(fs.readFileSync(f, 'utf8'));
    } catch {
      return null;
    }
  };

if (!isMainThread && workerData?.facts) {
  TEX.table = workerData.math;
  try {
    parentPort.postMessage(await facts(workerData.facts));
  } catch (e) {
    parentPort.postMessage({ bad: whatWent(e, workerData.facts) });
  }
}
/** The drawing run once on a thread of its own: it starts clean each time, and one that never ends can be stopped. */
const lookAt = (file, math) =>
  new Promise(ok => {
    const w = new Worker(me, { workerData: { facts: file, math } }),
      end = r => {
        clearTimeout(t);
        w.terminate();
        ok(r);
      },
      t = setTimeout(
        () =>
          end({
            bad: {
              line: 0,
              msg: 'This drawing ran for 15 seconds without finishing. Look for a loop that never ends.',
            },
          }),
        15e3,
      );
    w.once('message', end);
    w.once('error', e => end({ bad: plain(e, file) }));
  });
/** Only the drawing: the page already has the engine, so helpers from kit.mjs come from there. */
async function script(file, n) {
  const kit = {
    name: 'kit',
    setup(b) {
      b.onResolve({ filter: /kit\.mjs$/ }, a =>
        path.resolve(a.resolveDir, local(a.path)) === path.join(here, 'kit.mjs')
          ? { path: 'kit', namespace: 'page' }
          : null,
      );
      b.onLoad({ filter: /.*/, namespace: 'page' }, () => ({ contents: 'module.exports = window.KIT' }));
    },
  };
  const r = await createRequire(path.join(RT, 'x.js'))('esbuild').build({
    stdin: {
      contents: `import * as M from ${JSON.stringify(path.resolve(file))}; window.NEXT(M, ${n});`,
      resolveDir: here,
    },
    bundle: true,
    format: 'iife',
    write: false,
    metafile: true,
    plugins: [kit, fileUrls],
    nodePaths: [path.join(RT, 'node_modules')],
    logLevel: 'silent',
  });
  return {
    js: r.outputFiles[0].text,
    from: Object.keys(r.metafile.inputs)
      .filter(f => !/^(<|page:)/.test(f))
      .map(f => path.resolve(f))
      .filter(f => !f.startsWith(here + path.sep) && !f.includes('node_modules')),
  };
}
async function serve(file, opened) {
  await ready();
  const name = path.basename(file),
    key = crypto.randomBytes(9).toString('hex'),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'watch-')),
    pages = new Set(),
    watched = new Set(),
    page = await bundle(
      `import * as KIT from './kit.mjs'; import { follow } from './watch-page.mjs'; window.KIT = KIT; follow(${JSON.stringify(name)});`,
    );
  let math = {},
    js = '',
    n = 0,
    now = null,
    last = Date.now(),
    alone = Date.now() + 70e3,
    job = 0,
    child = null,
    soon,
    again;
  const tell = m => {
      now = { ...now, ...m };
      for (const p of pages) p.write(`data: ${JSON.stringify(now)}\n\n`);
    },
    stamp = () => {
      try {
        return fs.statSync(file).mtimeMs;
      } catch {
        return 0;
      }
    };
  const end = () => {
    try {
      if (load(spot(file))?.key === key) fs.rmSync(spot(file));
      fs.rmSync(tmp, { recursive: true, force: true });
    } catch {}
    child?.kill();
    process.exit(0);
  };
  /** What the checker says. If someone has just drawn this same version, their answer is used. */
  const check = (mine, tries = 0) => {
    clearTimeout(soon);
    soon = setTimeout(() => {
      if (mine !== job) return;
      const seen = lastDraw(file);
      if (seen?.at === stamp()) return tell({ todo: seen.todo });
      if (tries < 2) return check(mine, tries + 1);
      let text = '';
      child = spawn(
        'nice',
        ['-n', '5', process.execPath, path.join(here, 'draw.mjs'), file, '--out', tmp, '--check-only'],
        { stdio: ['ignore', 'pipe', 'ignore'] },
      );
      const c = child;
      c.stdout.on('data', b => {
        text += b;
      });
      c.on('error', () => {});
      c.on('close', code => {
        if (mine === job && code !== null) tell({ todo: [...text.matchAll(/^  \[[\w-]+\] (.+)$/gm)].map(m => m[1]) });
      });
    }, 1100);
  };
  const go = async () => {
    const mine = ++job;
    child?.kill();
    last = Date.now();
    if (!stamp()) return tell({ state: 'waiting' });
    tell({ state: 'drawing' });
    const f = await lookAt(file, math);
    if (mine !== job) return;
    if (f.bad) return tell({ state: 'error', say: f.bad.msg, line: f.bad.line });
    try {
      const r = await script(file, n + 1);
      if (mine !== job) return;
      math = f.math;
      js = `${data(f)};\n${r.js}`;
      n++;
      r.from.forEach(look);
      tell({ state: 'drawn', n, todo: null, title: f.title });
      check(mine);
    } catch (e) {
      const p = plain(e, file);
      tell({ state: 'error', say: p.msg, line: p.line });
    }
  };
  const look = f => {
    if (watched.has(f)) return;
    watched.add(f);
    fs.watchFile(f, { interval: 200 }, (a, b) => {
      if (a.mtimeMs !== b.mtimeMs) {
        clearTimeout(again);
        again = setTimeout(go, 60);
      }
    });
  };
  const srv = http.createServer((q, r) => {
    const u = new URL(q.url, 'http://x'),
      port = srv.address().port,
      say = (type, body) => {
        r.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
        r.end(body);
      };
    const H = [`127.0.0.1:${port}`, `localhost:${port}`],
      from = q.headers.origin;
    if (
      !H.includes(q.headers.host) ||
      (from && !H.some(h => from === 'http://' + h)) ||
      u.searchParams.get('key') !== key
    ) {
      r.writeHead(403);
      return r.end();
    } // only the page this printed
    if (u.pathname === '/')
      return say(
        'text/html',
        shell(name, [page.replace(/<\/script/gi, '<\\/script')], {
          csp: " 'self'; connect-src 'self'",
          more: '<div id="now" role="status"><i></i><p></p></div>',
        }),
      );
    if (u.pathname === '/drawing.js') return say('text/javascript', js);
    if (u.pathname === '/ping') return say('text/plain', 'ok');
    if (u.pathname === '/stop' && q.method === 'POST') {
      say('text/plain', 'ok');
      return setTimeout(end, 50);
    }
    if (u.pathname === '/events') {
      r.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store' });
      pages.add(r);
      if (now) r.write(`data: ${JSON.stringify(now)}\n\n`);
      q.on('close', () => {
        pages.delete(r);
        alone = Date.now() + 12e3;
      });
      return;
    }
    r.writeHead(404);
    r.end();
  });
  await new Promise((ok, no) => {
    srv.once('error', no);
    srv.listen(0, '127.0.0.1', ok);
  });
  fs.mkdirSync(DIR, { recursive: true });
  const w = { file: path.resolve(file), port: srv.address().port, key, pid: process.pid };
  fs.writeFileSync(spot(file), JSON.stringify(w), { mode: 0o600 });
  for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, end);
  setInterval(() => {
    if ((!pages.size && Date.now() > alone) || Date.now() - last > 20 * MIN) end();
  }, 2000);
  look(path.resolve(file));
  go();
  opened(w);
}
const urlOf = w => `http://127.0.0.1:${w.port}/?key=${w.key}`;
function show(url) {
  if (process.env.CI || process.env.SSH_CONNECTION) return;
  const [c, ...a] = { darwin: ['open', url], win32: ['cmd', '/c', 'start', '', url.replace(/&/g, '^&')] }[
    process.platform
  ] || ['xdg-open', url];
  const p = spawn(c, a, { stdio: 'ignore', detached: true });
  p.on('error', () => {});
  p.unref();
}
export async function main(a) {
  const has = k => {
      const i = a.indexOf(k);
      return i >= 0 && !!a.splice(i, 1);
    },
    quiet = has('--no-open'),
    stop = has('--stop'),
    served = has('--serve'),
    file = a[0],
    open = w => {
      if (!quiet) show(urlOf(w));
    };
  if (stop) {
    const all = !owned(RT)
      ? []
      : file
        ? [spot(file)]
        : fs.existsSync(DIR)
          ? fs.readdirSync(DIR).map(f => path.join(DIR, f))
          : [];
    let n = 0;
    for (const f of all) {
      const w = load(f);
      if (!w) continue;
      if (await ask(w, 'stop')) n++;
      else fs.rmSync(f, { force: true });
    }
    console.log(n ? `Stopped watching ${n === 1 ? 'one drawing' : n + ' drawings'}.` : 'Nothing is being watched.');
    return 0;
  }
  if (!file || /\.mmd$/.test(file)) {
    console.error(
      file
        ? 'watch follows .mjs drawings. A .mmd chart is quick to draw again with draw.'
        : 'Usage: watch <drawing.mjs> [--no-open]   or   watch --stop',
    );
    return 2;
  }
  if (served) {
    await serve(file, w => process.stdout.write(JSON.stringify(w) + '\n'));
    return null;
  }
  const old = load(spot(file));
  if (old && (await ask(old, 'ping'))) {
    console.log(`WATCH ${urlOf(old)}  already open, and it redraws on every save`);
    return 0;
  }
  if (process.stdout.isTTY) {
    await serve(file, w => {
      console.log(`Watching ${file}\n  ${urlOf(w)}\n  It redraws on every save. Press Ctrl-C to stop.`);
      open(w);
    });
    return null;
  }
  const c = spawn(process.execPath, [me, file, '--serve'], { detached: true, stdio: ['ignore', 'pipe', 'pipe'] });
  let err = '';
  c.stderr.on('data', b => {
    err += b;
  });
  const w = await new Promise(ok => {
    let s = '';
    c.stdout.on('data', b => {
      s += b;
      if (s.includes('\n')) ok(JSON.parse(s));
    });
    c.on('close', () => ok(null));
  });
  if (!w) {
    console.error(
      /EPERM|EACCES/.test(err)
        ? 'Could not open a local page: this sandbox does not allow listening on a port. Draw without watch.'
        : `Could not start watching. ${err.trim().split('\n').at(-1) || ''}`,
    );
    return 1;
  }
  c.stdout.destroy();
  c.stderr.destroy();
  c.unref();
  console.log(`WATCH ${urlOf(w)}  redraws on every save, and closes by itself`);
  open(w);
  return 0;
}
if (isMainThread && process.argv[1] && fs.realpathSync(process.argv[1]) === me)
  main(process.argv.slice(2)).then(c => {
    if (c !== null) process.exit(c);
  });
