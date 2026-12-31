// From the repo root: node assets/src/reels.mjs   The two moving pictures in the README, cut from the example reels. Needs ffmpeg and img2webp.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync as run } from 'node:child_process';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reels-'));
try {
  for (const [name, to, ...parts] of [
    ['ai-learns', 'reel-ai', [13.6, 17.4], [19.8, 26.6]],
    ['sunday-rocks', 'reel-rocks', [10.6, 17.6], [18.3, 22.3]],
  ]) {
    run('node', ['cli.mjs', 'reel', `examples/reels/${name}.mjs`, '--silent', '--out', tmp], { stdio: 'inherit' });
    const pick = parts.map(([a, b]) => `between(t,${a},${b})`).join('+');
    run('ffmpeg', [
      '-v',
      'error',
      '-i',
      path.join(tmp, name, name + '.mp4'),
      '-vf',
      `select='${pick}',crop=1080:1400:0:190,scale=440:-1:flags=lanczos`,
      '-fps_mode',
      'passthrough',
      path.join(tmp, `${to}-%04d.png`),
    ]);
    const frames = fs
      .readdirSync(tmp)
      .filter(f => f.startsWith(to + '-'))
      .sort()
      .filter((_, i) => i % 3 === 0)
      .map(f => path.join(tmp, f));
    run(
      'img2webp',
      ['-loop', '0', '-lossy', '-q', '45', '-m', '4', '-d', '100', ...frames, '-o', `assets/${to}.webp`],
      { stdio: 'ignore' },
    );
    console.log(to, frames.length, 'frames', Math.round(fs.statSync(`assets/${to}.webp`).size / 1024), 'KB');
  }
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
