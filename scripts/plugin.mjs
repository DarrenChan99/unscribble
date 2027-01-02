#!/usr/bin/env node
// Make the small folder that plugin directories read: node scripts/plugin.mjs, then look in out/plugin.
// It runs the engine it ships with. The public repo's pictures and website stay out of it.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const OUT = 'out/plugin',
  FROM = [
    'cli.mjs',
    'engine',
    'examples',
    'skills',
    'core/src',
    'core/Cargo.toml',
    'core/Cargo.lock',
    'core/build.sh',
    'LICENSE',
    '.claude-plugin/plugin.json',
    '.claude-plugin/icon.png',
  ],
  RUN = 'node "${CLAUDE_PLUGIN_ROOT}/cli.mjs"';
fs.rmSync(OUT, { recursive: true, force: true });
const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '--', ...FROM], { encoding: 'utf8' })
  .trim()
  .split('\n');
for (const f of files) {
  const to = path.join(OUT, f);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (f.endsWith('.md'))
    fs.writeFileSync(
      to,
      fs
        .readFileSync(f, 'utf8')
        .replaceAll('npx -y unscribble', RUN)
        .replace("Don't look for the engine first: `npx` gets it.", 'The engine is inside this plugin.'),
    );
  else fs.copyFileSync(f, to);
}
const { name, version, type, license, engines, homepage } = JSON.parse(fs.readFileSync('package.json', 'utf8'));
fs.writeFileSync(
  path.join(OUT, 'package.json'),
  JSON.stringify({ name, version, type, license, engines, homepage }, null, 2) + '\n',
);
fs.writeFileSync(
  path.join(OUT, 'README.md'),
  `# Unscribble

Stop reading AI responses. Make it draw instead.

- \`/draw how a jet engine works\` makes a hand-drawn 3D picture you can turn, pull apart and edit in Excalidraw. It draws flowcharts and app diagrams too.
- \`/explain how a key opens a lock\` makes a short lesson that asks you to guess before it shows you why.

Try the drawings in your browser: ${homepage}

## What it does on your computer

- **Needs:** Node 22.20 or newer.
- **Writes:** the drawing files, in the folder you are working in.
- **Downloads, once:** the first drawing gets Excalidraw, a few drawing packages and a small copy of Chromium. They come from the npm registry and Playwright's download server, at exact versions listed in \`engine/setup.mjs\`. They go in a cache folder. \`doctor\` shows where it is and how to remove it.
- **Sends:** nothing. There is no account, API key or tracking, and drawings are made on your computer.

\`engine/core.wasm.mjs\` is compiled from the Rust source in \`core/src\` with \`core/build.sh\`.

This folder is built from https://github.com/DarrenChan99/unscribble. Report problems there. MIT license.
`,
);
// Directories refuse a command that downloads a package, and hold any other file over 256 KiB.
const bad = [];
for (const f of execFileSync('find', [OUT, '-type', 'f'], { encoding: 'utf8' }).trim().split('\n')) {
  if (/\.md$/.test(f) && /\bnpx\b/.test(fs.readFileSync(f, 'utf8'))) bad.push(`${f} still uses npx`);
  if (!/\.(png|webp|woff2)$/.test(f) && fs.statSync(f).size > 262144) bad.push(`${f} is over 256 KiB`);
}
if (bad.length) {
  console.error(bad.join('\n'));
  process.exit(1);
}
console.log(`${OUT}: ${files.length + 2} files, version ${version}`);
