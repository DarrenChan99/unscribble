<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/banner-dark.png">
    <img src="assets/banner-light.png" alt="Unscribble. We taught your agent to draw. Now it can teach you. A hand-drawn jet engine, pulled apart." width="100%">
  </picture>
</p>

Ask how anything works. Instead of a wall of text, you get a hand-drawn picture you can take apart, or a short lesson that asks you questions back.

```bash
npx skills add DarrenChan99/unscribble
```

[Try it in your browser](https://DarrenChan99.github.io/unscribble/) · [Gallery](#gallery) · [Lessons](#and-it-can-teach-you) · [The Rust core](#what-happens-in-48-milliseconds)

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/agents-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/agents-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/agents-dark.png">
    <img src="assets/agents-light.png" alt="Works with Claude Code, Codex, Gemini CLI, Cursor, GitHub Copilot, Grok, OpenCode, Windsurf, Kimi Code, Qwen Code, Mistral Vibe and Cline" width="100%">
  </picture>
</p>

<p align="center"><sub>Installs in all of these. Drawings tested in Claude Code and Codex. <a href="https://github.com/DarrenChan99/unscribble/issues">Tried another?</a></sub></p>

## Two commands

| Type this | Get this |
| --- | --- |
| **`/draw`** how a jet engine works | A hand-drawn 3D picture you can turn, pull apart and edit |
| **`/explain`** gradient descent | A short lesson that asks you first, then shows you why |
| **`/explain`** how an AI learns, as a 30-second Reel | A vertical video, drawn on paper |

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/workflow-phone-dark.webp">
    <source media="(max-width: 600px)" srcset="assets/workflow-phone-light.webp">
    <source media="(prefers-color-scheme: dark)" srcset="assets/workflow-dark.webp">
    <img src="assets/workflow-light.webp" alt="1, ask with /draw or /explain. 2, it draws. 3, you change it by saying so: make the fan red." width="100%">
  </picture>
</p>

## And it makes the video

Ask for "a 30-second Reel on how an AI learns" and you get a vertical video, drawn on paper, with its cover and caption. The network on the left is a real one: it trains when the file loads, and the red lines are its real mistakes going backward.

<p align="center">
  <img src="assets/reel-ai.webp" alt="Red pen lines run back through a small neural network, then its answer rises into a mountain under the gold dots" width="48%">
  <img src="assets/reel-rocks.webp" alt="A pebble hits the air above Earth and bursts into hand-drawn flames" width="48%">
</p>

```bash
npx unscribble examples reels/ai-learns
npx unscribble reel ai-learns.mjs
```

No video editor and no stock footage. It takes about 25 seconds to make on a laptop, and needs `ffmpeg`. Change any line and make it again.

## It can draw

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/instead-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/instead-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/instead-dark.png">
    <img src="assets/instead-light.png" alt="The same question answered twice. First, four paragraphs about planetary gearboxes. Then one labelled drawing with the parts lifted apart." width="100%">
  </picture>
</p>

Your agent has read every textbook, and it answers in paragraphs you skim. This gives it a pen.

```
/draw a jet engine I can pull apart
```

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/jet-engine-dark.webp">
    <img src="assets/jet-engine-light.webp" alt="A hand-drawn jet engine turning while its parts slide apart" width="820">
  </picture>
</p>

[Turn this one yourself](https://DarrenChan99.github.io/unscribble/demos/jet-engine.html), or read [the file behind it](examples/jet-engine.mjs). To change it, say so: *"make the fan red."* Every part has a name, so your agent edits one line instead of starting over. The `.excalidraw` file opens in [Excalidraw](https://excalidraw.com) if you'd rather do it by hand.

## What happens in 48 milliseconds

The hard part of a drawing is knowing which lines to leave out. A small core written in Rust works that out.

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/rust-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/rust-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/rust-dark.png">
    <img src="assets/rust-light.png" alt="The same jet engine three times. 9,000 surfaces go in, 1.1 million pixels settle what hides what, and 750 pen lines are left, 48 milliseconds later." width="100%">
  </picture>
</p>

| The core | |
| --- | --- |
| Size | 457 lines of Rust, no dependencies, 94 KB as WebAssembly |
| A typical drawing | 14,000 surfaces in, 135 pen lines out, 33 ms |
| The slowest | a human heart: 58,000 surfaces, 76 ms |
| File to finished picture | 0.62 s, or 0.27 s with `--quick`, which needs no browser |

The page you turn runs the same core, so it redraws as you drag. Middle of 28 3D examples, or all 31 for the last row, on an M1 Max. Your agent's writing time is extra. [How we measured it](bench/README.md).

## Gallery

| | | |
| --- | --- | --- |
| <a href="https://DarrenChan99.github.io/unscribble/demos/neural-network.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/neural-network-dark.webp"><img src="assets/neural-network-light.webp" alt="A trained network reading a handwritten 3, lighting up layer by layer"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/cycloidal-drive.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/cycloidal-drive-dark.webp"><img src="assets/cycloidal-drive-light.webp" alt="A 9:1 cycloidal gearbox sliding apart"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/gradient-descent.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/gradient-descent-dark.webp"><img src="assets/gradient-descent-light.webp" alt="Two balls start side by side on a hill and roll into different valleys"></picture></a> |
| <a href="https://DarrenChan99.github.io/unscribble/demos/turbocharger.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/turbocharger-dark.webp"><img src="assets/turbocharger-light.webp" alt="A turbocharger cut open, exhaust on one side and fresh air on the other"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/heart.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/heart-dark.webp"><img src="assets/heart-light.webp" alt="A heart cut open, with arrows for blood flow"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/chain-rule.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/chain-rule-dark.webp"><img src="assets/chain-rule-light.webp" alt="One block on the first number line becomes two on the second and six on the third"></picture></a> |
| <a href="https://DarrenChan99.github.io/unscribble/demos/watch.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/watch-dark.webp"><img src="assets/watch-light.webp" alt="A watch pulled apart into case, dial and gears"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/tesseract.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/tesseract-dark.webp"><img src="assets/tesseract-light.webp" alt="The 3D shadow of a turning four-dimensional cube"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/planetary-gearbox.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/planetary-gearbox-dark.webp"><img src="assets/planetary-gearbox-light.webp" alt="A sun gear driving three planets inside a fixed ring"></picture></a> |
| <a href="https://DarrenChan99.github.io/unscribble/demos/robot-dog.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/robot-dog-dark.webp"><img src="assets/robot-dog-light.webp" alt="A robot dog in mid-step"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/stirling-engine.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/stirling-engine-dark.webp"><img src="assets/stirling-engine-light.webp" alt="Two pistons driving one crank"></picture></a> | <a href="https://DarrenChan99.github.io/unscribble/demos/harmonic-drive.html"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/harmonic-drive-dark.webp"><img src="assets/harmonic-drive-light.webp" alt="A strain wave gear with a flexing cup"></picture></a> |


Click any of them to turn it. [See them all on one sheet of paper](https://DarrenChan99.github.io/unscribble/).

## And it can teach you

Think of the last thing you asked an AI to explain. You read the whole answer. Did you get it?

<p align="center">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="assets/instead-teach-phone-dark.png">
    <source media="(max-width: 600px)" srcset="assets/instead-teach-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="assets/instead-teach-dark.png">
    <img src="assets/instead-teach-light.png" alt="The same question asked twice. First, a definition of gradient descent and a diagram made of slashes. Then a lesson that shows two balls on a 3D hill and asks where they will end up." width="100%">
  </picture>
</p>

```
/explain gradient descent
```

You guess first. Then the picture moves and shows you why. Then you get the controls, and one new case to check yourself on. It is a single page that works offline.

Try one: [gradient descent](https://DarrenChan99.github.io/unscribble/demos/explain-gradient-descent.html) · [a neuron](https://DarrenChan99.github.io/unscribble/demos/explain-neuron.html) · [how a key opens a lock](https://DarrenChan99.github.io/unscribble/demos/explain-pin-tumbler-lock.html) · [the chain rule](https://DarrenChan99.github.io/unscribble/demos/explain-chain-rule.html) · [a four-stroke engine](https://DarrenChan99.github.io/unscribble/demos/explain-four-stroke-engine.html)

The teaching style is inspired by [3Blue1Brown](https://www.3blue1brown.com) and [Veritasium](https://www.youtube.com/@veritasium). We're fans, not affiliated.

<details>
<summary>Why a drawing and a question?</summary>
<br>

A [review of 181 studies](https://par.nsf.gov/biblio/10637927) found large, consistent gains when text came with diagrams. In a [well-known experiment](https://pubmed.ncbi.nlm.nih.gov/16507066/), students who were tested on a passage remembered far more of it a week later than students who read it again. That is research on learning, not on this tool. It is why the tool does both.

</details>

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

Then ask your agent to `/draw how a jet engine works`, which is ready-made and comes back fastest. After that, `/explain` the thing you never quite got.

You need Node 22.20 or newer. The first drawing downloads Excalidraw and a small copy of Chromium. Together they take about 450 MB of disk space. Videos also need `ffmpeg` (on a Mac, `brew install ffmpeg`).

## No agent? Still works

Copy an example, change a word, and draw it:

```bash
npx unscribble examples jet-engine
```

Open `jet-engine.mjs` in any text editor. Change the first `'blue'` to `'green'` and save. Then:

```bash
npx unscribble draw jet-engine.mjs --quick
```

Open `jet-engine.view.png`. The fan is green now. The first time, this downloads about 16 MB and needs no browser and no AI. Without `--quick` you also get the files you can edit, and that first download is about 300 MB. (Measured on a Mac. You need Node 22.15 or newer.)

## More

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

Words are spelled as written and positions are calculated: there is no image model. Your agent is told about overlapping words, crossed arrows and hidden parts, and fixes them before you look.

</details>

<details>
<summary>The command line, with no agent and no AI</summary>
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

- The checker finds messy, not wrong. Have someone who knows the subject look before you teach with a drawing.
- In the `.excalidraw` file, a 3D part is a flat drawing of one view.
- Very detailed scenes turn less smoothly. On an M1 Max most examples redraw about 30 times a second as you drag, and the heart about 20.

</details>

The easiest way to help is to [add a drawing](CONTRIBUTING.md) of something you know well.

Like it? [A star on GitHub](https://github.com/DarrenChan99/unscribble) helps other people find it.

## License

MIT. Unscribble uses [Excalidraw](https://github.com/excalidraw/excalidraw) (MIT) to render and export. It is not made by or affiliated with Excalidraw, Anthropic or any company whose agent is shown here. Their names and logos belong to them. Logo files come from [Simple Icons](https://github.com/simple-icons/simple-icons) and [Lobe Icons](https://github.com/lobehub/lobe-icons). The neural network was trained and tested on the UCI [Optical Recognition of Handwritten Digits](https://archive.ics.uci.edu/dataset/80/optical+recognition+of+handwritten+digits) data (Alpaydin and Kaynak, CC BY 4.0).

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/brand/mark-dark.svg">
    <img src="assets/brand/mark-light.svg" alt="" width="44">
  </picture>
  <br><sub>The logo is a drawing too. It is <a href="assets/src/marks.mjs">three solids and a pen</a>.</sub>
</p>
