#!/usr/bin/env node
// Change the project's name everywhere: node scripts/rename.mjs "New Name" [github-owner]
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const [name, owner] = process.argv.slice(2),
  pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
if (!name) {
  console.error('Usage: node scripts/rename.mjs "New Name" [github-owner]');
  process.exit(2);
}
const old = pkg.displayName,
  slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, ''),
  oldOwner = pkg.owner;
const swaps = [[old, name], [pkg.name, slug], ...(owner ? [[oldOwner, owner]] : [])];
let n = 0;
for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
  .trim()
  .split('\n')) {
  if (!/\.(md|json|mjs|js|html|css|yml|svg)$|^LICENSE$/.test(f) || !fs.existsSync(f)) continue;
  const was = fs.readFileSync(f, 'utf8'),
    now = swaps.reduce((t, [a, b]) => t.replaceAll(a, b), was);
  if (now !== was) {
    fs.writeFileSync(f, now);
    n++;
  }
}
console.log(
  `${old} is now ${name} (npm: ${slug}) in ${n} files. Pictures with the old name in them need redrawing: node assets/src/build.mjs`,
);
