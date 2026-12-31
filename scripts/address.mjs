#!/usr/bin/env node
// Change the site's public address everywhere: node scripts/address.mjs https://your-site.vercel.app
// The one place it is set is "homepage" in package.json. This changes that, then every copy of the old one.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const text = fs.readFileSync('package.json', 'utf8'),
  old = JSON.parse(text).homepage;
let url;
try {
  url = new URL(process.argv[2]);
} catch {}
if (!/^https?:$/.test(url?.protocol)) {
  console.error(`The address is ${old}\nUsage: node scripts/address.mjs https://your-site.vercel.app`);
  process.exit(2);
}
const now = (url.origin + url.pathname).replace(/\/*$/, '/'),
  any = new RegExp([old, encodeURIComponent(old)].map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi');
let n = 0; // capitals don't matter in a host name
for (const f of execFileSync('git', ['ls-files', '-co', '--exclude-standard'], { encoding: 'utf8' })
  .trim()
  .split('\n')) {
  if (!/\.(md|json|mjs|js|html|yml|txt)$/.test(f) || !fs.existsSync(f)) continue;
  const was = fs.readFileSync(f, 'utf8'),
    next = was.replace(any, m => (m.includes('%3A') ? encodeURIComponent(now) : now));
  if (next !== was) {
    fs.writeFileSync(f, next);
    n++;
  }
}
console.log(`${old} is now ${now} in ${n} files.`);
