// Nothing a person made is ever lost: the drawing file, a folder that isn't ours, a file changed by hand.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { spawnSync, spawn } from 'node:child_process';
import { edit } from '../engine/edit.mjs';
import { draw } from '../engine/draw.mjs';
import { put } from '../engine/put.mjs';
const list = d =>
  fs
    .readdirSync(d, { recursive: true })
    .sort()
    .map(f => (fs.statSync(path.join(d, f)).isFile() ? f + '=' + fs.readFileSync(path.join(d, f), 'utf8') : f))
    .join('\n');
export default async function (ok, tmp) {
  const dir = path.join(tmp, 'safe'),
    f = path.join(dir, 'c.mjs');
  fs.mkdirSync(dir);
  const BODY = `\nexport default d => { d.setup({ message: 'm' }); d.box('box', 0, 0, 100, 60, 'It } isn\\'t'); };\n`;
  // ---- the edits block: whatever is written in it, the drawing around it stays, byte for byte
  for (const [name, block, keeps] of [
    [
      'an apostrophe in a comment',
      `export const edits = {\n  // Don't touch\n  box: { color: 'red' }, /* it's } */\n};`,
      ["Don't touch", "it's }"],
    ],
    ['braces in words', 'export const edits = { box: { text: `a } b { "c` } };', []],
    ['no semicolon', `export const edits = { box: { color: "red" } }`, []],
  ]) {
    fs.writeFileSync(f, `// It's mine\n${block}${BODY}`);
    await edit(f, ['box', 'color=green']);
    const s = fs.readFileSync(f, 'utf8'),
      m = await import(`${pathToFileURL(f)}?${name.length}`).catch(() => ({}));
    ok(
      `edit with ${name} keeps the drawing`,
      s.startsWith("// It's mine\n") &&
        s.endsWith(BODY) &&
        m.edits?.box.color === 'green' &&
        keeps.every(k => s.includes(k)),
    );
  }
  for (const [name, src] of [
    ['edits made by code', `const c = 'red';\nexport const edits = { box: { color: c } };${BODY}`],
    [
      'edits exported another way',
      `/*\nexport const edits = { box: {} };\n*/\nconst edits = { box: { color: 'red' } }; export { edits };${BODY}`,
    ],
  ]) {
    fs.writeFileSync(f, src);
    let said = '';
    await edit(f, ['box', 'color=green']).catch(e => {
      said = e.message;
    });
    ok(
      `${name} are refused, and the file is untouched`,
      /by hand|in code/.test(said) && fs.readFileSync(f, 'utf8') === src && fs.readdirSync(dir).length === 1,
    );
  }
  fs.writeFileSync(f, `/* export const edits = {\n}; */${BODY}`);
  await edit(f, ['box', 'color=green']);
  ok(
    'an edits block that is only a comment is left alone',
    fs.readFileSync(f, 'utf8').startsWith(`/* export const edits = {\n}; */${BODY.trimEnd()}`),
  );
  // ---- the downloads folder: only an empty one, or one we made
  const theirs = path.join(tmp, 'project'),
    cli = path.join(import.meta.dirname, '../cli.mjs');
  fs.mkdirSync(path.join(theirs, 'web'), { recursive: true });
  fs.mkdirSync(path.join(theirs, 'watching'));
  fs.mkdirSync(path.join(theirs, 'node_modules/@excalidraw/excalidraw'), { recursive: true });
  for (const [p, s] of [
    ['package.json', '{"name":"mine"}'],
    ['web/index.html', 'mine'],
    ['watching/a.json', '{"mine":1}'],
    ['node_modules/@excalidraw/excalidraw/package.json', '{"version":"1"}'],
  ])
    fs.writeFileSync(path.join(theirs, p), s);
  const before = list(theirs),
    env = {
      ...process.env,
      EXCALIDRAW_RUNTIME: theirs,
      npm_config_offline: 'true',
      npm_config_cache: path.join(tmp, 'nocache'),
    };
  let said = '';
  fs.writeFileSync(f, BODY);
  for (const a of [
    ['doctor', '--fix'],
    ['draw', f, '--out', path.join(tmp, 'x')],
    ['edit', f, 'box', 'color=red'],
    ['watch', '--stop'],
  ]) {
    const r = spawnSync(process.execPath, [cli, ...a], { env, encoding: 'utf8' });
    said += r.stdout + r.stderr;
  }
  ok('a folder that is not ours is refused and left as it was', list(theirs) === before && /not ours/.test(said));
  // ---- a file changed by hand
  const to = path.join(dir, 'k.excalidraw'),
    J = JSON.stringify({
      source: 'http://drawing.invalid',
      elements: [{ id: 'q', text: 'old' }],
      appState: { gridSize: 20 },
      files: {},
    }),
    changed = (what, f) => {
      put(to, J);
      const o = JSON.parse(fs.readFileSync(to, 'utf8'));
      f(o);
      const mine = JSON.stringify(o);
      fs.writeFileSync(to, mine);
      const k = put(to, J);
      ok(`a hand edit is kept: ${what}`, k && fs.readFileSync(k, 'utf8') === mine);
    };
  changed('the stamp was dropped on saving', o => {
    delete o.asDrawn;
    o.elements[0].text = 'mine';
  });
  changed('only a page setting', o => {
    o.appState.gridSize = 5;
  });
  changed('a picture was added', o => {
    o.files.a = { id: 'a' };
  });
  ok('our own file is replaced', put(to, J) === null);
  // ---- pictures and pages in the folder it draws into
  const out = path.join(tmp, 'pics');
  fs.mkdirSync(out);
  for (const x of ['svg', 'png', 'html', 'view.png']) fs.writeFileSync(path.join(out, `c.${x}`), 'mine ' + x);
  fs.writeFileSync(f, BODY);
  const log = console.log;
  console.log = () => {};
  const code = await draw([f], { out, turn: true }),
    first = fs.readdirSync(out).length;
  await draw([f], { out, turn: true });
  console.log = log;
  ok(
    'pictures and pages that were already there are kept beside the new ones, once',
    !code &&
      ['svg', 'png', 'html', 'view.png'].every(
        x =>
          fs.readFileSync(path.join(out, `c.yours.${x}`), 'utf8') === 'mine ' + x &&
          fs.statSync(path.join(out, `c.${x}`)).size > 500,
      ) &&
      fs.readdirSync(out).length === first,
  );
  // ---- three edits started at the same moment all arrive
  const g = path.join(tmp, 'race.mjs'),
    cmd = fileURLToPath(new URL('../engine/edit.mjs', import.meta.url));
  fs.writeFileSync(
    g,
    BODY.replace('d.box(', "d.box('two', 200, 0, 100, 60, 'Two'); d.box('three', 400, 0, 100, 60, 'Three'); d.box("),
  );
  await Promise.all(
    ['box', 'two', 'three'].map(
      n =>
        new Promise(r =>
          spawn(process.execPath, [cmd, g, n, 'color=red', '--save-only'], { stdio: 'ignore' }).on('close', r),
        ),
    ),
  );
  ok('three edits at once are all kept', Object.keys((await import(pathToFileURL(g))).edits || {}).length === 3);
}
