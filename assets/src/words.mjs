#!/usr/bin/env node
// Every measured number, and the words that describe each README picture. The site uses them too.
// Numbers come from bench/engine.json (node bench/engine.mjs) and bench/compare.json (timed by hand). Nothing else repeats them.
// node assets/src/words.mjs   puts the words below into README.md as alt text
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const json = f => JSON.parse(fs.readFileSync(new URL(`../../bench/${f}.json`, import.meta.url))),
  { middle, rows } = json('engine'),
  jet = rows['jet-engine'];
export const EDIT = json('compare').edit;
export const NUM = {
  quick: json('compare').quick,
  kb: Math.round(middle.wasmBytes / 1000),
  lines: middle.rustLines.toLocaleString('en'),
  ms: Math.round(jet.rust),
  surfaces: Math.round(jet.faces / 1000) + ',000',
  pixels: (jet.pixels / 1e6).toFixed(1) + ' million',
  strokes: Math.round(jet.lines / 10) * 10,
};
export const ALT = {
  commands:
    'Two commands. Type /draw how a heart works, and you get a 3D drawing you can turn, cut open and change. Type /explain the phases of the moon, and you get a short lesson that lets you guess first, then shows you why.',
  light: `The whole 3D engine is ${NUM.kb} KB: ${NUM.lines} lines, with no libraries inside. A quick picture of a jet engine takes ${NUM.quick} seconds. It needs no image model, no graphics card and no extra API key, and quick pictures need no browser.`,
  swap: `Change one part of a drawing: ${EDIT.ask}. ${EDIT.imageModelName} with Unscribble took ${EDIT.unscribble} seconds. ${EDIT.imageModelName} with its own image tool took ${EDIT.imageModel} seconds. Both times run from asking to the finished picture.`,
  'small-model':
    'An electric motor pulled apart along one line: end cap with 6 bolts, bearing, shaft, magnets, copper coils, and housing with 16 fins. Drawn by Claude Haiku 5.5.',
  rust: `The same jet engine three times. ${NUM.surfaces} surfaces go in as a wire mesh. ${NUM.pixels} pixels settle what hides what. ${NUM.strokes} pen lines are left, ${NUM.ms} milliseconds later.`,
  heart:
    'A hand-drawn heart, cut open to show the blood flow, turning all the way around. From behind you see the outside of the heart and the big artery running down its back.',
  'web-app':
    'A full-stack app as a diagram. A user opens a Next.js page, which asks an API for data. Both run on Vercel. The API uses Clerk for sign-in, Neon for data, Claude for answers, Stripe for payments and Resend for receipts.',
  'agent-loop':
    'How a coding agent goes from one prompt to a live app. It reads your files, edits the code and runs the tests, again and again until they pass. Then GitHub shows the changes, you say yes, and Vercel puts it online.',
  yours:
    'An espresso machine, three times. Every part has a name: boiler, piston, lever. Change it by asking: make the boiler green, and one line changes while the rest stays put. Or change it by hand: the file opens in Excalidraw.',
  teach:
    'A lesson about the Moon, in two steps. First a question mark: the lesson asks when we will see the whole lit half of the Moon, and your guess is circled. Then the question turns into a lit bulb: the Moon has moved to the far side of Earth, and the lesson shows a full moon and says why.',
  words:
    'The same look: 4 words vs 64 words. With Unscribble you type /draw a jet engine, and get one cut open, with a title and labels. GPT Astra’s image tool gets close to that look with a 64-word prompt that spells out the outlines, colors, shading, labels and spacing.',
  moat: 'Features, numbered 1 to 4. Change one part and only that part changes. You can turn it, because it is a real 3D model. It teaches too: you guess, drag and try, then it explains. You can edit it by asking, by hand or in Excalidraw, and it works in Claude Code, Codex, Cursor and more.',
};
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const f = new URL('../../README.md', import.meta.url),
    was = fs.readFileSync(f, 'utf8');
  let now = was;
  for (const [n, words] of Object.entries(ALT)) {
    const at = new RegExp(`(<img src="assets/${n}-light\\.webp" alt=")[^"]*`),
      next = now.replace(at, (_, a) => a + words);
    if (!at.test(now)) console.log(`README.md has no picture called ${n}`);
    now = next;
  }
  fs.writeFileSync(f, now);
  console.log(now === was ? 'README.md was up to date' : 'README.md has the new words');
}
