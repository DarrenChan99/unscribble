#!/usr/bin/env node
// run.mjs [runs]   Times every example from typing the command to the finished files, and writes results.json. The speed card is drawn from that file.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  runs = +process.argv[2] || 5,
  out = fs.mkdtempSync(path.join(os.tmpdir(), 'bench-')),
  ms = {},
  quick = {};
const names = fs.readdirSync(path.join(root, 'examples')).filter(f => /\.(mjs|mmd)$/.test(f));
for (let i = 0; i <= runs; i++)
  for (const f of names)
    for (const [into, flag] of [
      [ms, []],
      [quick, ['--quick']],
    ]) {
      // round by round, so a busy moment doesn't land on one drawing. Round 0 warms the disk and is thrown away
      if (flag.length && f.endsWith('.mmd')) continue; // Mermaid needs a browser
      const t = performance.now(),
        r = spawnSync(
          'node',
          [path.join(root, 'engine/draw.mjs'), path.join(root, 'examples', f), '--out', out, ...flag],
          { encoding: 'utf8' },
        ),
        took = performance.now() - t;
      if (!/^PASS/m.test(r.stdout) || /--quick needs/.test(r.stdout))
        throw Error(`${f} did not draw:\n${r.stdout}${r.stderr}`);
      if (i) (into[f] ||= []).push(took);
    }
fs.rmSync(out, { recursive: true });
const mid = a => {
  const s = [...a].sort((x, y) => x - y),
    h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
const rows = Object.fromEntries(
  Object.entries(ms)
    .map(([f, a]) => [
      f.replace(/\.\w+$/, ''),
      {
        median: Math.round(mid(a)),
        min: Math.round(Math.min(...a)),
        max: Math.round(Math.max(...a)),
        ...(quick[f] && { quick: Math.round(mid(quick[f])) }),
      },
    ])
    .sort((a, b) => a[1].median - b[1].median),
);
fs.writeFileSync(
  path.join(root, 'bench/results.json'),
  JSON.stringify(
    {
      date: new Date().toISOString().slice(0, 10),
      machine: `${os.cpus()[0].model}, ${os.cpus().length} cores`,
      system: `${os.platform()} ${os.arch()}`,
      node: process.version,
      runs,
      unit: 'ms, command to finished .excalidraw, .svg and .png. quick: ms with --quick, to one .png',
      rows,
    },
    null,
    1,
  ) + '\n',
);
console.table(rows);
