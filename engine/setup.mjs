// The first run: get Excalidraw and a small browser, once, and say how it is going. Also `doctor`, which says what is missing and how to fix it.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const BROWSER = { playwright: '^1.49.0' },
  DEPS = {
    ...BROWSER,
    '@excalidraw/excalidraw': '0.18.0',
    '@excalidraw/mermaid-to-excalidraw': '3.6.0',
    '@resvg/resvg-js': '2.6.2',
    esbuild: '^0.25.0',
    'mathjax-full': '3.2.2',
    react: '18.3.1',
    'react-dom': '18.3.1',
    wawoff2: '2.0.1',
  };
const SMALL = {
  '@resvg/resvg-js': DEPS['@resvg/resvg-js'],
  'mathjax-full': DEPS['mathjax-full'],
  roughjs: '4.6.4',
  wawoff2: DEPS.wawoff2,
}; // all that --quick needs
const has = (RT, p) => fs.existsSync(path.join(RT, 'node_modules', p, 'package.json')),
  lock = RT => path.join(RT, 'installing'),
  wait = ms => new Promise(ok => setTimeout(ok, ms));
/** A copied example on Windows imports the engine by its file: address, which esbuild can't read by itself. */
export const local = p => (p.startsWith('file:') ? fileURLToPath(p) : p);
export const fileUrls = {
  name: 'file-urls',
  setup: b => b.onResolve({ filter: /^file:/ }, a => ({ path: local(a.path) })),
};
/** Everything npm brings is there, and no install stopped halfway. */
export const installed = RT =>
  !fs.existsSync(lock(RT)) && has(RT, '@excalidraw/excalidraw') && has(RT, '@excalidraw/mermaid-to-excalidraw');
/** Enough for --quick, with or without the rest. */
export const installedSmall = RT => !fs.existsSync(lock(RT)) && Object.keys(SMALL).every(p => has(RT, p));
const OURS = 'OURS.txt',
  named = RT => {
    try {
      return JSON.parse(fs.readFileSync(path.join(RT, 'package.json'), 'utf8')).name === 'excalidraw-skill-runtime';
    } catch {
      return false;
    }
  };
/** We made this folder, so its files are ours to replace and delete. */
export const owned = RT => fs.existsSync(path.join(RT, OURS)) || named(RT);
/** Take a new or empty folder for the downloads. Anything else is somebody's: say so and touch nothing. */
export function claim(RT) {
  if (fs.existsSync(path.join(RT, OURS))) return;
  let there = [];
  try {
    fs.mkdirSync(RT, { recursive: true });
    there = fs.readdirSync(RT).filter(f => f !== '.DS_Store');
  } catch (e) {
    throw Error(npmTrouble(e.code, RT));
  }
  if (there.length && !owned(RT))
    throw Error(
      `${RT} has files in it that are not ours (${there.slice(0, 3).join(', ')}), so nothing was changed. Set EXCALIDRAW_RUNTIME to a new folder of its own, such as ${path.join(RT, 'drawing-runtime')}, or unset it.`,
    );
  try {
    fs.writeFileSync(
      path.join(RT, OURS),
      'Downloads for hand-drawn pictures: Excalidraw and what it needs. Made by a program, and safe to delete.\n',
    );
  } catch (e) {
    throw Error(npmTrouble(e.code, RT));
  }
}
const alive = pid => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
};
/** Run a command and hand its words to `hear`. Resolves to { code, text }. */
const run = (cmd, cwd, hear = () => {}) =>
  new Promise(ok => {
    let text = '';
    const p = spawn(cmd, { cwd, shell: true, stdio: ['ignore', 'pipe', 'pipe'] }),
      on = b => {
        text = (text + b).slice(-6000);
        hear(String(b));
      };
    p.stdout.on('data', on);
    p.stderr.on('data', on);
    p.once('error', e => ok({ code: 1, text: e.message }));
    p.once('close', code => ok({ code, text }));
  });
