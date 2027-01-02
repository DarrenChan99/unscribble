#!/usr/bin/env node
// edit.mjs <drawing.mjs>                         lists every name in a drawing: parts, labels, words, sliders, and the line each comes from
// edit.mjs <drawing.mjs> <name> key=value ...    changes one, saves that in the drawing file, and draws again
import fs from 'node:fs';
import os from 'node:os';
import crypto from 'node:crypto';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { opened, CAN } from './edits.mjs';
import { valuesOf } from './live.mjs';
import { newKit, ready, draw, RT, lastDraw, whatWent } from './draw.mjs';
import { PEN } from './kit.mjs';
import { like, where } from './plain.mjs';
import { swap } from './put.mjs';
import { createRequire } from 'node:module';

const fresh = async file => import(`${pathToFileURL(path.resolve(file))}?at=${fs.statSync(file).mtimeMs}`);
/** Everything in the drawing that has a name: [{ kind, name, line, ... }]. */
export async function names(file, mod) {
  mod ??= await fresh(file);
  const { fn, vars } = opened(mod),
    d = newKit();
  d.log = [];
  d.file = pathToFileURL(fs.realpathSync(file)).href;
  await fn(d, valuesOf(vars));
  const seen = new Set();
  return {
    mod,
    d,
    vars,
    log: d.log.filter(q => {
      const k = q.kind + '|' + q.name;
      return !seen.has(k) && seen.add(k);
    }),
  };
}
const short = (s, n = 44) => {
    s = String(s).replace(/\s+/g, ' ');
    return s.length > n ? s.slice(0, n - 1) + '…' : s;
  },
  col = v => (typeof v === 'string' && v !== 'transparent' && !/^#f1f3f5$|^#2a2a2a$/.test(v) ? '  ' + v : '');
/** The list, a few hundred tokens. Things made on the same line share a row. */
export async function parts(file) {
  const { mod, log, vars } = await names(file),
    E = mod.edits || {},
    star = n => (Object.hasOwn(E, n) ? '*' : ''),
    L = log.filter(q => q.kind === 'label'),
    out = [`${path.basename(file)}   * = has an edit   :12 = line in the file`],
    of = k => log.filter(q => q.kind === k);
  for (const q of of('view'))
    out.push(
      `${q.name}${star(q.name)}  yaw ${q.yaw}  pitch ${q.pitch}${q.cut ? `  cut ${Array.isArray(q.cut) ? '[' + q.cut + ']' : q.cut}` : ''}${q.flip ? '  flip' : ''}  :${q.line}`,
    );
  for (const [k, o] of Object.entries(vars || {}))
    out.push(`slider ${k}${k in (E.sliders || {}) ? '*' : ''}  ${o.min} to ${o.max}, now ${o.value ?? o.max}`);
  const rows = (title, Q, text) => {
    if (!Q.length) return;
    out.push(title);
    const by = new Map();
    for (const q of Q) {
      const k = `${q.line}|${text(q)}`;
      by.set(k, [...(by.get(k) || []), q]);
    }
    for (const g of by.values()) {
      const n = g.map(q => (q.now && !['shape', 'part'].includes(q.kind) ? q.now : q.name) + star(q.name));
      out.push(
        `  ${n.length > 4 ? `${short(n[0])}, ${short(n[1])} ... ${short(n.at(-1))} (${n.length})` : n.map(x => short(x)).join(', ')}${text(g[0])}  :${g[0].line}`,
      );
    }
  };
  const said = l =>
    `"${short(l.now ?? l.name)}"${star(l.name)}${l.side ? ' ' + l.side : ''}${l.note ? ` (${short(l.note, 30)})` : ''}`;
  rows(
    'parts',
    of('part'),
    q =>
      col(q.fill) +
      L.filter(l => l.on === q.name)
        .map(l => `  label ${said(l)}`)
        .join(''),
  );
  rows(
    'labels at a point',
    L.filter(l => !l.on),
    l => col(l.color),
  );
  rows('shapes', of('shape'), q => (q.now && q.now !== q.name ? `  "${short(q.now)}"` : '') + col(q.fill));
  rows('dots', of('dots'), q => col(q.fill));
  rows('icons', of('icon'), q => col(q.fill));
  rows('arrows', of('arrow'), () => '');
  rows('words', of('words'), () => '');
  rows('notes under the picture', of('note'), q => col(q.color));
  const lost = Object.keys(E).filter(n => n !== 'sliders' && !log.some(q => q.name === n));
  if (lost.length) out.push(`edits that match nothing: ${lost.join(', ')}`);
  return out.join('\n');
}

// ---- saving
const HEAD = '// Changes made with `edit`, on top of the drawing above. Safe to change or delete.';
const parses = async s => {
    try {
      await createRequire(path.join(RT, 'x.js'))('esbuild').transform(s, { format: 'esm', logLevel: 'silent' });
      return true;
    } catch {
      return false;
    }
  },
  same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Where `export const edits = { ... };` starts and ends. The end is the first } that makes it whole for a real parser, so quotes, comments and braces in it can't mislead. Null unless it is sure. */
