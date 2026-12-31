<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.webp">
    <img src="assets/banner-light.webp" alt="Unscribble. We taught your agent to draw. Now it can teach you. A hand-drawn jet engine, pulled apart." width="100%">
  </picture>
</p>

**Unscribble gives your AI agent a pen.** Ask how anything works, and get a hand-drawn 3D picture you can turn, or a short lesson. It's tiny and fast, because it's built on <picture><source media="(prefers-color-scheme: dark)" srcset="assets/rust-badge-dark.svg"><img src="assets/rust-badge-light.svg" alt="Rust" height="24" align="center"></picture>

```bash
npx skills add DarrenChan99/unscribble
```

[Try it in your browser](https://darrenchan99.github.io/unscribble/) · [Gallery](#gallery) · [Install](#install) · [For AI agents](AGENTS.md)

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/agents-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/agents-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/agents-dark.png">
    <img src="assets/agents-light.png" alt="Works with Claude Code, Codex, Cursor, GitHub Copilot, Antigravity, Grok, OpenCode, Zed, Warp, Kimi Code, Qwen Code and Mistral Vibe" width="100%">
  </picture>
</p>

<p align="center"><sub>Installs in all of these. Drawings tested in Claude Code and Codex. <a href="https://github.com/DarrenChan99/unscribble/issues">Tried another?</a></sub></p>

## Ask a question, get a drawing that doesn't suck

Want to really get it? Ask for a lesson instead.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/commands-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/commands-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-dark.webp">
    <img src="assets/commands-light.webp" alt="Two commands. Type /draw how a heart works, and you get a 3D drawing you can turn, cut open and change. Type /explain the phases of the moon, and you get a short lesson that lets you guess first, then shows you why." width="100%">
  </picture>
</p>

<a id="rust"></a>

## Built on <picture><source media="(prefers-color-scheme: dark)" srcset="assets/rust-badge-dark.svg"><img src="assets/rust-badge-light.svg" alt="Rust" height="38" align="center"></picture>

That's why it's so light and so fast. The 3D runs in a tiny engine on your own computer.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/light-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/light-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/light-dark.webp">
    <img src="assets/light-light.webp" alt="Built on Rust. The whole 3D core is 177 KB: 928 lines, with no libraries inside. A quick picture of a jet engine takes 0.3 seconds. It needs no image model, no graphics card and no extra API key, and quick pictures need no browser." width="100%">
  </picture>
</p>

<p align="center"><sub>Editable files and lessons do use a small browser. It downloads once, by itself. <a href="bench/README.md">How we measured</a>.</sub></p>

## Made with Haiku

The smallest Claude. One request. This drawing.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/small-model-dark.webp">
    <img src="assets/small-model-light.webp" alt="An electric motor pulled apart along one line: end cap with 6 bolts, bearing, shaft, magnets, copper coils, and housing with 16 fins. Drawn by Claude Haiku 5.5." width="100%">
  </picture>
</p>

<p align="center"><sub>Claude Haiku 5.5 wrote <a href="assets/src/models/haiku-motor.mjs">this file</a>. It's the best of eight subjects it finished. Small models don't always manage it.</sub></p>

## How the <picture><source media="(prefers-color-scheme: dark)" srcset="assets/rust-badge-dark.svg"><img src="assets/rust-badge-light.svg" alt="Rust" height="38" align="center"></picture> engine works

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/rust-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/rust-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/rust-dark.webp">
    <img src="assets/rust-light.webp" alt="The same jet engine three times. 9,000 surfaces go in as a wire mesh. 1.1 million pixels settle what hides what. 750 pen lines are left, 48 milliseconds later." width="100%">
  </picture>
</p>

1. **Build solids.** Your agent names the parts and their sizes. The engine makes them solid.
2. **Decide what hides what.** A depth buffer keeps the nearest surface at every pixel.
3. **Trace the borders.** It keeps the lines a person would ink: outlines, folds, and where parts meet.
4. **Join the strokes.** Broken pieces become long, smooth lines, like a hand would make.

The Rust core does the heavy 3D work. JavaScript does the layout, the words and the files around it. The same core runs in your terminal and in the page you turn. [Read the Rust](core/src).

## It's really 3D, so turn it

This isn't a flat picture. The engine holds a whole heart, back and all.

<p align="center">
  <a href="https://darrenchan99.github.io/unscribble/#heart"><picture>
    <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="docs/stills/heart-dark.webp">
    <source media="(prefers-reduced-motion: reduce)" srcset="docs/stills/heart-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/heart-dark.webp">
    <img src="assets/heart-light.webp" alt="A hand-drawn heart, cut open to show the blood flow, turning all the way around. From behind you see the outside of the heart and the big artery running down its back." width="640">
  </picture></a>
</p>

<p align="center"><b><a href="https://darrenchan99.github.io/unscribble/#heart">Drag the live one</a></b></p>

## Built for lightning-fast edits

Say what to change. Only that part changes.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/swap-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/swap-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/swap-dark.webp">
    <img src="assets/swap-light.webp" alt="Change one part of a drawing: make the fan red. GPT Astra’s image tool took 22 seconds. Unscribble took 0.2 seconds. The AI’s thinking time is left out of both." width="100%">
  </picture>
</p>

<p align="center"><sub>Both edits were asked for by the same AI, GPT-6.3 Astra. Tool time only: its thinking is left out of both. Ours is a quick picture. <a href="bench/README.md#changing-one-part">The test</a>.</sub></p>

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/yours-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/yours-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/yours-dark.webp">
    <img src="assets/yours-light.webp" alt="An espresso machine, three times. Every part has a name: boiler, piston, lever. Change it by asking: make the boiler green, and one line changes while the rest stays put. Or change it by hand: the file opens in Excalidraw." width="100%">
  </picture>
</p>

You also get an SVG and a PNG for your slides. Open the `.excalidraw` file at [excalidraw.com](https://excalidraw.com) to move or retype anything.

## Learn anything by guessing first

It's the Socratic method: a question first, then the answer. Type **`/explain`**, take a guess, and the picture shows you why.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/instead-teach-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/instead-teach-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/instead-teach-dark.webp">
    <img src="assets/instead-teach-light.webp" alt="The same question asked twice. First, a definition of gradient descent and a diagram made of slashes. Then a lesson that shows two balls on a 3D hill and asks where they will end up." width="100%">
  </picture>
</p>

Try one: [gradient descent](https://darrenchan99.github.io/unscribble/demos/explain-gradient-descent.html) · [the moon](https://darrenchan99.github.io/unscribble/demos/explain-moon.html) · [a neuron](https://darrenchan99.github.io/unscribble/demos/explain-neuron.html) · [how a key opens a lock](https://darrenchan99.github.io/unscribble/demos/explain-pin-tumbler-lock.html) · [a four-stroke engine](https://darrenchan99.github.io/unscribble/demos/explain-four-stroke-engine.html)

<details>
<summary>Why a drawing and a question?</summary>
<br>

A [review of 181 studies](https://par.nsf.gov/biblio/10637927) found large, consistent gains when text came with diagrams. In a [well-known experiment](https://pubmed.ncbi.nlm.nih.gov/16507066/), students who were tested on a passage remembered far more of it a week later than students who read it again. That is research on learning, not on this tool. It is why the tool does both.

The teaching style is inspired by [3Blue1Brown](https://www.3blue1brown.com) and [Veritasium](https://www.youtube.com/@veritasium). We're fans, not affiliated.

</details>

## Improvements over an image model

An image model gives you a picture. Unscribble gives you a 3D model with a drawing on top.

A few words are enough. The style is built in.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/words-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/words-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/words-dark.webp">
    <img src="assets/words-light.webp" alt="The same look, from 4 words or 64. With Unscribble you type /draw a jet engine, and get one cut open, with a title and labels. GPT Astra’s image tool gets close to that look with a 64-word prompt that spells out the outlines, colors, shading, labels and spacing." width="100%">
  </picture>
</p>

<p align="center"><sub>One test. It took four tries to get this close, and their picture is good too. <a href="bench/README.md#the-same-look">The test</a>.</sub></p>

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/moat-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/moat-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/moat-dark.webp">
    <img src="assets/moat-light.webp" alt="Four improvements. Change one part and only that part changes. You can turn it, because it is a real 3D model. It teaches too: you guess, drag and try, then it explains. The file is yours: small, plain text, and it works in Claude Code, Codex, Cursor and more." width="100%">
  </picture>
</p>

Want one very detailed picture that you won't change? An image model is a good choice.

## Gallery

Each of these started as a question. Click one to turn it.

<p align="center">
  <a href="https://darrenchan99.github.io/unscribble/demos/neural-network.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/neural-network-dark.webp"><img src="assets/neural-network-light.webp" alt="A trained network reading a handwritten 3, lighting up layer by layer" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/turbocharger.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/turbocharger-dark.webp"><img src="assets/turbocharger-light.webp" alt="A turbocharger cut open, exhaust on one side and fresh air on the other" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/watch.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/watch-dark.webp"><img src="assets/watch-light.webp" alt="A watch pulled apart into case, dial and gears" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/planetary-gearbox.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/planetary-gearbox-dark.webp"><img src="assets/planetary-gearbox-light.webp" alt="A sun gear driving three planets inside a fixed ring" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/stirling-engine.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/stirling-engine-dark.webp"><img src="assets/stirling-engine-light.webp" alt="Two pistons driving one crank" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/robot-dog.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/robot-dog-dark.webp"><img src="assets/robot-dog-light.webp" alt="A robot dog in mid-step" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/tesseract.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/tesseract-dark.webp"><img src="assets/tesseract-light.webp" alt="The 3D shadow of a turning four-dimensional cube" width="49%"></picture></a>
  <a href="https://darrenchan99.github.io/unscribble/demos/harmonic-drive.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/harmonic-drive-dark.webp"><img src="assets/harmonic-drive-light.webp" alt="A strain wave gear with a flexing cup" width="49%"></picture></a>
</p>

[See them all on one sheet of paper](https://darrenchan99.github.io/unscribble/), or read [the files behind them](examples).

## Make vertical videos

Ask **`/explain`** for "how an AI learns, as a 30-second Reel" and you get a vertical video, drawn on paper, with a cover and a caption.

<p align="center">
  <img src="assets/reel-ai.webp" alt="Red pen lines run back through a small neural network, then its answer rises into a mountain under the gold dots" width="48%">
  <img src="assets/reel-rocks.webp" alt="A pebble hits the air above Earth and bursts into hand-drawn flames" width="48%">
</p>

The network on the left is real. It trains when the file loads, and the red lines are its real mistakes going backward. A video takes about 25 seconds to make on a laptop, and needs `ffmpeg` (on a Mac, `brew install ffmpeg`).

```bash
npx unscribble examples reels/ai-learns
npx unscribble reel ai-learns.mjs
```

## Install

**Claude Code**

```
/plugin marketplace add DarrenChan99/unscribble
/plugin install unscribble@unscribble
```

**Codex, Cursor, Antigravity and others**

```bash
npx skills add DarrenChan99/unscribble
```

Then ask your agent to **`/draw`** how a jet engine works. That one is ready-made, so it comes back fastest.

You need Node 22.20 or newer. The first quick picture downloads about 16 MB. Editable files and lessons also need Excalidraw and a small copy of Chromium, about 450 MB of disk space, once.

### For AI agents

Read [AGENTS.md](AGENTS.md). It says which files to read and what to run. In short:

```bash
npx -y unscribble start draw "how a jet engine works"
npx -y unscribble start explain "why the moon has phases"
```

Each one prints `DONE` and the files, or the one page you need to make it.

### More

<details>
<summary>No agent? Draw one yourself</summary>
<br>

Copy an example:

```bash
npx unscribble examples jet-engine
```

Open `jet-engine.mjs` in any text editor. Change the first `'blue'` to `'green'` and save. Then:

```bash
npx unscribble draw jet-engine.mjs --quick
```

Open `jet-engine.view.png`. The fan is green now. This needs no browser and no AI.

</details>

<details>
<summary>Every command</summary>
<br>

```bash
npx unscribble examples jet-engine              # copy an example here
npx unscribble draw jet-engine.mjs --turn       # picture, editable file, and a page to turn it
npx unscribble draw jet-engine.mjs --quick      # only the picture, with no browser
npx unscribble draw jet-engine.mjs --paper      # the picture on grainy paper, like the videos, ready to post
npx unscribble watch jet-engine.mjs             # redraws each time you save
npx unscribble parts jet-engine.mjs             # the names you can change
npx unscribble edit jet-engine.mjs fan color=red
npx unscribble doctor                           # what is missing and how to fix it
```

</details>

<details>
<summary>What a drawing file looks like</summary>
<br>

```js
export default d => {
  d.setup({ message: 'A saddle curves up one way and down the other.' });
  d.title('A saddle bends two ways at once');
  d.scene3({ yaw: 40, pitch: 24 }, s => {
    s.surf((x, y) => [x, y, (x * x - y * y) / 2], { u: [-1, 1, 24], v: [-1, 1, 24], grid: [8, 8], name: 'chip', fill: 'yellow' });
    s.label('chip', 'Saddle', { note: 'the shape of a potato chip' });
  });
};
```

</details>

<details>
<summary>One request, four models</summary>
<br>

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/models-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/models-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/models-dark.webp">
    <img src="assets/models-light.webp" alt="One request, four models: the same hand-crank coffee grinder, cut open, drawn by GPT-6.3 Astra, Claude Sonnet 5.6, GPT-6.1 Terra and Claude Haiku 5.5." width="100%">
  </picture>
</p>

Each model got one sentence and the `/draw` skill, with a fresh agent and one session. These are all four results, not the best of many. [See the file each one wrote](assets/src/models).

</details>

<details>
<summary>Limits</summary>
<br>

- In the `.excalidraw` file, a 3D part is a flat drawing of one view.
- Very detailed scenes turn less smoothly. On an M1 Max, most examples redraw about 30 times a second as you drag, and the heart about 20.
- The checker finds messy, not wrong. Have someone who knows the subject look before you teach with a drawing.
- For a plain flowchart, other tools are faster. [We timed them](bench/README.md#when-another-tool-is-faster).

</details>

## License

MIT. Unscribble uses [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT) to render and export. It is not made by or affiliated with Excalidraw, Anthropic or any company whose agent is shown here. Their names and logos belong to them. The Rust logo is by the [Rust project](https://github.com/rust-lang/rust-artwork), used under [CC BY](https://creativecommons.org/licenses/by/4.0/) and recolored here. The Rust project and the Rust Foundation don't endorse Unscribble. Logo files come from [Simple Icons](https://github.com/simple-icons/simple-icons) and [Lobe Icons](https://github.com/lobehub/lobe-icons). The neural network was trained and tested on the UCI [Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits) data (Alpaydin and Kaynak, CC BY 4.0).

Every drawing on this page was made with Unscribble. The easiest way to help is to [add one](CONTRIBUTING.md) of something you know well. Like it? [A star](https://github.com/DarrenChan99/unscribble) helps other people find it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/mark-dark.svg">
    <img src="assets/brand/mark-light.svg" alt="" width="44">
  </picture>
  <br><sub>The logo is a drawing too. It is <a href="assets/src/marks.mjs">three solids and a pen</a>.</sub>
</p>
