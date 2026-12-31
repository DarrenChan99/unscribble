# Moving figures on a web page

For a lesson or an explainer, use the `explain` skill: it already has the timeline, the player, questions and film. This page is for one small figure inside a site that has its own code.

A `.excalidraw` file can't move. For a figure that plays or has sliders, draw SVG in the page with **rough.js**, the library Excalidraw itself uses for its lines.

```js
import rough from 'roughjs';
const gen = rough.generator(); // makes paths only, so it also works on a server
const paths = gen.toPaths(gen.rectangle(20, 20, 160, 80, { seed: 7, roughness: 0.9, strokeWidth: 1.8, fill: '#a5d8ff', fillStyle: 'hachure' }));
// each path has d, stroke, strokeWidth and fill: put them in <path>
```

What worked for the K Library figures:

- **Always set `seed`.** The same seed gives the same wobble. Without it, the drawing shivers on every frame.
- **Round the numbers** in each path to 2 decimals if a server also draws it. Otherwise React reports a mismatch.
- **Set `preserveVertices: true`** so corners that should touch do touch.
- **Compute, then draw.** Keep the physics in a plain function with a test. The figure only draws its answer.
- **30 frames a second is enough.** Pause when it's off screen (`IntersectionObserver`).
- **`prefers-reduced-motion`:** don't play. Show the one frame that explains the idea.
- Give it a Pause button, and stop playing when the reader touches a slider.
- **Phones:** draw a narrower version at the real width instead of shrinking the wide one, so words keep their size.
- Words: load Excalifont and use SVG `<text>`. Give the SVG `role="img"` and an `aria-label` that says what it shows.
- One color, one meaning, on every figure in the set.

If nothing moves, don't ship rough.js. Put the SVG from `draw.mjs` in the page.
