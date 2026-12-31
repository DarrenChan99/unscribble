// node assets/src/edit.mjs from the repo root
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { launch } from '../../engine/draw.mjs';
import { picture, open, frame } from './gallery.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fan-')),
  copy = path.join(dir, 'jet-engine.mjs');
const original = 'examples/jet-engine.mjs';
fs.copyFileSync(original, copy);
execFileSync(process.execPath, ['engine/edit.mjs', copy, 'fan', 'color=red', '--save-only'], { stdio: 'inherit' });
const br = await launch();
try {
  const before = await picture(original),
    after = await picture(copy);
  for (const theme of ['light', 'dark']) {
    const pages = [];
    for (const html of [before, after]) {
      const pg = await open(br, html, theme, 760, 520, '');
      const view = [16, -4, { open: 24 }];
      await frame(pg, [view]);
      pages.push(pg);
    }
    const [a, b] = pages;
    const art = await b.evaluate(() => document.querySelector('svg').outerHTML);
    await a.setViewportSize({ width: 1600, height: 710 });
    await a.evaluate(art => {
      const left = document.querySelector('svg');
      if (left.outerHTML === art) throw Error('No visible edit');
      document.body.replaceChildren(left);
      left.insertAdjacentHTML('afterend', art);
      document.body.insertAdjacentHTML('afterbegin', '<header>“Make the fan <span>red</span>.”</header>');
      document.body.insertAdjacentHTML('beforeend', '<div>Before</div><div>After</div>');
    }, art);
    await a.addStyleTag({
      content: `body{display:grid;grid-template:100px 1fr 70px / 1fr 1fr;gap:12px 58px;text-align:center;padding:24px 36px}
      body:after{content:none}body>:not(svg){display:block!important}header{grid-column:span 2;font-size:62px}
      span{color:${theme === 'light' ? '#c92a2a' : '#ff8787'}}div{font-size:44px}svg{height:100%}`,
    });
    const png = path.join(dir, theme + '.png');
    await a.screenshot({ path: png });
    execFileSync('cwebp', ['-quiet', '-q', '88', png, '-o', 'assets/edit-' + theme + '.webp']);
    for (const pg of pages) await pg.close();
  }
} finally {
  await br.close();
  fs.rmSync(dir, { recursive: true });
}
process.exit(0);
