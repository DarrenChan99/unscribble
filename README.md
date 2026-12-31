<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.webp">
    <img src="assets/banner-light.webp" alt="Unscribble. We taught your agent to draw. Now it can teach you. A hand-drawn jet engine, pulled apart." width="100%">
  </picture>
</p>

**Unscribble gives your AI agent a pen.** Ask Claude Code, Codex or another agent how anything works. You get a hand-drawn 3D picture you can take apart, or a short lesson that quizzes you. It's fast and tiny, because the 3D core is written in Rust.

```bash
npx skills add DarrenChan99/unscribble
```

[Try it in your browser](https://darrenchan99.github.io/unscribble/) · [Why Rust](#a-rust-core-that-draws-in-48-milliseconds) · [Gallery](#gallery) · [Install](#install)

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/agents-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/agents-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/agents-dark.png">
    <img src="assets/agents-light.png" alt="Works with Claude Code, Codex, Gemini CLI, Cursor, GitHub Copilot, Grok, OpenCode, Windsurf, Kimi Code, Qwen Code, Mistral Vibe and Cline" width="100%">
  </picture>
</p>

<p align="center"><sub>Installs in all of these. Drawings tested in Claude Code and Codex. <a href="https://github.com/DarrenChan99/unscribble/issues">Tried another?</a></sub></p>

## Ask one question, get a drawing or a lesson

Type one of these to your agent, the same way you ask it anything else.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/commands-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/commands-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/commands-dark.webp">
    <img src="assets/commands-light.webp" alt="Two commands. Type /draw how a heart works, and you get a 3D drawing you can turn, cut open and change. Type /explain the phases of the moon, and you get a short lesson that lets you guess first, then shows you why." width="100%">
  </picture>
</p>

## A Rust core that draws in 48 milliseconds

A 3D model is a tangle of thousands of surfaces. The hard part of drawing it by hand is knowing which lines to leave out. We wrote a small engine in Rust, from scratch, that does only that.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/rust-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/rust-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/rust-dark.webp">
    <img src="assets/rust-light.webp" alt="The same jet engine three times. 9,000 surfaces go in, 1.1 million pixels settle what hides what, and 750 pen lines are left, 48 milliseconds later." width="100%">
  </picture>
</p>

So it doesn't need a strong computer. Your agent writes a short text file, and the engine does the rest on your machine.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/light-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/light-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/light-dark.webp">
    <img src="assets/light-light.webp" alt="The whole 3D core is 94 KB: 457 lines of Rust, with no libraries inside. A jet engine goes from file to finished picture in 0.34 seconds on a fast Mac, an M1 Max, and in 2.2 seconds when the same Mac is held to its slow cores. It needs no image model, no graphics card, no extra API key and no browser." width="100%">
  </picture>
</p>

<p align="center"><sub>Times are for one picture with <code>--quick</code>. Your agent's writing time is extra. <a href="bench/README.md">How we measured</a>.</sub></p>

**Small AI models can draw with it too.** The engine does the hard geometry, so the model only has to describe the parts. Claude Haiku 5.5, a small and cheap model, wrote [the file for this motor](assets/src/models/haiku-motor.mjs):

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/small-model-dark.webp">
    <img src="assets/small-model-light.webp" alt="An electric motor pulled apart along one axis: end cap, bearing, shaft, rotor with 14 magnets, stator with 12 copper coils, and housing. Drawn by Claude Haiku 5.5." width="100%">
  </picture>
</p>

<p align="center"><sub>This was the best of the eight subjects it finished. Small models don't always manage it.</sub></p>

<details>
<summary>What those 457 lines do</summary>
<br>

1. **Settle what's in front.** Every surface goes into a depth map of about a million pixels.
2. **Find the shapes.** Each patch of color is traced back into a clean outline, ready to fill and shade.
3. **Pick the lines.** It walks every border and keeps what a person would ink: outlines, folds, and where parts meet.
4. **Draw like a hand.** Broken pieces join into one long stroke. Pixel stairs become smooth curves, and sharp corners stay sharp.
5. **Place the labels.** It finds the clearest spot on each part to point at.

It is built as WebAssembly, so the same core runs in your terminal and in the page you turn. JavaScript does the work around it: the layout, the words and the files. We time the core on all 28 of our 3D examples, 21 runs each. [Read the Rust](core/src/lib.rs).

</details>

## Make a drawing that's yours to change

Here is the heart from above, being turned. [Turn it yourself](https://darrenchan99.github.io/unscribble/demos/heart.html).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/heart-dark.webp">
    <img src="assets/heart-light.webp" alt="A hand-drawn heart, cut open, with arrows for blood flow, turning from side to side" width="640">
  </picture>
</p>

You own what you make. It's a file on your computer that you can keep, share and change.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/yours-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/yours-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/yours-dark.webp">
    <img src="assets/yours-light.webp" alt="Three ways a drawing is yours. Every part has a name, like boiler, piston and lever. Change it by asking: make the boiler green, and one line changes while the rest stays put. Or change it by hand: the file opens in Excalidraw." width="100%">
  </picture>
</p>

You also get an SVG and a PNG, ready for your slides or notes. Open the `.excalidraw` file at [excalidraw.com](https://excalidraw.com) to move, recolor or retype anything.

## Learn anything by guessing first

Think of the last thing you asked an AI to explain. You read the whole answer. Did you get it?

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/instead-teach-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/instead-teach-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/instead-teach-dark.webp">
    <img src="assets/instead-teach-light.webp" alt="The same question asked twice. First, a definition of gradient descent and a diagram made of slashes. Then a lesson that shows two balls on a 3D hill and asks where they will end up." width="100%">
  </picture>
</p>

**`/explain`** makes a lesson about your question. You guess. The picture moves and shows you why. Then you get the controls, and one new case to check yourself on. It's one page, and it works offline.

Try one: [gradient descent](https://darrenchan99.github.io/unscribble/demos/explain-gradient-descent.html) · [the moon](https://darrenchan99.github.io/unscribble/demos/explain-moon.html) · [a neuron](https://darrenchan99.github.io/unscribble/demos/explain-neuron.html) · [how a key opens a lock](https://darrenchan99.github.io/unscribble/demos/explain-pin-tumbler-lock.html) · [a four-stroke engine](https://darrenchan99.github.io/unscribble/demos/explain-four-stroke-engine.html)

<details>
<summary>Why a drawing and a question?</summary>
<br>

A [review of 181 studies](https://par.nsf.gov/biblio/10637927) found large, consistent gains when text came with diagrams. In a [well-known experiment](https://pubmed.ncbi.nlm.nih.gov/16507066/), students who were tested on a passage remembered far more of it a week later than students who read it again. That is research on learning, not on this tool. It is why the tool does both.

The teaching style is inspired by [3Blue1Brown](https://www.3blue1brown.com) and [Veritasium](https://www.youtube.com/@veritasium). We're fans, not affiliated.

</details>

## Why not use an image model?

An image model paints pixels that look right. Unscribble builds the thing in 3D, then draws it.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/moat-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/moat-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/moat-dark.webp">
    <img src="assets/moat-light.webp" alt="Five differences. Worked out, not guessed: gear teeth fit and hidden lines are hidden. There is a back to it: it is solid, so you can walk around it. It checks its own work: it finds overlapping words before you do. It teaches by asking: you guess, drag and try, then it explains. It stays yours: one small text file that works in Claude Code, Codex, Cursor and more." width="100%">
  </picture>
</p>

Words are typed, not painted, so they're spelled the way they were written. The checker finds messy, not wrong, so have someone who knows the subject look before you teach with a drawing.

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

## Install

**Claude Code**

```
/plugin marketplace add DarrenChan99/unscribble
/plugin install unscribble@unscribble
```

**Codex, Cursor, Gemini CLI and others**

```bash
npx skills add DarrenChan99/unscribble
```

Then ask your agent to **`/draw`** how a jet engine works. That one is ready-made, so it comes back fastest.

You need Node 22.20 or newer. The first quick picture downloads about 16 MB. The editable files and lessons also need Excalidraw and a small copy of Chromium, about 450 MB of disk space, once.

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
- Very detailed scenes turn less smoothly. On an M1 Max most examples redraw about 30 times a second as you drag, and the heart about 20.
- For a plain flowchart, other tools are faster. [We timed them](bench/README.md#when-another-tool-is-faster).

</details>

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

## License

MIT. Unscribble uses [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT) to render and export. It is not made by or affiliated with Excalidraw, Anthropic or any company whose agent is shown here. Their names and logos belong to them. Logo files come from [Simple Icons](https://github.com/simple-icons/simple-icons) and [Lobe Icons](https://github.com/lobehub/lobe-icons). The neural network was trained and tested on the UCI [Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits) data (Alpaydin and Kaynak, CC BY 4.0).

Every drawing on this page was made with Unscribble. The easiest way to help is to [add one](CONTRIBUTING.md) of something you know well. Like it? [A star](https://github.com/DarrenChan99/unscribble) helps other people find it.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/mark-dark.svg">
    <img src="assets/brand/mark-light.svg" alt="" width="44">
  </picture>
  <br><sub>The logo is a drawing too. It is <a href="assets/src/marks.mjs">three solids and a pen</a>.</sub>
</p>
