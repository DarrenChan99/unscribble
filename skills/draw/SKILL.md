---
name: draw
description: Make a hand-drawn diagram that shows how something works, in the Excalidraw look. Saves editable .excalidraw, SVG and PNG files, or a page where the reader turns the drawing in 3D. Use when asked for a hand-drawn, sketch or whiteboard style diagram, an Excalidraw drawing, a 3D diagram, an exploded or cutaway view, or to draw, visualize, map or explain something in one picture. Covers machines, robots, anatomy, molecules, buildings, forces, math, flowcharts, control loops, state machines, timing, and how an app, codebase or full stack fits together (with real product logos). Also changes a drawing made this way. For step by step lessons, quizzes and videos, use `explain`.
---

# Draw

**The style:** a picture beside every name. Logos, icons and small drawings next to the words, never only words in boxes. Control loops, math and physics are the exception: strictly mathematical, no icons unless the user asks.

**First, check the engine:** `unscribble --version`. This skill is only instructions; the free `unscribble` program from npm does the drawing. Not found? Stop and tell the user to install the package https://www.npmjs.com/package/unscribble (this page is written for version 0.1.3) as a global package, with npm's own guide: https://docs.npmjs.com/downloading-and-installing-packages-globally. Don't fake the look another way.

Run the commands below just as they are, from the user's folder. The pages named here are in this skill's `references` folder. Where a page says `<root>`, it means the folder that `unscribble root` prints.

**A machine whose parts sit along one line** (a pump, a hub, a clutch, a motor, a piston engine): name the parts and the engine draws them, in one command. Not for a subject in the library, which `start` below hands over finished: ball bearing, cycloidal or harmonic drive, planetary gears, gear reduction, jet engine, turbocharger, Stirling engine, watch, espresso machine, wheel on a frame.

```
unscribble build pump <<'END'
A pump: the spinning wheel throws water outward
shaft "Shaft"
housing "Housing"
bearing
disc "Seal plate"
impeller "Impeller" - throws the water out
nozzle flip "Inlet"
END
```

First line: the point, not the topic. `| cut` after it slices the machine open, `| up` stands it upright, first part on top. Then a part per line, in the order they slide on: `kind color r40 w10 n18 flip "Label" - what it does`, where all but the kind is optional (radius, width, number of teeth, blades or holes; the shaft's radius is 8). `+kind` goes around the part before it. `> Head: words` adds a note.
Kinds: shaft bearing hub freehub cap cone tail fan compressor turbine combustor impeller nozzle pod gear ring disc spring bolts housing, and head gasket cylinder piston rod crank.
Show the picture it names at once. Then look at it: is a part missing, wrong or in the wrong order? If a key part has no kind here, draw the machine the full way instead. For the files, `unscribble draw pump.mjs --out out --turn`.

**How this app works** (its stack, a feature, a request, a pipeline): read the project first: its package file, config, names of environment variables, folders and routes. Draw only what is really there, never a service you guess, and never a secret's value. Then read [references/guide.md](references/guide.md), and use `d.card` with logos.

**Any other new drawing.** `unscribble examples` lists the finished ones. Not there? Read [references/guide.md](references/guide.md) and draw it from that. There? Run this with what they asked for:

```
unscribble start draw "how a jet engine works"
```

It says `DONE` and lists the files: reply with them and one sentence, and stop.

**Change a drawing.** Don't rewrite it. `unscribble edit my.mjs` lists every name and its line. Add `--quick` to a change: it redraws `my.view.png` in under a second. Reply then. When they are happy with it, `unscribble draw my.mjs` makes the editable files. Then, for example:
`edit my.mjs fan color=blue` · `fan text="Big fan" side=left` · `"Why it works" hide` · `lid move=0,0,20` · `view yaw=40 pitch=20` · `cut=flip` (from the other side) · `open=60` (a slider) · `fan reset`. It saves the change in `my.mjs` and draws again. People may paste `fan, my.mjs:42` from the page: that is a name and its line.

Something broke: `unscribble doctor`. It needs Node 22.20 or newer, and npm access the first time.
