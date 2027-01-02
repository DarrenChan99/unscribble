#!/usr/bin/env node
// Everything from any folder: draw, change, watch, explain. `root` prints where the engine and the examples are, for agents whose installer copied only the skill text.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
const root = path.dirname(fileURLToPath(import.meta.url)),
  { name, version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')),
  eng = f => path.join(root, 'engine', f),
  load = f => import(pathToFileURL(eng(f)));
const HELP = `${name} ${version}   hand-drawn pictures and lessons you can turn and edit

  ${name} examples                    drawings to start from
  ${name} examples jet-engine         copy one here
  ${name} draw jet-engine.mjs --turn  picture, editable file, and a page to turn it
  ${name} draw jet-engine.mjs --paper a picture on real-looking paper, ready to post
  ${name} watch jet-engine.mjs        a page that redraws each time you save
  ${name} parts jet-engine.mjs        the names you can change
  ${name} edit jet-engine.mjs fan color=blue
  ${name} explain moon.mjs            a step-by-step lesson page
  ${name} reel ai-learns.mjs          a vertical video for Reels, Shorts or TikTok
  ${name} doctor                      what is installed, what is missing, how to fix it
  ${name} start draw "a jet engine"    for agents: the finished picture, or how to draw it
  ${name} build hub < parts.txt       a machine from a list of parts, one per line
  ${name} root                        where the engine and the examples are

A command with no file says how to use it. With an AI agent you don't type any of this: ask "/draw how a jet engine works".`;
/** Run an engine file as if it had been started itself. */
const as = async (file, args) => {
  process.argv = [process.argv[0], eng(file), ...args];
  await load(file);
};
const all = () =>
  ['examples', 'examples/explain', 'examples/reels'].flatMap(d =>
    fs
      .readdirSync(path.join(root, d))
      .filter(f => /\.(mjs|mmd)$/.test(f))
      .map(f => ({
        name: f.replace(/\.\w+$/, ''),
        f,
        file: path.join(root, d, f),
        lesson: /explain$/.test(d),
        reel: /reels$/.test(d),
      })),
  );
const about = e => {
  const s = fs.readFileSync(e.file, 'utf8'),
    t = (s.match(/^%% *title: *(.+)/m) ||
      s.match(/(?:\.title\(|^(?:  |export default \{ )(?:kind: '\w+', )?title: )(['"`])(.+?)\1/m)?.slice(1))?.[1];
  return (t || s.split('\n')[0].replace(/^(\/\/|%%)\s*/, '')).replace(/\s+·\s+/, ': ');
};
/** An example as it reads from this folder: it finds the engine where it is. A drawing it borrows is copied beside it. */
const moved = file =>
  fs.readFileSync(file, 'utf8').replace(/from '((?:\.\.\/)+[\w./-]+)'/g, (m, f) => {
    const to = path.resolve(path.dirname(file), f); // Windows can't import C:\..., so a file: address there
    return `from ${JSON.stringify(process.platform === 'win32' ? pathToFileURL(to).href : to)}`;
  });
async function examples([want, ...more]) {
  const E = all();
  if (!want) {
    const id = e => (e.lesson ? 'explain/' : e.reel ? 'reels/' : '') + e.name,
      list = k =>
        E.filter(e => (k ? e[k] : !e.lesson && !e.reel))
          .map(e => `  ${id(e)}`.padEnd(30) + about(e))
          .join('\n');
    console.log(
      `Drawings\n${list()}\n\nLessons\n${list('lesson')}\n\nShort vertical videos\n${list('reel')}\n\nCopy one here: ${name} examples jet-engine`,
    );
    return 0;
  }
  const key = want.replace(/\.(mjs|mmd)$/, ''),
    e = E.find(e => (e.lesson ? 'explain/' : e.reel ? 'reels/' : '') + e.name === key) || E.find(e => e.name === key);
  if (!e) {
    const { like } = await load('plain.mjs'),
      n = like(
        key,
        E.map(e => e.name),
      );
    console.error(
      `There is no example "${want}".${n.length ? ` Did you mean ${n.join(' or ')}?` : ''} ${name} examples lists them all.`,
    );
    return 2;
  }
  const put = (file, first) => {
    const to = path.resolve(path.basename(file));
    if (fs.existsSync(to)) {
      if (first) {
        console.error(
          `${path.basename(file)} is already here, so nothing was copied. Rename yours, or go to another folder.`,
        );
        return 2;
      }
      if (!fs.readFileSync(to).equals(Buffer.from(moved(file))))
        console.log(
          `Kept your own ${path.basename(file)}. This example uses a file of that name too, so copy it into an empty folder if it doesn't draw.`,
        );
      return 0;
    }
    const s = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(to, moved(file), { flag: 'wx' });
    console.log(`Copied ${path.basename(file)}`);
    for (const m of s.matchAll(/from '\.\/([\w.-]+)'/g)) put(path.join(path.dirname(file), m[1]));
    return 0;
  };
  const c = put(e.file, true);
  if (!c)
    console.log(
      `Next: ${name} ${e.lesson ? 'explain' : e.reel ? 'reel' : 'draw'} ${e.f}${e.lesson || e.reel || /mmd$/.test(e.f) ? '' : ' --quick'}`,
    );
  return c;
}
/** Other words people use for an example. A request matches only if nothing but filler is left over, so "a jet engine for my robot" is a new drawing. */
const ALSO = {
  'web-app': 'full stack web app,web app architecture,full stack app',
  'agent-loop': 'coding agent,ai coding agent,agentic loop',
  'ball-bearing': 'bearing',
  'control-loop': 'feedback loop',
  dna: 'double helix,dna double helix',
  'google-sign-in': 'oauth,google login,sign in with google',
  'harmonic-drive': 'strain wave gear',
  heart: 'human heart',
  https: 'tls,tls handshake,https handshake',
  'neural-network': 'neural net',
  'planetary-gearbox': 'planetary gear,planetary gear set,epicyclic gear',
  quadcopter: 'drone,quadrotor,quadcopter drone',
  saddle: 'saddle surface,saddle point',
  'stirling-engine': 'stirling motor',
  tesseract: 'hypercube,4d cube',
  turbocharger: 'turbo',
  watch: 'mechanical watch,watch movement',
  'espresso-machine': 'espresso maker',
  'explain/attention': 'self attention,transformer attention',
  'explain/differential': 'car differential',
  'explain/four-stroke-engine': 'car engine,petrol engine,gas engine,combustion engine,internal combustion engine',
  'explain/moon': 'moon phases',
  'explain/neuron': 'artificial neuron',
  'explain/pin-tumbler-lock': 'pin lock,door lock,lock,key opens lock,key lock,key unlocks door,key opens door',
};
const FILLER = new Set(
  'a an the how does do did is are was of in to for with me my i you it its and why what which has have dont get understand help teach learn visualize work working draw drawing sketch show explain diagram picture image illustration illustrate make create please can could simple hand drawn handdrawn excalidraw style 3d inside look like'.split(
    ' ',
  ),
);
const core = t =>
  [
    ...new Set(
      t
        .toLowerCase()
        .replace(/['’]/g, '')
        .split(/[^a-z0-9]+/)
        .filter(w => !FILLER.has(w))
        .map(w => (w.length > 3 && !/ss$/.test(w) ? w.replace(/s$/, '') : w))
        .filter(w => w && !FILLER.has(w)),
    ),
  ]
    .sort()
    .join(' ');
/** For agents: one command from the person's words to a finished picture, or to the one page needed to draw it. */
async function start([kind, ...more]) {
  const fresh = more.includes('--new'),
    ask = more.filter(x => x !== '--new').join(' '),
    lesson = kind === 'explain';
  if (!/^(draw|explain)$/.test(kind) || !ask) {
    console.error(`Use: ${name} start draw "how a jet engine works"   (or start explain "...")`);
    return 2;
  }
  const E = all().filter(e => e.name !== 'palette' && !e.reel),
    id = e => (e.lesson ? 'explain/' : '') + e.name,
    want = core(ask),
    names = e => [e.name.replace(/-/g, ' '), ...(ALSO[id(e)] || '').split(',')].map(core).filter(Boolean),
    hit = !fresh && E.find(e => e.lesson === lesson && names(e).includes(want));
  if (hit) {
    const mine = path.resolve(hit.f),
      kept = fs.existsSync(mine) && fs.readFileSync(mine, 'utf8') !== moved(hit.file);
    if (!kept) {
      const quiet = console.log;
      console.log = () => {};
      if (!fs.existsSync(mine)) await examples([id(hit)]);
      console.log = quiet;
      const r = spawnSync(
        process.execPath,
        [
          eng(lesson ? 'build.mjs' : 'draw.mjs'),
          hit.f,
          ...(lesson ? [] : ['--out', 'out', ...(/mmd$/.test(hit.f) ? [] : ['--turn'])]),
        ],
        { encoding: 'utf8' },
      );
      if (r.status) {
        console.error((r.stdout + r.stderr).trim());
        return r.status;
      }
      const s = fs.readFileSync(hit.file, 'utf8'),
        idea = s.match(/(?:message|keep): (['"`])(.+?)\1/)?.[2],
        slide =
          lesson &&
          [(await import(pathToFileURL(hit.file).href)).default.play]
            .flat()
            .map(p => p?.label)
            .filter(Boolean)
            .join(', '),
        dir = path.resolve(lesson ? hit.name : 'out'),
        files = fs
          .readdirSync(dir)
          .filter(f => f.startsWith(hit.name + '.') && /\.(html|excalidraw|png)$/.test(f) && !/view|turns/.test(f));
      console.log(
        `DONE. This one is in the library: drawn, looked at and checked already. Don't open or check anything, just reply.\n${files.map(f => `  ${path.join(dir, f)}`).join('\n')}\n  source: ${mine}\nIdea: ${idea || about(hit)}${slide ? `\nTo drag: ${slide}` : ''}\nThey wanted something else? Add --new to the same command.`,
      );
      return 0;
    }
  }
  const words = new Set(want.split(' ')),
    near = E.map(e => [
      names(e)
        .join(' ')
        .split(' ')
        .filter(w => words.has(w)).length,
      e,
    ])
      .filter(([n]) => n)
      .sort((a, b) => b[0] - a[0])
      .slice(0, 2)
      .map(([, e]) => e.file);
  const page = f => fs.readFileSync(path.join(root, 'skills', kind, 'references', f), 'utf8'),
    guide =
      page('guide.md') +
      (lesson
        ? page('3d.md').split('\n## In a lesson scene')[0] +
          '\n\n## A worked example\n\n```js\n' +
          fs.readFileSync(path.join(root, 'examples/explain/moon.mjs'), 'utf8') +
          '```'
        : '');
  console.log(
    guide.replaceAll('<root>', root).trimEnd() +
      (near.length ? `\n\nRelated example, if it helps: ${near.join(' ')}` : ''),
  );
  return 0;
}
/** A machine from a list of parts on stdin: writes <name>.mjs, which can be edited like any drawing, and shows the picture. */
async function build([to]) {
  if (!to || process.stdin.isTTY) {
    console.error(`Use: ${name} build hub < parts.txt   (a title, then one part per line)`);
    return 2;
  }
  const file = to.replace(/\.mjs$/, '') + '.mjs',
    text = fs.readFileSync(0, 'utf8').trim(),
    { parse } = await load('parts.mjs');
  try {
    parse(text);
  } catch (e) {
    console.log(`ERROR ${e.message}`);
    return 1;
  }
  if (fs.existsSync(file) && !fs.readFileSync(file, 'utf8').includes('d.machine(`')) {
    console.log(`ERROR ${file} is already here and is another kind of drawing. Pick another name.`);
    return 1;
  }
  fs.writeFileSync(file, `export default d => d.machine(\`\n${text.replace(/[\\`$]/g, '\\$&')}\n\`);\n`);
  await as('draw.mjs', [file, '--quick', '--out', 'out']);
  return null;
}
const [cmd, ...rest] = process.argv.slice(2),
  done = c => {
    if (c !== null) process.exitCode = c;
  };
if (+process.versions.node.split('.')[0] < 20) {
  console.error(`${name} needs Node 20 or newer, and this is ${process.versions.node}. Get it at https://nodejs.org`);
  process.exit(1);
}
if (!cmd || /^(-h|--help|help)$/.test(cmd)) console.log(HELP);
else if (/^(-v|--version|version)$/.test(cmd)) console.log(version);
else if (cmd === 'root') console.log(root);
else if (cmd === 'draw') await as('draw.mjs', rest);
else if (/\.(mjs|mmd)$/.test(cmd)) await as('draw.mjs', [cmd, ...rest]);
else if (cmd === 'watch') await as('watch.mjs', rest);
else if (cmd === 'explain') await as('build.mjs', rest);
else if (cmd === 'reel') await as('reel.mjs', rest);
else if (cmd === 'edit') await as('edit.mjs', rest);
else if (cmd === 'parts') process.exit(await (await load('edit.mjs')).main(rest, true));
else if (cmd === 'examples') done(await examples(rest));
else if (cmd === 'start') done(await start(rest));
else if (cmd === 'build') done(await build(rest));
else if (cmd === 'doctor')
  process.exit(await (await load('setup.mjs')).doctor({ name, version, root, fix: rest.includes('--fix') }));
else {
  const { like } = await load('plain.mjs'),
    n = like(
      cmd,
      ['draw', 'watch', 'explain', 'reel', 'edit', 'parts', 'examples', 'doctor', 'root', 'start', 'build'],
      1,
    )[0];
  console.error(`There is no command "${cmd}".${n ? ` Did you mean ${n}?` : ''} ${name} --help lists them.`);
  process.exit(2);
}
