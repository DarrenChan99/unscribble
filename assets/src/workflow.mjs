// From the repo root: node assets/src/workflow.mjs   Ask, get a drawing, change it: the whole workflow, for the README. Needs cwebp.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import { launch, render } from '../../engine/draw.mjs'; import jet from '../../examples/jet-engine.mjs'; import { bare } from '../../engine/bare.mjs'; import { paper, slate } from './marks.mjs';
const K = 2; // drawn at twice the size, so the engine keeps its fine lines
const flow = (theme, phone) => d => {
  d.setup({ theme, bg: theme === 'dark' ? slate : paper, pad: 44, message: 'You ask in one line, it draws, and you change it by asking again.', rules: { showWidth: 2200 } });
  const at = i => phone ? [0, i * 244] : [i * 356, 0], T = (x, y, words, size, o = {}) => d.text(x * K, y * K, words, { size: size * K, ...o }), W = 290;
  const step = (i, head) => { const [x, y] = at(i); T(x, y, `${i + 1}  ${head}`, phone ? 28 : 25, { color: 'blue' }); return [x, y + 50]; };
  const say = (x, y, words, id) => d.box(id, x * K, y * K, W * K, 52 * K, words, { fill: 'blue', size: 19 * K });
  const show = ([x, y], h, open, red) => bare({ scene3: (o, f) => d.scene3(o, s => f(new Proxy(s, { get: (o, k) => typeof o[k] === 'function' ? (...a) => o[k](...a.map(v => red && v?.name === 'fan' ? { ...v, fill: theme === 'dark' ? '#c94a4a' : '#ff8f8f' } : v)) : o[k] }))) }, jet, { open }, { fit: [x * K, y * K, W * K, h * K], yaw: 38, pitch: 17 });
  let p = step(0, 'Ask'); say(p[0], p[1] + 6, '/draw how a jet engine works', 'draw'); T(p[0] + W / 2, p[1] + 68, 'or', 19, { color: 'mute', align: 'center' }); say(p[0], p[1] + 100, '/explain gradient descent', 'explain');
  show(step(1, 'It draws'), 184, 0); p = step(2, 'You change it'); say(p[0], p[1] + 6, '“make the fan red”', 'change'); show([p[0], p[1] + 66], phone ? 140 : 122, 0, true);
  if (!phone) for (const i of [0, 1]) d.freeArrow([[(i * 356 + W + 14) * K, 134 * K], [(i * 356 + 342) * K, 134 * K]], { width: 3 });
};
const b = await launch(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'flow-'));
try { for (const phone of [false, true]) for (const theme of ['light', 'dark']) { const name = (phone ? 'phone-' : '') + theme, r = await render(flow(theme, phone), { theme, browser: b, out: tmp, name }); r.problems.forEach(p => console.log(p.msg)); execFileSync('cwebp', ['-quiet', '-q', '88', '-resize', phone ? '1000' : '2200', '0', r.file + '.png', '-o', fileURLToPath(new URL(`../workflow-${name}.webp`, import.meta.url))]); } } finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
