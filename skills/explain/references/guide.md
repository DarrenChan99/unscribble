# Explaining something new

This page is enough for an explainer, the default: 3 to 6 steps with a guess before the surprise, a slider, then one or two quick check questions. They asked to be taught or quizzed, or for a lesson or practice? Read `references/lesson.md` as well. Don't read the engine or other examples.

**Don't ask the person anything first.** Pick the angle, example and numbers, build it, and say in one line what you assumed.

1. **Settle three lines:** the idea in one sentence (that is `keep`), the wrong guess most people make, the one picture that shows *why*.
2. **Write `my-idea.mjs`,** whole, like the worked example that `unscribble examples explain/moon` copies here (read it first). Work positions out from the real formula, so the slider can't lie. Not to scale? Say so on the picture.
3. `unscribble explain my-idea.mjs --look`. The page is `my-idea/my-idea.html`.
4. **Look** at `my-idea/look/sheet-light-00.png`. Hidden main part? Words on top of each other? Tiny figure? Fix those and every `CHECK` line in one go (several edits in one message, not a rewrite), then build and look again until it is clean. Expect two or three rounds.
5. **Give them the page** and one or two sentences: the idea, and what to drag.

## How to teach

Inspired by Veritasium (1 to 3) and 3Blue1Brown (4 to 6). Take the principles only: never their scripts, characters, artwork or signature examples, and never imply they back this.

1. **Hook.** Open on a question people can't resist or get wrong. Not "today we look at gradients" but "two balls start side by side: where do they end?"
2. **Guess.** They commit before anything moves. Wrong choices are what people really believe.
3. **Show it.** Let the wrong idea fail in the picture, then say why in one line.
4. **Picture before formula.** Build the picture until the rule feels obvious. Real numbers first.
5. **Symbols land on the thing they name,** in its color, after they have seen it.
6. **Hand over the controls:** the one slider or handle that *is* the idea.
7. **Check on a new case,** not the one they just watched.

## 3D or flat

**Use 3D whenever the idea can have a shape in space:** objects, forces, fields, orbits, molecules, machines; a surface for two numbers that make a third; layers at different depths; flat math with a 3D reason, like slices of a cone. Stay flat for words, dates, a plain graph, a flowchart. Test: *what does the third direction stand for?* Can't say it in three words? Flat.

## Rules for both

- **Motion has to mean something.** If a still would teach the same, don't move it.
- **One new thing per step,** under 15 words, on its own finished picture. Clean up after the next `s.say`, not before it.
- **One color per idea** in the drawing, the equation and the words.
- **Big words:** 24 or more on the stage, 18 at the least. Phones shrink it.
- **Your own examples.** Never copy test questions either.
- **Say when a rule has exceptions.**

## Flags

| Flag | Gives |
| --- | --- |
| (none) | One offline `.html`, in about a second |
| `--look` | Contact sheets, and a check for cut-off words (phone too) and page errors |
| `--at a=0,45,90` | `--look`, plus the end with slider `a` at those values (`a=0,45,b=1` for two). Use it when something moves |
| `--stills` | Each scene's end as `.excalidraw`, SVG and PNG, checked |
| `--film` | `.mp4`, 1920x1080. Only if they want a video |
| `--theme dark`, `--out dir` | Dark stills and film, another folder |


Flat drawing, moving, the camera and equations: `references/scenes.md`. A machine cut open: `<root>/examples/explain/four-stroke-engine.mjs`.

