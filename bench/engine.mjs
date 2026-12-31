#!/usr/bin/env node
// engine.mjs [runs]   What the Rust core does for each 3D example, and how long it takes. Writes engine.json.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { newKit, ready } from '../engine/draw.mjs';
import { core } from '../engine/core.mjs';
import { valuesOf } from '../engine/live.mjs';
import { opened } from '../engine/edits.mjs';
const here = path.dirname(fileURLToPath(import.meta.url)),
  dir = path.join(here, '../examples'),
  runs = +process.argv[2] || 21,
  mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
await ready();
let now;
const wrap = (name, note) => {
  const f = core[name];
  core[name] = (...a) => {
    const t = performance.now(),
      r = f(...a);
    now.core += performance.now() - t;
    note?.(a, r);
    return r;
  };
}; // timed from the JavaScript side, so handing the data over and back counts too
let faces = 0;
wrap('load', ([packs]) => {
  faces = packs.reduce((n, p) => n + p.faces, 0);
});
wrap('raster', ([[w, h]]) => {
  now.pixels += w * h;
  now.faces += faces;
});
wrap('edges', (_, r) => {
  now.lines += r.length;
});
for (const name of [
  'solid',
  'pack',
  'extent',
  'points',
  'reach',
  'middle',
  'shade',
  'regions',
  'ink',
  'behind',
  'spot',
])
  wrap(name);
const rows = {};
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs') && f !== 'palette.mjs')) {
  const { fn, vars } = opened(await import(pathToFileURL(path.join(dir, f)))),
    core_ = [],
    all = [];
  for (let i = 0; i <= runs; i++) {
    now = { core: 0, faces: 0, pixels: 0, lines: 0 };
    const d = newKit('light'),
      t = performance.now();
    await fn(d, valuesOf(vars));
    d.shown();
    if (i) {
      core_.push(now.core);
      all.push(performance.now() - t);
    }
  }
  if (now.faces)
    rows[f.slice(0, -4)] = {
      faces: now.faces,
      pixels: now.pixels,
      lines: now.lines,
      rust: +mid(core_).toFixed(1),
      drawing: +mid(all).toFixed(1),
    };
}
const V = Object.values(rows),
  of = k => mid(V.map(r => r[k])),
  sum = {
    drawings: V.length,
    faces: of('faces'),
    pixels: of('pixels'),
    lines: of('lines'),
    rust: of('rust'),
    drawing: of('drawing'),
    pixelsPerSecond: Math.round(mid(V.map(r => r.pixels / r.rust)) * 1000),
    rustLines: fs.readdirSync(path.join(here, '../core/src')).reduce(
      (n, f) =>
        n +
        fs
          .readFileSync(path.join(here, '../core/src', f), 'utf8')
          .trimEnd()
          .split('\n').length,
      0,
    ),
    wasmBytes: Buffer.from(
      fs.readFileSync(path.join(here, '../engine/core.wasm.mjs'), 'utf8').match(/[A-Za-z0-9+/=]{1000,}/)[0],
      'base64',
    ).length,
  };
fs.writeFileSync(
  path.join(here, 'engine.json'),
  JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      machine: `${os.cpus()[0].model}, ${os.cpus().length} cores`,
      node: process.version,
      runs,
      unit: 'rust and drawing in ms, middle of the runs after a first one that is thrown away. middle: the middle drawing',
      middle: sum,
      rows,
    },
    null,
    1,
  ) + '\n',
);
console.table(rows);
console.log(sum);
process.exit(0);