/** What an npm error means and what to do. */
export function npmTrouble(text, RT) {
  if (/not found|not recognized|ENOENT.*npm/i.test(text) && !/E404/.test(text))
    return 'npm is missing. It comes with Node: install Node from https://nodejs.org, then draw again.';
  if (/ENOTFOUND|EAI_AGAIN|ETIMEDOUT|ECONNREFUSED|ECONNRESET|network/i.test(text))
    return 'The first drawing needs the internet once, and npm could not reach it. If you are behind a proxy or in a sandbox, allow registry.npmjs.org, then draw again.';
  if (/ENOSPC/.test(text)) return 'The disk is full. The first drawing needs about 450 MB.';
  if (/EACCES|EPERM|EROFS/.test(text))
    return `${RT} can't be written to. Set EXCALIDRAW_RUNTIME to a folder that can, then draw again.`;
  return `npm could not install Excalidraw into ${RT}:\n${
    text
      .split('\n')
      .filter(l => /npm (error|ERR)/.test(l))
      .slice(0, 4)
      .join('\n') || text.slice(-300)
  }`;
}
/** small: only what --quick needs, so no Excalidraw and no browser. */
export async function install(RT, small) {
  for (let told; ;)
    try {
      fs.writeFileSync(lock(RT), String(process.pid), { flag: 'wx' });
      break;
    } catch (e) {
      // two drawings at once on a first run: the second waits for the first
      if (e.code !== 'EEXIST') throw Error(npmTrouble(e.code, RT));
      let pid;
      try {
        pid = +fs.readFileSync(lock(RT), 'utf8');
      } catch {
        continue;
      }
      if (pid && !alive(pid)) {
        fs.rmSync(lock(RT), { force: true });
        continue;
      }
      if (!told) console.error('Another drawing is doing the first-run setup. Waiting for it.');
      told = true;
      await wait(500);
      if (small ? installedSmall(RT) : installed(RT)) return;
    }
  const full = has(RT, '@excalidraw/excalidraw'),
    t0 = Date.now(),
    tty = process.stderr.isTTY,
    state = { Excalidraw: 'starting', Browser: 'waiting' };
  let last = '';
  const show = () => {
      if (!tty) return;
      const s = `  ${small ? '' : `Excalidraw: ${state.Excalidraw}   Small browser: ${state.Browser}   `}${Math.round((Date.now() - t0) / 1000)} s`;
      process.stderr.write('\r' + s.padEnd(last.length));
      last = s;
    },
    tick = setInterval(show, 250),
    drop = () => fs.rmSync(lock(RT), { force: true }),
    end = () => process.exit(1);
  process.once('exit', drop);
  process.once('SIGINT', end);
  process.once('SIGTERM', end);
  if (small)
    console.error(
      `${full ? 'Adding what quick pictures need:' : 'First quick picture on this computer: downloading'} about 15 MB. Later ones skip this.`,
    );
  else
    console.error(
      `First drawing on this computer: getting Excalidraw and a small browser (about 450 MB on disk, usually under a minute).\n  They go in ${RT} and Playwright's browser folder. Later drawings skip this.`,
    );
  const npm = async deps => {
    fs.writeFileSync(
      path.join(RT, 'package.json'),
      JSON.stringify({ name: 'excalidraw-skill-runtime', private: true, dependencies: deps }),
    );
    const r = await run('npm install --no-audit --no-fund', RT);
    if (r.code) throw Error(npmTrouble(r.text, RT));
  };
  try {
    if (small) return await npm(full ? { ...DEPS, ...SMALL } : SMALL); // npm removes whatever is not listed, so a full setup lists it all
    state.Excalidraw = 'installing';
    if (!has(RT, 'playwright')) await npm(BROWSER); // the browser's downloader first, so both downloads can run side by side
    let half = 0;
    const get = run(
      `"${process.execPath}" "${path.join(RT, 'node_modules/playwright/cli.js')}" install --only-shell chromium`,
      RT,
      s => {
        const p = s.match(/(\d+)% of/g)?.at(-1);
        if (p) {
          const n = parseInt(p);
          state.Browser = `${n}%`;
          if (!tty && n >= 50 && !half++) console.error('  Browser half downloaded.');
        }
      },
    ).then(r => {
      state.Browser = r.code ? 'not downloaded' : 'ready';
      if (!tty)
        console.error(
          `  Browser ${r.code ? 'could not be downloaded, so one that is already here will be used' : 'ready'}.`,
        );
      return r.code
        ? r
        : run(`"${process.execPath}" -e "require('playwright').chromium.launch().then(b => b.close())"`, RT);
    }); // its very first start takes 2 s while the computer checks it, so do that while npm works
    state.Browser = 'downloading';
    await npm(DEPS);
    state.Excalidraw = 'ready';
    if (!tty) console.error('  Excalidraw ready.');
    let slow;
    await Promise.race([
      get,
      new Promise(ok => {
        slow = setTimeout(ok, 300000);
      }),
    ]);
    clearTimeout(slow);
  } finally {
    clearInterval(tick);
    show();
    if (tty) process.stderr.write('\n');
    drop();
    process.off('exit', drop);
    process.off('SIGINT', end);
    process.off('SIGTERM', end);
  }
  console.error(`Ready in ${Math.round((Date.now() - t0) / 1000)} s.`);
}
const size = d => {
  let n = 0;
  try {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      n += e.isDirectory() ? size(p) : e.isFile() ? fs.statSync(p).size : 0;
    }
  } catch {}
  return n;
};
const over = (v, want) => {
  const a = v.split('.').map(Number),
    b = want.split('.').map(Number);
  return a[0] - b[0] || a[1] - b[1];
};
/** Say what is here, what is missing and how to fix it. Returns 1 if drawing can't work. */
export async function doctor({ name, version, root, fix }) {
  const { RT, launch, ready } = await import('./draw.mjs');
  let bad = 0;
  const line = (ok, what, how) => {
    if (ok === false) bad++;
    console.log(`${ok ? 'ok     ' : ok === false ? 'PROBLEM' : 'note   '} ${what}${how ? `\n        ${how}` : ''}`);
  };
  console.log(`${name} ${version}   ${root}`);
  if (fix)
    try {
      claim(RT);
      for (const d of ['node_modules', 'package-lock.json', 'web', 'web-mermaid', 'browser.txt'])
        fs.rmSync(path.join(RT, d), { recursive: true, force: true });
      await ready();
    } catch (e) {
      line(false, e.message);
    }
  const node = process.versions.node;
  line(
    over(node, '20.0') >= 0,
    `Node ${node}`,
    over(node, '20.0') < 0
      ? 'Drawing needs Node 20 or newer: https://nodejs.org'
      : over(node, '22.20') < 0
        ? 'Drawing works. The skills installer (npx skills) needs Node 22.20 or newer.'
        : '',
  );
  const npm = spawnSync('npm --version', { shell: true, encoding: 'utf8' });
  line(
    npm.status === 0,
    `npm ${npm.status === 0 ? npm.stdout.trim() : 'not found'}`,
    npm.status === 0 ? '' : 'It comes with Node: https://nodejs.org',
  );
  let at = RT;
  while (!fs.existsSync(at)) at = path.dirname(at);
  let can = true;
  try {
    fs.accessSync(at, fs.constants.W_OK);
  } catch {
    can = false;
  }
  line(
    can,
    `Downloads folder ${RT}`,
    can ? '' : "It can't be written to. Set EXCALIDRAW_RUNTIME to a folder that can.",
  );
  if (fs.existsSync(RT) && !owned(RT) && fs.readdirSync(RT).some(f => f !== '.DS_Store')) {
    if (!bad)
      line(
        false,
        `${RT} has files in it that are not ours`,
        'Set EXCALIDRAW_RUNTIME to a new folder of its own, or unset it.',
      );
  } else if (!fs.existsSync(path.join(RT, 'node_modules')) && !fs.existsSync(lock(RT)))
    line(
      null,
      'Excalidraw and its browser are not here yet',
      'The first drawing gets them (about 450 MB, once). To get them now: add --fix',
    );
  else if (installedSmall(RT) && !has(RT, 'playwright'))
    line(
      null,
      'Ready for --quick pictures. Excalidraw and its browser are not here yet',
      'The first full drawing gets them (about 450 MB, once). To get them now: add --fix',
    );
  else if (!installed(RT)) line(false, 'The first-run setup did not finish', 'Run doctor again with --fix');
  else {
    line(
      true,
      `Excalidraw ${createRequire(path.join(RT, 'x.js'))('./node_modules/@excalidraw/excalidraw/package.json').version}, ${Math.round(size(RT) / 1e6)} MB`,
    );
    if (!installedSmall(RT))
      line(
        null,
        'This setup is from an older version, without the fast way to draw',
        'The next --quick picture adds it (about 15 MB).',
      );
    try {
      const t = Date.now(),
        b = await launch();
      const v = b.version();
      await b.close();
      line(true, `Browser ${v}, starts in ${Date.now() - t} ms`);
    } catch (e) {
      line(
        false,
        'No browser starts',
        /Executable doesn't exist/.test(e.message)
          ? 'Run doctor again with --fix, or install Google Chrome.'
          : e.message.split('\n')[0],
      );
    }
  }
  const film = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  line(
    film.error ? null : true,
    film.error ? 'ffmpeg is not here' : `ffmpeg ${film.stdout.split(' ')[2]}`,
    film.error ? 'Only videos need it. On a Mac: brew install ffmpeg. Elsewhere: https://ffmpeg.org/download.html' : '',
  );
  const spots = ['.claude', '.codex', '.agents', '.cursor']
    .flatMap(d => [os.homedir(), process.cwd()].map(h => path.join(h, d, 'skills/draw/SKILL.md')))
    .filter((f, i, a) => a.indexOf(f) === i && fs.existsSync(f));
  if (spots.length) line(true, `Skill found in ${spots.map(f => path.dirname(f)).join(', ')}`);
  console.log(
    bad
      ? `\n${bad} thing${bad > 1 ? 's' : ''} to fix.`
      : `\nAll good. To remove everything it downloaded, delete ${RT}. The browser is in Playwright's own folder, which other tools may use too: npx playwright uninstall`,
  );
  return bad ? 1 : 0;
}
/** Ask for a star after the first drawing that worked, once per computer. Only a person at a terminal sees it: not an agent, a pipe or CI. */
export function askStar(RT) {
  if (!process.stdout.isTTY || process.env.CI) return;
  try {
    fs.writeFileSync(path.join(RT, 'asked-star.txt'), '', { flag: 'wx' });
  } catch {
    return;
  } // already asked, or nowhere to remember it
  console.log('Like it? A star helps other people find it: https://github.com/DarrenChan99/unscribble');
}
