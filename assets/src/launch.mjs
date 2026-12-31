// From repo root: node assets/src/launch.mjs <output folder> [jet watch lever key dog cycloidal-drive]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { launch, ready } from '../../engine/draw.mjs';
import { picture, lesson, open, frame } from './gallery.mjs';
const [out, ...names] = process.argv.slice(2);
if (!out) throw Error('Give an output folder for the clips.');
fs.mkdirSync(out, { recursive: true });
const ease = u => (1 - Math.cos(Math.PI * Math.min(1, Math.max(0, u)))) / 2;
const shots = {
  jet: [
    'jet-engine',
    'Inside a jet engine',
    9,
    u => {
      const turn = ease((u - 0.25) / 0.75);
      return [-4 + 57 * turn, -12 * turn, { open: Math.round(10 + 90 * ease(u / 0.65)) }];
    },
  ],
  watch: [
    'watch',
    'A mechanical watch',
    10,
    u => [
      -20 + 45 * ease(u),
      4 * ease(u),
      { open: Math.round(100 * ease((u - 0.15) / 0.7)), time: Math.round(60 * u) },
    ],
  ],
  lever: [
    'espresso-machine',
    'Inside an espresso machine',
    9,
    u => [-10 + 26 * ease(u), 6 * ease(u), { open: Math.round(6 + 94 * ease(u / 0.86)) }],
  ],
  key: [
    'pin-tumbler-lock',
    'What has to line up?',
    12,
    u => [0, 0, { p: Math.round(23 + 77 * ease(u / 0.54) + 90 * ease((u - 0.68) / 0.3)) }],
  ],
  'cycloidal-drive': [
    'cycloidal-drive',
    'Cycloidal drive',
    12,
    u => {
      const apart = ease((u - 0.49) / 0.46);
      return [
        -29 + 25 * apart,
        -12 + 16 * apart,
        { input: Math.round(720 * ease(u / 0.49)), open: Math.round(82 * apart) },
      ];
    },
  ],
  dog: ['robot-dog', 'A robot dog in mid-step', 7, u => [-15 + 82 * ease(u), -8 + 21 * ease(u)]],
};
const fps = 24;
async function record(br, name, width) {
  const [src, title, seconds, pose] = shots[name],
    square = width === 1080;
  const html = name === 'key' ? await lesson(src) : await picture('examples/' + src + '.mjs');
  const pg = await open(br, html, 'light', width, 1080, title);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'clip-'));
  try {
    const half = (seconds * fps) / 2;
    const poses = Array.from({ length: half + 1 }, (_, i) => pose(i / half));
    const side = !square && name !== 'key';
    await pg.addStyleTag({
      content: `
      body{padding:${square ? '18px 20px 32px' : '68px 100px'}}
      body:after{font-size:58px;margin-top:12px}
      ${
        side
          ? `
        body{display:grid;grid-template:1fr / 30% 1fr;gap:28px;padding:52px 94px 52px 194px}
        svg{grid-area:1/2;height:100%}
        body:after{align-self:center;text-align:left;font-size:78px;line-height:1.14;margin:0;text-wrap:balance}
      `
          : ''
      }`,
    });
    await frame(
      pg,
      poses.filter((_, i) => i % 6 === 0),
    );
    const file = i => path.join(dir, String(i).padStart(4, '0') + '.jpg');
    const saved = new Map();
    for (const [i, p] of poses.entries()) {
      const k = JSON.stringify(p);
      if (saved.has(k)) fs.linkSync(saved.get(k), file(i));
      else {
        await pg.evaluate(q => window.view.set(...q), p);
        await pg.screenshot({ path: file(i), type: 'jpeg', quality: 97 });
        saved.set(k, file(i));
      }
      if (i && i < half) fs.linkSync(file(i), file(2 * half - i));
    }
    const to = path.join(out, name + (square ? '-square' : '') + '.mp4');
    execFileSync('ffmpeg', [
      '-v',
      'error',
      '-y',
      '-framerate',
      String(fps),
      '-i',
      path.join(dir, '%04d.jpg'),
      '-an',
      '-c:v',
      'libx264',
      '-threads',
      '3',
      '-crf',
      '16',
      '-pix_fmt',
      'yuv420p',
      '-movflags',
      '+faststart',
      to,
    ]);
    console.log(to, fs.statSync(to).size);
  } finally {
    await pg.close();
    fs.rmSync(dir, { recursive: true });
  }
}
await ready();
const br = await launch();
try {
  for (const name of names.length ? names : Object.keys(shots)) {
    await record(br, name, 1920);
    if (['jet', 'watch', 'cycloidal-drive'].includes(name)) await record(br, name, 1080);
  }
} finally {
  await br.close();
}
process.exit(0);
