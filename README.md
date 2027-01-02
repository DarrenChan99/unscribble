# Unscribble

Stop reading AI responses. Make it draw instead.

- `/draw how a jet engine works` makes a hand-drawn 3D picture you can turn, pull apart and edit in Excalidraw. It draws flowcharts and app diagrams too.
- `/explain how a key opens a lock` makes a short lesson that asks you to guess before it shows you why.

Try the drawings in your browser: https://unscribble.vercel.app/

## What it does on your computer

- **Needs:** Node 22.20 or newer.
- **Writes:** the drawing files, in the folder you are working in.
- **Downloads, once:** the first drawing gets Excalidraw, a few drawing packages and a small copy of Chromium. They come from the npm registry and Playwright's download server, at exact versions listed in `engine/setup.mjs`. They go in a cache folder. `doctor` shows where it is and how to remove it.
- **Sends:** nothing. There is no account, API key or tracking, and drawings are made on your computer.

`engine/core.wasm.mjs` is compiled from the Rust source in `core/src` with `core/build.sh`.

This folder is built from https://github.com/DarrenChan99/unscribble. Report problems there. MIT license.
