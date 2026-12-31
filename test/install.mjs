// A new user's first minute: pack the project, install it in an empty folder with an empty cache, and draw. The first release would have failed this.
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import module from 'node:module';
import { execSync, spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'install-')),
  run = (c, o) => execSync(c, { encoding: 'utf8', cwd: tmp, stdio: ['ignore', 'pipe', 'inherit'], ...o });
try {
  const tgz = JSON.parse(run(`npm pack --json --pack-destination "${tmp}"`, { cwd: root }))[0];
  run('npm init -y');
  run(`npm install --no-audit --no-fund "./${tgz.filename}"`);
  const home = path.join(tmp, 'node_modules', tgz.name),
    cli = path.join(home, 'cli.mjs'),
    env = { ...process.env, EXCALIDRAW_RUNTIME: path.join(tmp, 'cache') },
    go = (...a) => spawnSync('node', [cli, ...a], { cwd: tmp, env, encoding: 'utf8' }),
    both = (...a) =>
      new Promise(ok => {
        let out = '';
        const p = spawn('node', [cli, ...a], { cwd: tmp, env });
        p.stdout.on('data', b => (out += b));
        p.stderr.on('data', b => (out += b));
        p.once('close', status => ok({ status, out }));
      });
  assert.equal(fs.realpathSync(go('root').stdout.trim()), fs.realpathSync(home));
  assert.ok(
    fs.existsSync(path.join(home, 'engine/core.wasm.mjs')) && fs.existsSync(path.join(home, 'examples/saddle.mjs')),
  );
  // --quick from an empty cache gets no browser, and a normal drawing can add the rest later. The star line shows once, only to a person at a terminal.
  const saddle = path.join(home, 'examples/saddle.mjs'),
    small = path.join(tmp, 'small'),
    look = (tty, CI = '') => {
      const r = spawnSync(
        'node',
        [
          ...(tty ? ['--import', 'data:text/javascript,process.stdout.isTTY=true'] : []),
          cli,
          'draw',
          saddle,
          '--quick',
          '--out',
          'quick',
        ],
        { cwd: tmp, env: { ...env, EXCALIDRAW_RUNTIME: small, CI }, encoding: 'utf8' },
      );
      assert.equal(r.status, 0, r.stdout + r.stderr);
      return /A star helps/.test(r.stdout + r.stderr);
    };
  if (module.registerHooks) {
    assert.deepEqual(
      [look(false), look(true, 'true'), look(true), look(true)],
      [false, false, true, false],
      'star line: pipe, CI, terminal, terminal again',
    );
    assert.ok(!fs.existsSync(path.join(small, 'node_modules/playwright')), 'no browser for --quick');
    fs.writeFileSync(path.join(tmp, 'typo.mjs'), "export default d => {\n  d.title('hi';\n};\n");
    const typo = spawnSync('node', [cli, 'draw', 'typo.mjs', '--quick'], {
      cwd: tmp,
      env: { ...env, EXCALIDRAW_RUNTIME: small },
      encoding: 'utf8',
    });
    assert.equal(typo.status, 1);
    assert.match(typo.stdout, /typo\.mjs:2 /);
    const rest = spawnSync('node', [cli, 'draw', saddle, '--out', 'rest'], {
      cwd: tmp,
      env: { ...env, EXCALIDRAW_RUNTIME: small },
      encoding: 'utf8',
    });
    assert.equal(rest.status, 0, rest.stdout + rest.stderr);
    assert.ok(fs.existsSync(path.join(tmp, 'rest/saddle.excalidraw')));
    console.log(
      'ok   --quick draws without a browser, the full setup follows when asked, and the star line shows once',
    );
  }
  const t = Date.now(),
    [r, r2] = await Promise.all([
      both('draw', saddle, '--out', 'out', '--turn'),
      both('draw', saddle, '--out', 'out2'),
    ]);
  assert.equal(r.status, 0, r.out);
  assert.equal(r2.status, 0, r2.out); // two at once: one installs, the other waits
  assert.equal(
    [r, r2].filter(x => /First drawing on this computer/.test(x.out)).length,
    1,
    'only one of them installs',
  );
  for (const x of ['excalidraw', 'svg', 'png', 'html'])
    assert.ok(fs.statSync(path.join(tmp, 'out', `saddle.${x}`)).size > 1000, x);
  console.log(
    `ok   first drawing from an empty cache, ${((Date.now() - t) / 1000).toFixed(1)} s, package ${Math.round(tgz.size / 1024)} KB`,
  );
  // A copied example finds the engine from its new place, on its own and inside the turning page, and brings the files it needs.
  assert.equal(go('examples', 'robot-dog').status, 0);
  const c = go('draw', 'robot-dog.mjs', '--turn', '--out', 'copy');
  assert.equal(c.status, 0, c.stdout + c.stderr);
  assert.ok(fs.existsSync(path.join(tmp, 'copy/robot-dog.html')));
  fs.appendFileSync(path.join(tmp, 'robot-dog.mjs'), '// mine');
  assert.equal(go('examples', 'robot-dog').status, 2);
  assert.match(fs.readFileSync(path.join(tmp, 'robot-dog.mjs'), 'utf8'), /mine$/, 'your own file is never overwritten');
  // What an agent runs: a known subject comes back finished, a new one brings the page on how to draw it, and nobody's own file is replaced.
  const known = go('start', 'draw', 'How does a double helix work?');
  assert.match(known.stdout, /^DONE/, known.stdout + known.stderr);
  for (const x of ['excalidraw', 'png', 'html']) assert.ok(fs.existsSync(path.join(tmp, 'out', `dna.${x}`)), x);
  assert.match(
    go('start', 'draw', 'a jet engine for my robot').stdout,
    /^# Drawing something new[\s\S]*Related example.*jet-engine/,
  );
  assert.match(
    go('start', 'draw', 'a robot dog').stdout,
    /^# Drawing something new/,
    'robot-dog.mjs here was changed by hand',
  );
  assert.match(go('start', 'explain', 'why is the sky blue').stdout, /^# Explaining something new[\s\S]*world:/);
  console.log('ok   start gives an agent the finished drawing, or how to make a new one');
  // Without a browser: the same layout problems as the full check, in the same words.
  fs.writeFileSync(
    path.join(tmp, 'tight.mjs'),
    "export default d => { d.setup({ message: 'x' }); d.title('Too tight'); d.box('a', 100, 200, 160, 70, 'A very long label that will not fit in here at all, really'); d.box('b', 200, 230, 160, 70, 'Second'); d.box('c', 600, 200, 160, 70, 'Third'); d.arrow('a', 'c', { label: 'over it' }); };",
  );
  const rules = (...a) =>
      [...new Set(go('draw', 'tight.mjs', '--out', 'tight', ...a).stdout.match(/^  \[[\w-]+\]/gm))].sort(),
    full = rules();
  assert.ok(full.includes('  [box-grew]'));
  assert.deepEqual(rules('--quick'), full);
  assert.ok(!/TIP --quick needs/.test(go('draw', 'saddle.mjs', '--quick').stdout));
  console.log('ok   --quick finds what the full check finds');
  const well = go('doctor');
  assert.equal(well.status, 0, well.stdout);
  fs.rmSync(path.join(tmp, 'cache/node_modules/@excalidraw'), { recursive: true });
  const ill = go('doctor');
  assert.equal(ill.status, 1);
  assert.match(ill.stdout, /--fix/);
  const cured = go('doctor', '--fix');
  assert.equal(cured.status, 0, cured.stdout + cured.stderr);
  console.log('ok   examples copies and draws, doctor finds a broken install and fixes it');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
