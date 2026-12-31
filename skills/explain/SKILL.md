---
name: explain
description: Teach any idea with a hand-drawn picture that moves, in the Excalidraw look, in real 3D you can turn whenever 3D makes it clearer. The learner guesses, sees what happens, plays with it and answers a quick check question. Use for "explain this", "help me understand X", "I don't get X", "how do I learn X", "show me how X works", "visualize this", "make this make sense", homework and exam topics, an animated or interactive explanation, or a visual inspired by Manim, 3Blue1Brown or Veritasium, on any subject (math, physics, chemistry, machine learning, robotics, code, biology, space). Also makes full lessons with quiz and practice when someone asks to be taught, quizzed or tested, and videos of a diagram building up. Gives one offline HTML page, stills, an MP4 if asked, and short vertical videos for Reels, Shorts or TikTok. Use `draw` instead for one still diagram, a flowchart, or any picture to edit or paste into a document.
---

# Explain

`<root>` is two folders above this file. No `engine/` there? Run `npx -y unscribble root` once and use the folder it prints.

Don't ask the person anything first. In their folder (not the skill's), run this with what they asked:

```
node <root>/cli.mjs start explain "why the moon has phases"
```

It says `DONE` and lists the page: give them that with the idea and what to drag, and stop. Otherwise it prints the one page you need to make it.

To change a page made this way, edit its `.mjs` and run `node <root>/engine/build.mjs my-idea.mjs --look`. The page already has the score, replay, chapters, speed, keys, touch, light and dark.

For a short vertical video (a Reel, Short or TikTok), read [references/reel.md](references/reel.md) instead of running `start`.

**In Claude chat** the first run needs npm access and about half a minute. If the install fails, say so and ask them to allow package downloads. Don't fake the look. "Could not download Chromium" is fine if pictures still come out, or set `CHROMIUM_PATH`. The page's Ask button only answers in Claude Code.
