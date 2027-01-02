---
name: explain
description: 'Teach any idea with a short interactive lesson made of hand-drawn diagrams that move, in the Excalidraw look, with 3D you can turn when it helps. The learner guesses first, sees what happens, plays with it and answers a check question. Use when someone wants to learn or understand something visually: "explain this", "teach me X", "help me understand X", "I don''t get X", "show me how X works", "visualize this", homework and exam topics, an animated or interactive explanation, or a visual like Manim or 3Blue1Brown. Works for math, physics, chemistry, biology, machine learning, robotics, code and space. Also makes full lessons with quiz and practice, videos of a diagram building up, and short vertical videos for Reels, Shorts or TikTok. Gives one offline HTML page, stills, and an MP4 if asked. For one still diagram, a flowchart, or a picture to edit or paste into a document, use `draw`.'
---

# Explain

Run the commands below just as they are, from the user's folder. The engine is inside this plugin. Where a page says `<root>`, it means the folder that `node "${CLAUDE_PLUGIN_ROOT}/cli.mjs" root` prints.

Don't ask the person anything first. In their folder (not the skill's), run this with what they asked:

```
node "${CLAUDE_PLUGIN_ROOT}/cli.mjs" start explain "why the moon has phases"
```

It says `DONE` and lists the page: give them that with the idea and what to drag, and stop. Otherwise it prints the one page you need to make it.

To change a page made this way, edit its `.mjs` and run `node "${CLAUDE_PLUGIN_ROOT}/cli.mjs" explain my-idea.mjs --look`. The page already has the score, replay, chapters, speed, keys, touch, light and dark.

For a short vertical video (a Reel, Short or TikTok), read [references/reel.md](references/reel.md) instead of running `start`.

**In Claude chat** the first run needs npm access and about half a minute. If the install fails, say so and ask them to allow package downloads. Don't fake the look. "Could not download Chromium" is fine if pictures still come out, or set `CHROMIUM_PATH`. The page's Ask button only answers in Claude Code.
