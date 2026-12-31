// node assets/src/speed-card.mjs uses the last completed benchmark.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, ready, render } from '../../engine/draw.mjs';

await ready();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'speed-')),
  browser = await launch();
try {
  for (const theme of ['light', 'dark']) {
    const result = await render(new URL('speed.mjs', import.meta.url).pathname, {
      theme,
      name: theme,
      out: tmp,
      browser,
    });
    if (result.problems.length) throw Error(JSON.stringify(result.problems));
  }
  for (const theme of ['light', 'dark'])
    fs.copyFileSync(path.join(tmp, theme + '.png'), new URL('../speed-' + theme + '.png', import.meta.url));
} finally {
  await browser.close();
  fs.rmSync(tmp, { recursive: true });
}
process.exit(0);
