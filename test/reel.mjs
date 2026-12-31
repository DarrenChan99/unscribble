// The short videos: every step of every example draws, comes out the same twice, and stays pen on paper.
import assert from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FX } from '../engine/fx.mjs';
import { MOODS, backdrop } from '../engine/back.mjs';
import { ready, RT, req } from '../engine/draw.mjs';
import { fonts } from '../engine/quick.mjs';
import { painter } from '../engine/reel.mjs';
const all = t => {
    const x = new FX(t);
    x.fire(200, 500, -47, 300, 40, t);
    x.burst(200, 400, 0.3);
    x.globe(270, 470, 120, 30);
    x.rock(100, 100, 60, t, { detail: 2, heat: 0.5 });
    x.streak([0, 0], [200, 200], 0.7);
    x.rush(270, 400, t);
    x.shine(100, 100, 30, '#000000', t);
    x.ball(50, 50, 40, '#ff0000');
    x.inside(
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      () => {},
    );
    return x.front;
  },
  svg =
    all(1.3) +
    Object.keys(MOODS)
      .map(mood => backdrop({ mood }))
      .join('');
assert.doesNotMatch(svg, /Gradient|blur|blend/, 'ink and flat color only');
assert.doesNotMatch(svg, /NaN|undefined/);
assert.equal(all(1.3), all(1.3));
assert.notEqual(all(1.3), all(1.6), 'effects move');
assert.doesNotMatch(svg, /<g clip[^>]*><\/g>/, 'an empty clipped group stops the renderer');
await ready();
await fonts(RT, req);
{
  const out = fs.mkdtempSync(path.join(os.tmpdir(), 'paper-'));
  try {
    const r = spawnSync(
      process.execPath,
      [
        fileURLToPath(new URL('../cli.mjs', import.meta.url)),
        'draw',
        fileURLToPath(new URL('../examples/heart.mjs', import.meta.url)),
        '--paper',
        '--out',
        out,
      ],
      { encoding: 'utf8' },
    );
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.ok(fs.statSync(path.join(out, 'heart.paper.png')).size > 1e6);
    console.log('ok   a drawing on paper');
  } finally {
    fs.rmSync(out, { recursive: true, force: true });
  }
}
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../examples/reels');
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.mjs'))) {
  const P = await painter(path.join(dir, f)),
    T = P.reel.beats.map((_, i) => ({ from: i * 3, len: 3, voice: 2.8 })),
    at = t => P.frame(T, t, { scale: 0.25 }).pixels;
  const looks = P.reel.beats.map((_, i) => [0.05, 0.8, 1.6, 2.9].map(o => at(i * 3 + o)));
  assert.ok(looks[0][2].equals(at(1.6)), f + ': the same moment comes out the same');
  assert.ok(
    looks.every(l => !l[0].equals(l[2])),
    f + ': every step moves',
  );
  assert.match(P.reel.source, /^https:/);
  console.log(`ok   ${f}: ${P.reel.beats.length} steps`);
}
