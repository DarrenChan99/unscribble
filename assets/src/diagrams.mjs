// The diagrams shown on the README and the site: node assets/src/diagrams.mjs [file.mjs=name ...]   Needs cwebp.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, render } from '../../engine/draw.mjs';

const at = p => fileURLToPath(new URL(p, import.meta.url));
const args = process.argv.slice(2).map(a => a.split('='));
const list = args.length ? args : ['web-app', 'agent-loop'].map(n => [at(`../../examples/${n}.mjs`), n]);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'diagrams-'));
const browser = await launch();
try {
  for (const [file, name] of list)
    for (const theme of ['light', 'dark']) {
      const { file: out, problems } = await render(file, { out: tmp, theme, browser });
      if (problems.length) throw Error(`${name} ${theme}: ${problems[0].msg}`);
      const to = at(`../${name}-${theme}.webp`);
      execFileSync('cwebp', ['-quiet', '-q', '88', '-resize', '1600', '0', out + '.png', '-o', to]);
      console.log(`${name}-${theme}.webp ${fs.statSync(to).size >> 10} KB`);
    }
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(0);
