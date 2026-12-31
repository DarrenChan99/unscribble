#!/usr/bin/env node
// models.mjs   Draws assets/models-*.png (kept as .webp, also in docs/: cwebp -q 86): one request, one fresh agent per model. The files in models/ are what each model wrote, unedited but for the import path. Show all of them, not the best.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { launch, render } from '../../engine/draw.mjs';
const here = new URL('.', import.meta.url),
  read = f => fs.readFileSync(new URL(f, here)),
  logo = n =>
    read(`logos/${n}.svg`)
      .toString()
      .replace(/<title>.*?<\/title>/, ''),
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'models-'));
const models = [
  ['astra', 'GPT-6.3 Astra', 'openai'],
  ['sonnet', 'Claude Sonnet 5.6', 'claude'],
  ['terra', 'GPT-6.1 Terra', 'openai'],
  ['haiku', 'Claude Haiku 5.5', 'claude'],
];
const br = await launch();
try {
  for (const dark of [false, true]) {
    const theme = dark ? 'dark' : 'light',
      pics = {};
    for (const [m] of models)
      pics[m] = fs
        .readFileSync(
          (await render(new URL(`models/${m}.mjs`, here).pathname, { out: tmp, theme, name: `${m}-${theme}` })).file +
            '.png',
        )
        .toString('base64');
    for (const phone of [false, true]) {
      const pg = await br.newPage({
        viewport: { width: phone ? 600 : 1200, height: 800 },
        deviceScaleFactor: phone ? 1.5 : 2,
      });
      await pg.setContent(`<style>@font-face{font-family:E;src:url(data:font/woff2;base64,${read('../../docs/excalifont.woff2').toString('base64')})}
    *{box-sizing:border-box}body{margin:0;color:${dark ? '#e9ecef' : '#1e1e1e'};font:23px E}main{padding:${phone ? '20px 4px' : '48px 52px'}}h1{font-size:60px;line-height:1.05;font-weight:400;margin:0 0 12px}p{margin:0 0 30px;color:${dark ? '#a5abb2' : '#5c636a'}}
    ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:${phone ? '1fr' : '1fr 1fr'};gap:20px}li{padding:18px 20px 22px;border:2px solid ${dark ? '#495057' : '#1e1e1e'};border-radius:14px 20px 12px 22px/20px 12px 22px 14px;background:${dark ? '#1a1a1a' : '#fff'}}
    b{font-weight:400;display:flex;align-items:center;gap:12px;font-size:25px;margin-bottom:14px}b svg{width:32px;height:32px}img{display:block;width:100%;height:${phone ? 'auto' : '410px'};object-fit:contain}</style>
    <main><h1>One request. Four models.</h1><p>“Draw a hand-crank coffee grinder, cut open, with a slider that pulls it apart.”</p><ul>${models.map(([m, n, l]) => `<li><b>${logo(l)}${n}</b><img src="data:image/png;base64,${pics[m]}"></li>`).join('')}</ul></main>`);
      await pg.evaluate(() => document.fonts.load('20px E'));
      await pg
        .locator('main')
        .screenshot({
          path: new URL(`../models-${phone ? 'phone-' : ''}${theme}.png`, here).pathname,
          omitBackground: true,
        });
      await pg.close();
    }
  }
} finally {
  await br.close();
  fs.rmSync(tmp, { recursive: true });
}
process.exit(0);
