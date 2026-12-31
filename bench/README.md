# Speed

On a Mac doing nothing else, `node bench/run.mjs` draws every example from a cold process, five times each, in turns. It writes the middle time to [`results.json`](results.json), and the speed card is drawn from that file. If any example takes a second or more, the big number on the card goes up to match.

**What the time covers:** starting Node and Chromium, working out the picture, and saving `.excalidraw`, `.svg` and two `.png` files. **What it leaves out:** the time your agent takes to write the drawing, and the one-time download on first use.

**Without a browser:** the `quick` column is `draw --quick`, which saves one `.png` and runs the layout check. The middle drawing takes 0.27 s, against 0.62 s for all the files. Mermaid files need a browser, so they have no quick time.

**Inside the engine:** `node bench/engine.mjs` counts what the Rust core does for each 3D example and times it, 21 runs each after a first one that is thrown away. The time includes handing the data over from JavaScript and back. The results are in [`engine.json`](engine.json).

## The core in numbers

| | |
| --- | --- |
| Size | 457 lines of Rust, no dependencies, 94 KB as WebAssembly |
| The jet engine | 9,000 surfaces in, 750 pen lines out, 48 ms |
| A typical drawing | 14,000 surfaces in, 135 pen lines out, 33 ms |
| The slowest, a human heart | 58,000 surfaces in, 76 ms |
| File to finished picture | 0.62 s for every file, or 0.27 s with `--quick` |

Middle of 28 3D examples, or all 31 for the last row.

## On a slow computer

We haven't timed a cheap laptop yet. The closest we have is the same Mac held to its slow efficiency cores, with `taskpolicy -b`. Both columns are `draw --quick`, one picture from a cold start.

| Drawing | Full speed | Slow cores only |
| --- | --- | --- |
| Jet engine | 0.34 s | 2.2 s |
| Heart | 0.61 s | 4.1 s |

## When another tool is faster

For a plain flowchart, use what suits you. Measured on the same Mac (Apple M1 Max, 2026-12-30, middle of 5 runs, saving a PNG):

| Tool | The same 6-box flowchart |
| --- | --- |
| [D2](https://github.com/terrastruct/d2) 0.12.1, sketch style | 0.11 s |
| Unscribble | 0.59 s |
| [Mermaid CLI](https://github.com/mermaid-js/mermaid-cli) 12.2.0 | 0.88 s |

The reason to use Unscribble is 3D you can turn, cut open and pull apart.

## Where these numbers are printed

After a change to the core, run `node bench/engine.mjs`, set the two times in `NUM` in `assets/src/readme.mjs`, then redraw: `node assets/src/readme.mjs light`, `node assets/src/rust.mjs` and `node docs/src/build.mjs`. The words are typed by hand in three files. This finds them: `rg -n "48|94 KB|457|9,000|750|0\.34|2\.2 s" README.md bench/README.md docs/src/page.html`