async function span(s, edits) {
  const M = [...s.matchAll(/^export const edits\s*=\s*\{/gm)];
  if (M.length !== 1) return null;
  const from = M[0].index;
  for (let i = s.indexOf('}', from); i >= 0; i = s.indexOf('}', i + 1)) {
    const block = s.slice(from, i + 1);
    if (!(await parses(block))) continue;
    const m = await import('data:text/javascript,' + encodeURIComponent(block)).catch(() => null);
    if (!m || !same(m.edits, edits)) return null; // worked out by code further up
    const a = s.lastIndexOf(HEAD, from);
    return [a >= 0 && !s.slice(a + HEAD.length, from).trim() ? a : from, i + (s[i + 1] === ';' ? 2 : 1), block];
  }
  return null;
}
/** What people wrote in the block for themselves. */
const remarks = s =>
  [...s.matchAll(/'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`(?:\\.|[^`\\])*`|\/\/(.*)|\/\*([\s\S]*?)\*\//g)]
    .map(m => m[1] ?? m[2])
    .filter(c => c?.trim())
    .map(c => `  // ${c.trim().replace(/\s*\n\s*/g, ' ')}\n`)
    .join('');
/** Put the edits in the drawing file. The new text is run and compared with the old before it takes its place: if anything but the edits differs, the file is left as it is. */
export async function save(file, edits, mod) {
  file = fs.realpathSync(file);
  const s = fs.readFileSync(file, 'utf8'),
    no = () =>
      stop(
        `The edits in ${path.basename(file)} are written in code, so they can't be changed safely from here. Change them there by hand. The file was not touched.`,
      ),
    at = mod.edits ? (await span(s, mod.edits)) || no() : null,
    keys = Object.keys(edits),
    notes = at ? remarks(at[2]) : '';
  const block =
      keys.length || notes
        ? `${HEAD}\nexport const edits = {\n${notes}${keys.map(k => `  ${JSON.stringify(k)}: ${JSON.stringify(edits[k])}`).join(',\n')}\n};`
        : '',
    a = at ? s.slice(0, at[0]) : s.trimEnd(),
    z = at ? s.slice(at[1]) : '\n',
    text = block ? (at ? a : a + '\n\n') + block + z : a.trimEnd() + (z.trim() ? '\n\n' + z.trimStart() : '\n');
  const trial = path.join(
    path.dirname(file),
    `.${path.basename(file, path.extname(file))}.${process.pid}-${trials++}.mjs`,
  );
  let got;
  fs.writeFileSync(trial, text);
  try {
    got = await import(pathToFileURL(trial));
  } catch {
    no();
  } finally {
    fs.rmSync(trial, { force: true });
  }
  const rest = m =>
    Object.keys(m)
      .filter(k => k !== 'edits')
      .map(k => [k, typeof m[k] === 'function' ? String(m[k]) : m[k]]);
  if (!same(got.edits || {}, edits) || !same(rest(got), rest(mod)) || fs.readFileSync(file, 'utf8') !== s) no();
  swap(file, text, fs.statSync(file).mode);
}
let trials = 0;

// ---- understanding what was asked
const SAME = {
    colour: 'color',
    label: 'text',
    words: 'text',
    rename: 'text',
    title: 'text',
    hidden: 'hide',
    remove: 'hide',
    delete: 'hide',
    drop: 'hide',
    visible: 'show',
    tilt: 'pitch',
    turn: 'yaw',
    width: 'w',
    height: 'h',
    labelColor: 'labelcolor',
    position: 'side',
    offset: 'move',
    background: 'fill',
  },
  VERB = ['hide', 'show', 'reset', 'flip', 'remove', 'delete', 'drop'];
const plainName = s =>
    String(s)
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, ' ')
      .trim()
      .replace(/^\d+ (?=.)/, ''),
  stop = m => {
    throw Object.assign(Error(m), { told: true });
  };
/** The one thing a name means, or an error that lists what there is. */
export function find(word, log) {
  const can = log.filter(q => q.kind !== 'slider'),
    one = Q => {
      const N = [
        ...new Map(Q.map(q => [q.kind === 'label' && q.on ? 'part|' + q.on : q.kind + '|' + q.name, q])).values(),
      ];
      return N.length === 1 ? Q[0] : null;
    },
    w = plainName(word);
  const order = ['part', 'shape', 'view', 'label', 'note', 'arrow', 'icon', 'words'],
    exact = can.filter(q => q.name === word).sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
  if (exact) return exact;
  const same = can
    .filter(q => plainName(q.name) === w || (q.now && plainName(q.now) === w))
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
  if (same.length) return same[0];
  const some = w ? can.filter(q => plainName(q.name).includes(w) || (q.now && plainName(q.now).includes(w))) : [],
    got = one(some);
  if (got) return got;
  const near = some.length
      ? some.map(q => q.name)
      : like(
          word,
          can.map(q => q.name),
          4,
        ),
    list = [...new Set(can.filter(q => q.kind !== 'words').map(q => short(q.name, 30)))];
  stop(
    `${some.length ? `"${word}" could be several things` : `Nothing is called "${word}"`}.${
      near.length
        ? ` Did you mean ${near
            .slice(0, 5)
            .map(n => `"${n}"`)
            .join(' or ')}?`
        : ` Names: ${list.slice(0, 40).join(', ')}.`
    }`,
  );
}
function value(k, v, kind) {
  const nums = n => {
    const a = String(v)
      .replace(/[[\]\s]/g, '')
      .split(',')
      .map(Number);
    if (a.length !== n || a.some(Number.isNaN))
      stop(`${k} takes ${n} numbers, such as ${k}=${[0, 0, 20, 0].slice(0, n).join(',')}. Got "${v}".`);
    return a;
  };
  if (['color', 'fill', 'stroke', 'labelcolor'].includes(k)) {
    if (!Object.hasOwn(PEN, v) && !['ink', 'mute', 'bg', 'soft'].includes(v) && !/^#[0-9a-f]{6}$/i.test(v))
      stop(
        `There is no color called "${v}". There is: ${Object.keys(PEN).join(', ')}, ink, mute, or a hex color such as #1864ab.`,
      );
    return v;
  }
  if (k === 'side')
    return ['left', 'right'].includes(v)
      ? v
      : stop(`side is left or right. Got "${v}". To nudge a label, use dx= and dy=.`);
  if (k === 'move' || k === 'light') return nums(3);
  if (k === 'fit') return nums(4);
  if (k === 'sides') {
    const a = v.split(',');
    return a.length === 2 && a.every(x => /^(left|right|top|bottom)$/.test(x))
      ? a
      : stop('sides takes two of left, right, top, bottom: sides=right,left');
  }
  if (k === 'via') {
    try {
      const a = JSON.parse(v);
      if (Array.isArray(a[0])) return a;
    } catch {}
    stop('via takes points: via=[[300,200]]');
  }
  if (k === 'route') return v === 'elbow' ? v : stop('route=elbow is the only one');
  if (k === 'cut' && kind === 'part')
    return v === 'false'
      ? false
      : v === 'true'
        ? true
        : stop(
            'A part is cut or it is not: cut=false keeps it whole. To cut the drawing from another side: view cut=back',
          );
  if (k === 'cut')
    return v === 'flip'
      ? 'flip'
      : v === 'false'
        ? 'none'
        : /^(front|back|left|right|top|bottom|none)$/.test(v)
          ? v
          : nums(4);
  if (['hide', 'flip', 'shadow', 'dash'].includes(k)) return v !== 'false';
  if (['text', 'note', 'head', 'tex'].includes(k)) return v === 'none' ? '' : v.replace(/\\n/g, '\n');
  const n = +v;
  return v !== '' && !Number.isNaN(n) ? n : stop(`${k} takes a number. Got "${v}".`);
}
/** Words from the command line to changes: [{ q, key, prop, val }]. */
export function read(words, log, vars = {}) {
  const out = [];
  let q = null;
  const view = () => log.find(x => x.kind === 'view') || stop('There is no 3D view in this drawing.');
  for (const w of words) {
    const m = /^(\w+)=([\s\S]*)$/.exec(w);
    if (!m && !VERB.includes(w)) {
      q = Object.hasOwn(vars, w) ? { kind: 'slider', name: w } : find(w, log);
      continue;
    }
    let [k, v] = m ? [m[1], m[2]] : [w, 'true'];
    const its = q && CAN[q.kind]?.includes(k);
    if (m && !its && Object.hasOwn(vars, k)) {
      out.push(slide(k, v));
      continue;
    }
    if (!its) k = SAME[k] || k; // the drawing's own names come before other words for ours
    if (k === 'show') [k, v] = ['hide', v === 'false' ? 'true' : 'false'];
    if (q?.kind === 'slider' && k !== 'reset') {
      out.push(slide(q.name, v));
      continue;
    }
    if (k === 'explode' && !CAN.view.includes(k))
      stop(
        Object.keys(vars).length
          ? `This drawing's sliders are ${Object.keys(vars).join(', ')}. Write ${Object.keys(vars)[0]}=40.`
          : 'This drawing has no slider that pulls it apart. Move single parts with move=x,y,z.',
      );
    if (k === 'reset') {
      out.push(q ? { q, key: q.name, reset: true } : { reset: true });
      continue;
    }
    if (!q && CAN.view.includes(k)) q = view();
    if (!q) stop(`Say what to change first: edit <file> <name> ${k}=${v}`);
    if (!CAN[q.kind].includes(k) && CAN.view.includes(k)) q = view();
    if (!CAN[q.kind].includes(k))
      stop(`${k} can't be changed on "${short(q.name)}", a ${q.kind}. You can change: ${CAN[q.kind].join(', ')}.`);
    let key = q.name,
      kind = q.kind;
    if (kind === 'label' && q.on && ['color', 'fill'].includes(k)) {
      key = q.on;
      kind = 'part';
    } else if (
      kind === 'label' &&
      q.on &&
      CAN.part.includes(k) &&
      k !== 'hide' &&
      log.filter(l => l.kind === 'label' && l.on === q.on).length === 1
    ) {
      key = q.on;
      kind = 'part';
    } // the words were given, but the part has the color, and one label is kept under one name
    const val = value(k, v, kind);
    if (k === 'cut' && val === 'flip') out.push({ q, key, prop: 'flip', val: true });
    else out.push({ q, key, kind, prop: k, val });
  }
  if (!out.length)
    stop(
      q
        ? `Say what to change on "${short(q.name)}": ${(CAN[q.kind] || ['a number']).map(k => k + '=').join(' ')}`
        : 'Nothing to change.',
    );
  return out;
  function slide(k, v) {
    const o = vars[k],
      n = +v;
    if (v === '' || Number.isNaN(n)) stop(`${k} takes a number from ${o.min} to ${o.max}.`);
    return { slider: k, val: Math.max(o.min, Math.min(o.max, n)) };
  }
}
export async function edit(file, words) {
  const { mod, log, vars } = await names(file),
    E = structuredClone(mod.edits || {}),
    said = [];
  for (const c of read(words, log, vars)) {
    if (c.reset && !c.q) {
      for (const k of Object.keys(E)) delete E[k];
      said.push('all edits removed');
      continue;
    }
    if (c.reset) {
      if (c.q.kind === 'slider') {
        delete E.sliders?.[c.key];
        if (E.sliders && !Object.keys(E.sliders).length) delete E.sliders;
      } else delete E[c.key];
      said.push(`${c.key}: edits removed`);
      continue;
    }
    if (c.slider) {
      said.push(`${c.slider}: ${vars[c.slider].value ?? vars[c.slider].max} -> ${c.val}`);
      (E.sliders ??= {})[c.slider] = c.val;
      continue;
    }
    const was =
      E[c.key]?.[c.prop] ??
      {
        color: c.q.fill ?? c.q.color,
        fill: c.q.fill,
        text: c.kind === 'part' ? log.find(l => l.kind === 'label' && l.on === c.key)?.now : (c.q.now ?? c.q.name),
        side: c.q.side,
        note: c.q.note,
        yaw: c.q.yaw,
        pitch: c.q.pitch,
        cut: c.q.cut,
      }[c.prop];
    if (
      c.kind === 'part' &&
      ['text', 'note', 'side'].includes(c.prop) &&
      !log.some(l => l.kind === 'label' && l.on === c.key)
    )
      stop(`"${c.key}" has no label to change. Add one in ${where(file, c.q.line)}: s.label('${c.key}', 'Words').`);
    E[c.key] = { ...E[c.key], [c.prop]: c.val };
    if ((c.prop === 'flip' && !c.val) || (c.prop === 'hide' && !c.val)) delete E[c.key][c.prop];
    if (!Object.keys(E[c.key]).length) delete E[c.key];
    said.push(
      `${short(c.key)}: ${c.prop}${was != null && was !== c.val ? ` ${short(was, 30)} ->` : ''} ${c.val === '' ? 'none' : short(c.val, 60)}   (${c.kind || c.q.kind}, ${where(file, c.q.line)})`,
    );
  }
  await save(file, E, mod);
  return { said };
}
/** One command at a time per drawing, from reading the file to the finished picture. Agents do run two at once, and the second would undo the first. */
async function turnAt(file, job) {
  const at = path.join(
      os.tmpdir(),
      'unscribble-' + crypto.createHash('sha1').update(fs.realpathSync(file)).digest('hex').slice(0, 16),
    ),
    alive = () => {
      try {
        process.kill(+fs.readFileSync(at, 'utf8'), 0);
        return true;
      } catch (e) {
        return e.code === 'EPERM';
      }
    };
  for (let i = 0; ; i++) {
    try {
      fs.writeFileSync(at, String(process.pid), { flag: 'wx' });
      break;
    } catch (e) {
      // Windows says EPERM for a moment while another edit's lock is being removed
      if (e.code !== 'EEXIST' && !(process.platform === 'win32' && e.code === 'EPERM' && i < 100)) throw e;
    }
    if (i > 5 && !alive()) fs.rmSync(at, { force: true });
    else if (i > 1200)
      throw Object.assign(
        Error('Another edit of this drawing has been running for a minute. Try again when it is done.'),
        { told: true },
      );
    else await new Promise(r => setTimeout(r, 50)); // ponytail: two waiters could clear a dead lock at the same moment. A kernel lock would close that gap
  }
  try {
    return await job();
  } finally {
    fs.rmSync(at, { force: true });
  }
}
export async function main(a, only) {
  const opt = k => {
      const i = a.indexOf(k);
      return i < 0 ? undefined : a.splice(i, 2)[1];
    },
    has = k => {
      const i = a.indexOf(k);
      return i >= 0 && !!a.splice(i, 1);
    },
    out = opt('--out'),
    saveOnly = has('--save-only'),
    turn = has('--turn'),
    look = has('--quick'),
    [file, ...words] = a;
  if (!file) {
    console.error(
      'Usage: edit <drawing.mjs> <name> color=blue | text="New words" | side=left | hide | move=0,0,20 | reset\n       edit <drawing.mjs> view yaw=40 pitch=20 cut=back | cut=flip\n       edit <drawing.mjs> <slider>=60\n       parts <drawing.mjs>   lists the names',
    );
    return 2;
  }
  if (!fs.existsSync(file)) {
    console.error(`There is no file ${file}.`);
    return 2;
  }
  if (/\.mmd$/.test(file)) {
    console.error('A .mmd file is short text: change the words in it, then draw it again.');
    return 2;
  }
  const job = async () => {
    try {
      await ready();
      if (only || !words.length) {
        console.log(await parts(file));
        return 0;
      }
      const r = await edit(file, words);
      r.said.forEach(s => console.log(s));
    } catch (e) {
      const p = e.told ? { msg: e.message } : whatWent(e, file);
      console.error(e.told ? p.msg : `ERROR ${where(file, p.line)}  ${p.msg}`);
      return 1;
    }
    if (saveOnly) return 0;
    const { at, todo, ...last } = lastDraw(file) || {};
    if (look && !turn) {
      const Q = await import('./quick.mjs'); // one picture to look at, with no browser to start
      if (Q.able(RT, [file])) return Q.quick(RT, [file], { ...last, ...(out ? { out } : {}) });
    }
    return draw([file], { ...last, ...(out ? { out } : {}), ...(turn ? { turn } : {}) });
  };
  try {
    return only || !words.length ? await job() : await turnAt(file, job);
  } catch (e) {
    if (!e.told) throw e;
    console.error(e.message);
    return 1;
  }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url))
  main(process.argv.slice(2)).then(c => process.exit(c));
