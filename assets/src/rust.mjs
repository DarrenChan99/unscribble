// From the repo root: node assets/src/rust.mjs   What the Rust core does to one drawing, from its own data: the surfaces it is given, the depth it works out, the lines it keeps.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { launch, newKit, render } from '../../engine/draw.mjs';
import { core } from '../../engine/core.mjs';
import { Scene3 } from '../../engine/scene.mjs';
import jet from '../../examples/jet-engine.mjs';
import { bare } from '../../engine/bare.mjs';
import { paper, slate, ink, chalk } from './marks.mjs';
const { rows } = JSON.parse(fs.readFileSync(new URL('../../bench/engine.json', import.meta.url))),
  stat = rows['jet-engine'],
  font = fs.readFileSync(new URL('../../docs/excalifont.woff2', import.meta.url)).toString('base64');
const about = n =>
  n >= 1e6
    ? `${(n / 1e6).toFixed(1)} million`
    : n >= 1000
      ? `${Math.round(n / 1000)},000`
      : `${Math.round(n / 10) * 10}`;
const draw = theme => d => {
  d.setup({ theme, bg: theme === 'dark' ? slate : paper, pad: 0, message: 'A jet engine, cut open.' });
  bare(d, jet, { open: 0 }, { fit: [0, 0, 760, 520], yaw: 38, pitch: 16 });
};
let got;
const raster = Scene3.prototype.raster;
Scene3.prototype.raster = function (...a) {
  raster.apply(this, a);
  const { W, H } = this;
  got = {
    W,
    H,
    S: this.S,
    ox: this.ox,
    oy: this.oy,
    Z: core.depth(W * H).slice(),
    F: this.faces.map(f =>
      f.loops[0].map(q =>
        this.p(...q)
          .slice(0, 2)
          .map(v => +v.toFixed(1)),
      ),
    ),
  };
};
const b = await launch(),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'rust-'));
try {
  for (const theme of ['light', 'dark']) {
    const dark = theme === 'dark',
      { file } = await render(draw(theme), { theme, browser: b, out: tmp, name: theme }),
      g = got,
      pic = 'data:image/svg+xml;base64,' + fs.readFileSync(file + '.svg').toString('base64');
    let lo = 1e9,
      hi = -1e9;
    for (const z of g.Z)
      if (z > -1e8) {
        if (z < lo) lo = z;
        if (z > hi) hi = z;
      }
    const grey = Buffer.from(
      Uint8Array.from(g.Z, z => (z > -1e8 ? 1 + Math.round(((z - lo) / (hi - lo)) * 254) : 0)),
    ).toString('base64');
    const box = [g.ox, g.oy, g.W / g.S, g.H / g.S].join(' '),
      mesh = `<svg viewBox="${box}"><path fill="none" stroke="${dark ? '#8fb7d6' : '#33698f'}" stroke-width=".45" opacity=".55" d="${g.F.map(f => 'M' + f.map(q => q.join(' ')).join('L') + 'Z').join('')}"/></svg>`;
    for (const phone of [false, true]) {
      const p = await b.newPage({ viewport: { width: phone ? 640 : 1200, height: 400 }, deviceScaleFactor: 2 });
      await p.setContent(`<style>@font-face{font-family:E;src:url(data:font/woff2;base64,${font})}*{box-sizing:border-box}body{margin:0;background:${dark ? slate : paper};color:${dark ? chalk : ink};font:${phone ? 27 : 23}px/1.25 E}main{display:grid;grid-template-columns:${phone ? '1fr' : 'repeat(3,1fr)'};gap:${phone ? 30 : 26}px;padding:${phone ? '26px 24px' : '30px 30px 26px'}}figure{margin:0;${phone ? 'display:grid;grid-template-columns:330px 1fr;gap:22px;align-items:center' : 'text-align:center'}}svg,canvas,img{display:block;width:100%;height:${phone ? 214 : 262}px;object-fit:contain}b{display:block;font-weight:400;font-size:${phone ? 33 : 31}px}figcaption{${phone ? '' : 'margin-top:16px;'}color:${dark ? '#a3a39d' : '#6b675e'}}b{color:${dark ? chalk : ink}}figure:last-child b{color:${dark ? '#ff9d5c' : '#c2500a'}}</style>
      <main><figure>${mesh}<figcaption><b>${about(stat.faces)} surfaces</b>go in</figcaption></figure><figure><canvas width="${g.W}" height="${g.H}"></canvas><figcaption><b>${about(stat.pixels)} pixels</b>settle what hides what</figcaption></figure><figure><img src="${pic}"><figcaption><b>${about(stat.lines)} pen lines</b>are left, ${Math.round(stat.rust)} ms later</figcaption></figure></main>`);
      await p.evaluate(
        async ([s, dark]) => {
          const c = document.querySelector('canvas'),
            x = c.getContext('2d'),
            d = x.createImageData(c.width, c.height),
            g = atob(s),
            far = dark ? [38, 58, 78] : [214, 228, 238],
            near = dark ? [176, 220, 250] : [32, 74, 108];
          for (let i = 0; i < g.length; i++) {
            const v = g.charCodeAt(i);
            if (!v) continue;
            for (let k = 0; k < 3; k++) d.data[i * 4 + k] = far[k] + ((near[k] - far[k]) * v) / 255;
            d.data[i * 4 + 3] = 255;
          }
          x.putImageData(d, 0, 0);
          await document.fonts.ready;
          await document.querySelector('img').decode();
        },
        [grey, dark],
      );
      const png = path.join(tmp, 'x.png');
      await p.locator('main').screenshot({ path: png });
      execFileSync('cwebp', [
        '-quiet',
        '-q',
        '84',
        png,
        '-o',
        new URL(`../rust-${phone ? 'phone-' : ''}${theme}.webp`, import.meta.url).pathname,
      ]);
      await p.close();
    }
  }
} finally {
  await b.close();
  fs.rmSync(tmp, { recursive: true, force: true });
}
