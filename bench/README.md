# Speed

On a Mac doing nothing else, `node bench/run.mjs` draws every example from a cold process, five times each, in turns. It writes the middle time to [`results.json`](results.json), and the speed card is drawn from that file. If any example takes a second or more, the big number on the card goes up to match.

**What the time covers:** starting Node and Chromium, working out the picture, and saving `.excalidraw`, `.svg` and two `.png` files. **What it leaves out:** the time your agent takes to write the drawing, and the one-time download on first use.

**Without a browser:** the `quick` column is `draw --quick`, which saves one `.png` and runs the layout check. The middle drawing takes 0.27 s, against 0.62 s for all the files. Mermaid files need a browser, so they have no quick time.

**Inside the engine:** `node bench/engine.mjs` counts what the Rust core does for each 3D example and times it, 9 runs each after a first one that is thrown away. The time includes handing the data over from JavaScript and back. The results are in [`engine.json`](engine.json).

## The core in numbers

| | |
| --- | --- |
| Size | 2,183 lines of Rust, no dependencies, 180 KB as WebAssembly |
| The jet engine | 9,000 surfaces in, 750 pen lines out, 52 ms |
| A typical drawing | 11,000 surfaces in, 137 pen lines out, 36 ms |
| The slowest, a human heart | 58,000 surfaces in, 92 ms |
| File to finished picture | 0.62 s for every file, or 0.27 s with `--quick` |

Middle of 28 3D examples, or all 31 for the last row.

## Changing one part

One small test, on 2026-12-30. The same AI, GPT-6.3 Astra, made an exploded jet engine with five labels two ways: with its own image tool, and by writing an Unscribble file. Then it was asked to "make the fan red".

| | With its image tool | With Unscribble |
| --- | --- | --- |
| Make the fan red | 36.8 s, 37.8 s and 41.1 s | 7.1 s, 8.0 s and 9.0 s |

- **What the times cover.** Everything, from sending the request to the end of the AI's reply: starting up, reading, thinking and drawing. Codex 0.180.0, low effort, a new session each time, the two ways side by side.
- **What each one was given.** The image tool got the finished picture. Unscribble got the drawing's file and the paragraph about changing a drawing from `skills/draw/SKILL.md`.
- **What you have at the end.** One picture from each. With Unscribble the change is also saved in the drawing's file. The editable Excalidraw file is one more command.
- **The redraw is the small part.** Unscribble takes about 0.25 s of the 8. The rest is the AI.
- **What changed.** In one of two earlier image edits, the housing turned red too. In both, fine lines moved in other places. In ours, comparing the pixels found changes only in the fan.
- **Where the image tool wins.** Its picture had more detail, and all its labels were right. It took 27 to 28 s to make. We don't have a fair time for a first Unscribble drawing yet: the AI has to write the file, and that is extra.

## The same look

The same day, we tried to get the look of an Unscribble drawing out of GPT-6.3 Astra's image tool, one picture per prompt.

- **Short prompts** gave three different styles. "draw a plane engine" gave a photo of a closed engine under a wing, with no labels. "draw how a heart works" gave an infographic. "draw a planetary gearbox" gave a shiny metal 3D render.
- **Getting close** took four tries. A 41-word prompt was a broad match. A 64-word one came closest, and it is the one in the picture, word for word.
- **Our side.** `/draw a jet engine` gives the drawing shown. It is one of our ready-made examples, so your agent doesn't have to write it. The picture leaves out the three notes under it.
- **What this doesn't show.** It is one test of one tool. A longer prompt isn't always needed for a good picture: another one-sentence prompt gave a clear drawing with correct labels.

## When another tool is faster

For a plain flowchart, use what suits you. Measured on the same Mac (Apple M1 Max, 2026-12-30, middle of 5 runs, saving a PNG):

| Tool | The same 6-box flowchart |
| --- | --- |
| [D2](https://github.com/terrastruct/d2) 0.12.1, sketch style | 0.11 s |
| Unscribble | 0.59 s |
| [Mermaid CLI](https://github.com/mermaid-js/mermaid-cli) 12.2.0 | 0.88 s |

The reason to use Unscribble is 3D you can turn, cut open and pull apart.

## Where these numbers are printed

Measured numbers live in two files. [`engine.json`](engine.json) is written by `node bench/engine.mjs`. [`compare.json`](compare.json) is timed by hand: one quick picture of the jet engine, and the edit above. After a change:

```bash
node assets/src/readme.mjs light swap   # the README pictures with numbers in them
node assets/src/rust.mjs                # the engine in three steps
node assets/src/words.mjs               # the words that describe them, in README.md
node docs/src/build.mjs                 # the site
```

The tables on this page are typed by hand.
