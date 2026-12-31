---
name: draw
description: Draw one hand-drawn diagram in the real Excalidraw look, and save it as editable .excalidraw, SVG and PNG, or as a page where the reader turns it in 3D. Covers flowcharts, control loops, state machines, timing, forces, math surfaces, anatomy, molecules, buildings, robots, mechanisms, machines, 3D, exploded and cutaway views, math labels and connectors. Also changes a drawing made this way. Use when asked for an Excalidraw drawing, a hand-drawn or sketch style diagram, or any single diagram that explains how something works. For step by step explanations, lessons, quizzes and videos, use `explain`.
---

# Draw

`<root>` is two folders above this file. No `engine/` there? Run `npx -y unscribble root` once and use the folder it prints.

**New drawing.** In the user's folder, run this first, with what they asked for:

```
node <root>/cli.mjs start draw "how a jet engine works"
```

It says `DONE` and lists the files: reply with them and one sentence, and stop. Otherwise it prints the one page you need to draw it.

**Change a drawing.** Don't rewrite it. `node <root>/engine/edit.mjs my.mjs` lists every name and its line. Then, for example:
`edit.mjs my.mjs fan color=blue` · `fan text="Big fan" side=left` · `"Why it works" hide` · `lid move=0,0,20` · `view yaw=40 pitch=20` · `cut=flip` (from the other side) · `open=60` (a slider) · `fan reset`. It saves the change in `my.mjs` and draws again. People may paste `fan, my.mjs:42` from the page: that is a name and its line.

Something broke: `node <root>/cli.mjs doctor`. It needs Node 22.20 or newer, and npm access the first time.
