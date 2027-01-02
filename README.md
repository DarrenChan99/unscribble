# Unscribble

Stop reading AI responses. Make it draw instead.

Two skills for Claude. `draw` makes hand-drawn pictures in the Excalidraw look: machines in 3D you can turn and pull apart, flowcharts, and maps of how an app works. `explain` makes a short lesson that asks you to guess before it shows you why.

See the drawings in your browser: https://unscribble.vercel.app/

## Set up, once

**This plugin holds only instructions for Claude. The drawing is done by a separate free program, the npm package `unscribble`, which you install yourself.** The plugin does not install it for you.

1. You need Node 22.20 or newer, from https://nodejs.org.
2. Install the package at https://www.npmjs.com/package/unscribble as a global package. This plugin is written for version 0.1.3. npm explains how: https://docs.npmjs.com/downloading-and-installing-packages-globally

If it is missing, Claude stops and tells you.

Made for Claude Code on your own computer, where you can install that program.

## Try it

- `/unscribble:draw how a jet engine works`
- `/unscribble:draw how this app fits together`
- `/unscribble:explain why the moon has phases`

Plain words work too: "draw me a flowchart of how a refund is approved".

## What runs on your computer

- **Runs:** the `unscribble` program you installed, and the small drawing files Claude writes for it. They run with Node, as you.
- **Downloads, the first time you draw:** the program gets Excalidraw and a few other drawing packages from the npm registry, at exact versions, and a small copy of the Chromium browser from Playwright's download server. They are kept in a cache folder for next time. Ask Claude to run `unscribble doctor`: it shows where that folder is and how to remove it.
- **Writes:** the drawings, in the folder you are working in.
- **Reads:** your project's files, only when you ask for a drawing of that project.
- **Sends:** the program sends nothing about you or your drawings. There is no account, API key or tracking.
- **The Ask button on a lesson page:** works only when Claude Code opened the page. Your question goes to your own Claude Code session and nowhere else.

## Privacy

Nothing is collected. The full policy is in [PRIVACY.md](PRIVACY.md).

## Help

Questions, bugs and security reports: https://github.com/DarrenChan99/unscribble/issues

The source of the program, and of this plugin, is at https://github.com/DarrenChan99/unscribble. MIT license.
