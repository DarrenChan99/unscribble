#!/usr/bin/env node
// agents.mjs   Draws assets/agents-*.png, light and dark, wide and for phones. The site keeps a copy in docs/. They show the agents these skills install in.
// List an agent only after `npx skills add <this repo> --agent <id>` put both skills in place.
import fs from 'node:fs';
import { launch } from '../../engine/draw.mjs';
const here = new URL('.', import.meta.url),
  read = f => fs.readFileSync(new URL(f, here)),
  logo = n =>
    read(`logos/${n}.svg`)
      .toString()
      .replace(/<title>.*?<\/title>/, '')
      .replace(/id="([^"]+)"/g, `id="${n}-$1"`)
      .replace(/url\(#/g, `url(#${n}-`);
const agents = [
  ['claude', 'Claude Code'],
  ['openai', 'Codex'],
  ['cursor', 'Cursor'],
  ['githubcopilot', 'GitHub Copilot'],
  ['antigravity', 'Antigravity'],
  ['grok', 'Grok'],
  ['opencode', 'OpenCode'],
  ['kimi', 'Kimi Code'],
  ['qwen', 'Qwen Code'],
  ['mistral', 'Mistral Vibe'],
];
const br = await launch();
try {
  for (const phone of [false, true])
    for (const dark of [false, true]) {
      const pg = await br.newPage({ viewport: { width: phone ? 600 : 1200, height: 600 }, deviceScaleFactor: 2 });
      await pg.setContent(`<style>
  body{margin:0;color:${dark ? '#e9ecef' : '#1e1e1e'}}main{padding:${phone ? '6px 0' : '10px 0'}}
  ul{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(${agents.length},1fr);justify-items:center}svg{display:block;width:${phone ? 34 : 42}px;height:${phone ? 34 : 42}px}</style>
  <main><ul>${agents.map(([i]) => `<li>${logo(i)}</li>`).join('')}</ul></main>`);
      await pg
        .locator('main')
        .screenshot({
          path: new URL(`../agents-${phone ? 'phone-' : ''}${dark ? 'dark' : 'light'}.png`, here).pathname,
          omitBackground: true,
        });
      await pg.close();
    }
} finally {
  await br.close();
}
