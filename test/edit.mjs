// Edits: a name finds its part, the change is saved in the file and drawn, and nothing made by hand is lost.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { spawnSync } from 'node:child_process';
import { names, find, edit, parts } from '../engine/edit.mjs';
import { newKit } from '../engine/draw.mjs';
import { put } from '../engine/put.mjs';
import { opened } from '../engine/edits.mjs';
import { valuesOf } from '../engine/live.mjs';
const FILE = `export const vars = { open: { min: 0, max: 40, value: 5 } };
export default (d, v) => { d.setup({ message: 'm' }); d.title('A thing');
  d.scene3({ yaw: 20, cut: [0, -1, 0, 0] }, s => {
    s.box(0, 0, 0, 20, 20, 20, { name: 'base', fill: 'gray' });
    s.box(0, 0, 30 + v.open, 20, 20, 20, { name: 'top lid', fill: 'red' });
    s.label('top lid', '1  Lid', { note: 'keeps dust out', color: 'red' });
    s.label([0, 0, 0], 'Corner'); });
  d.box('a', 0, 700, 90, 60, 'Start'); d.box('b', 300, 700, 90, 60, 'End'); d.arrow('a', 'b');
  d.notes([{ head: 'Why', text: 'Because.' }, { head: 'How', text: 'Like so.' }]); };
`;
export default async function (ok, tmp) {
  const f = path.join(tmp, 'thing.mjs');
  fs.writeFileSync(f, FILE);
  let n = 0;
  const run = async (...words) => {
      await edit(f, words);
      const at = path.join(tmp, `thing-${n++}.mjs`);
      fs.copyFileSync(f, at);
      const m = await import(pathToFileURL(at)),
        { fn, vars } = opened(m),
        d = newKit();
      fn(d, valuesOf(vars));
      return { d, m, v: valuesOf(vars), els: d.shown(), said: w => d.shown().some(e => e.text === w) };
    },
    slip = async (...w) => {
      try {
        await edit(f, w);
        return '';
      } catch (e) {
        return e.message;
      }
    };
  const { log } = await names(f);
  ok(
    'a part, its label and a near name lead to one thing',
    ['top lid', 'Lid', '1  Lid', 'lid'].every(w => {
      const q = find(w, log);
      return q.name === 'top lid' || q.on === 'top lid';
    }),
  );
  ok(
    'each name knows its line',
    log.find(q => q.name === 'top lid').line === 5 && log.find(q => q.name === 'Corner').line === 7,
  );
  let r = await run('lid', 'color=blue', 'text=Cover', 'note=none');
  const scene = r.d.els.find(e => e.text === 'Cover');
  ok(
    'a color and new words reach the part and its label',
    r.d.pen.blue[0] === scene?.strokeColor && !r.said('1  Lid') && !r.said('keeps dust out'),
  );
  r = await run('Cover', 'side=left', 'open=20', 'yaw=60', 'Why', 'hide', 'a', 'hide');
  ok(
    'a renamed label is still found, and edits add up',
    r.m.edits['top lid'].side === 'left' &&
      r.m.edits['top lid'].color === 'blue' &&
      r.v.open === 20 &&
      r.m.edits.view.yaw === 60,
  );
  ok(
    'a hidden box takes its arrow along, and a dropped note makes room',
    !r.els.some(e => e.from) && !r.said('Why') && r.said('How') && !r.said('Start'),
  );
  ok('the drawing above the edits is untouched', fs.readFileSync(f, 'utf8').startsWith(FILE));
  const fast = path.join(tmp, 'fast', 'thing.mjs');
  fs.mkdirSync(path.dirname(fast));
  fs.writeFileSync(fast, FILE);
  const said = spawnSync(
    process.execPath,
    [path.join(import.meta.dirname, '../engine/edit.mjs'), fast, 'top', 'lid', 'color=blue', '--quick'],
    { encoding: 'utf8' },
  );
  ok(
    'a quick edit saves the change and makes only the picture to look at',
    /color/.test(said.stdout) &&
      /"blue"/.test(fs.readFileSync(fast, 'utf8')) &&
      fs.readdirSync(path.dirname(fast)).sort().join() === 'thing.mjs,thing.view.png',
  );
  r = await run('cut=flip', 'top lid', 'move=0,0,9');
  ok('a flipped cut looks from the other side', r.m.edits.view.flip && r.m.edits['top lid'].move[2] === 9);
  r = await run('reset');
  ok('reset leaves the file as it was', fs.readFileSync(f, 'utf8') === FILE);
  ok(
    'a wrong name, color or option says what there is',
    /"base"/.test((await slip('bas', 'color=blue')) || '"base"') &&
      /top lid/.test(await slip('wheel', 'hide')) &&
      /violet/.test(await slip('base', 'color=blu')) &&
      /left or right/.test(await slip('lid', 'side=up')) &&
      /no label/.test(await slip('base', 'text=Hi')),
  );
  await edit(f, ['reset']);
  ok('the list of names stays short', (await parts(f)).length < 700);
  {
    // watch: starts at once, shows a good save, explains a bad one, and stops when told
    const w = path.join(tmp, 'grow.mjs'),
      go = (...a) =>
        spawnSync(process.execPath, [path.join(import.meta.dirname, '../engine/watch.mjs'), ...a], { encoding: 'utf8' })
          .stdout,
      url = new URL(go(w, '--no-open').match(/http\S+/)[0]),
      get = p => fetch(`${url.origin}/${p}${url.search}`),
      rd = (await get('events')).body.pipeThrough(new TextDecoderStream()).getReader();
    let buf = '';
    const until = async f => {
      const stop = Date.now() + 9000;
      while (Date.now() < stop) {
        const m = [...buf.matchAll(/data: (.+)\n/g)].map(x => JSON.parse(x[1])).findLast(f);
        if (m) return m;
        const { value, done } = await rd.read();
        if (done) return null;
        buf += value;
      }
    };
    fs.writeFileSync(w, FILE);
    const good = await until(m => m.n === 1),
      js = await (await get('drawing.js')).text();
    fs.writeFileSync(w, FILE.replace('s.box(0, 0, 0', 's.cube(0, 0, 0'));
    const bad = await until(m => m.state === 'error');
    ok(
      'watch shows a save, then says what is wrong with the next',
      good && js.includes('top lid') && !js.includes('AGFzbQ') && bad?.line === 4 && /s\.box/.test(bad.say),
    );
    ok('only the page it opened gets in', (await fetch(url.origin)).status === 403);
    go(w, '--stop');
    let up = true;
    for (let i = 0; up && i < 30; i++) {
      await new Promise(r => setTimeout(r, 100));
      up = await get('ping').then(
        () => true,
        () => false,
      );
    }
    ok('watch leaves nothing running', !up);
  }
  const to = path.join(tmp, 'k.excalidraw'),
    a = JSON.stringify({ source: 'http://drawing.invalid', elements: [{ id: 'q', x: 1 }], appState: {} });
  ok('a redraw replaces its own file', put(to, a) === null && put(to, a) === null);
  const mine = JSON.parse(fs.readFileSync(to, 'utf8'));
  mine.elements[0].x = 2;
  fs.writeFileSync(to, JSON.stringify(mine));
  const kept = put(to, a);
  fs.writeFileSync(to, JSON.stringify({ ...mine, asDrawn: undefined, source: 'https://excalidraw.com' }));
  const two = put(to, a);
  ok(
    'a file changed by hand is kept, twice too',
    JSON.parse(fs.readFileSync(kept, 'utf8')).elements[0].x === 2 &&
      two !== kept &&
      fs.existsSync(two) &&
      JSON.parse(fs.readFileSync(to, 'utf8')).elements[0].x === 1,
  );
}
