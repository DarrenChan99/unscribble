# How the routes compared

The same two-loop controller drawn each way, in one headless browser on one Apple laptop, December 24, 2026. Times are single runs on a busy computer, so read them as rough sizes.

| Route | First draw | After that | Code to load | Result |
| --- | --- | --- | --- | --- |
| Mermaid to Excalidraw 3.6.0 | 125 ms | about 32 ms | 9.0 MB, Excalidraw included | Real Excalidraw shapes, automatic layout. Curved lines, no straight main row |
| Mermaid 13.0.0, `look: 'handDrawn'` | 30 ms | 1 to 2 ms | 2.6 MB | Came out clean, not hand-drawn, in this test. Not looked into further |
| D2 0.3.0, `sketch: true` | 45 to 182 ms | about 15 ms | runs in Node | Good sketch look and tidy right angles with the ELK layout. Gives SVG, not Excalidraw shapes |
| rough.js alone | 3 ms | about 1 ms for 16 shapes | 27 KB | The line style only. You do all layout. Best for things that move |
| This kit | 1 s for a 2D drawing, 1.2 to 2 s for 3D, for the whole command | same | nothing in the page | Exact placement, 3D, math, a checker, real Excalidraw shapes |

The kit's time was measured later, on a 4-core Linux container on December 30, 2026 (the version before took 1.5 to 1.75 s there). It covers starting a browser, loading fonts and writing four files. It is a one-time cost when you make the drawing.

**Blood Browser (optional).** Set `EXCALIDRAW_BLOOD_BROWSER` to the path of the `blood-browser` program (26 MB, `npm i @context-dot-dev/blood-browser`) and it draws in place of Chromium: 0.55 s against 0.97 s for a 2D drawing, 1.06 s against 1.42 s for a robot leg, but 2.16 s against 1.97 s for the watch. Tested with version 0.1.12, which is early software. The first drawing on a computer still needs Chromium, to build the font cache.

## What that means

- **On a page, ship the SVG.** It costs no JavaScript.
- **Never load Excalidraw or Mermaid in a page just to show a fixed picture.**
- **Load the fonts before measuring text.** Mermaid labels drawn before Excalifont loaded were cut by their own lines. `draw.mjs` loads fonts first.
- Automatic layout is good at order and bad at meaning. It pushed the main path of a control loop up and down. For a loop, place it yourself.

## Mermaid files

Settings are comments: `%% title: ...`, `%% message: ...`, `%% theme: dark`. The script gives every shape this skill's look. Break long words with `<br/>`, and use `flowchart LR` for wide pages or `TD` for narrow ones. Flowcharts are tested here. Other Mermaid chart types may turn into one flat picture instead of shapes: open the file and check.
