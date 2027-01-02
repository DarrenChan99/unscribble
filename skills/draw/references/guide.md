# Drawing something new

This page is enough. Don't read the engine or other examples first.

1. **Message first.** One sentence: what should a reader know after looking? Work real sizes and positions out. For a machine, list what touches, seals, holds or drives what, and make those surfaces meet.
2. **Write `my.mjs`** in the user's folder, whole. Draw it as the real thing is built: real proportions, wall thickness, seals, bolts, the parts a person who knows it would miss. Let it fill the page. **Pictures beside words, always:** every thing you name gets its logo, icon or a small drawing (a server looks like a server), and never a page of boxes with only words. The checker rejects that. **Except control, math and physics:** draw those as an engineer would, in symbols, with no icons unless the user asks. Read `recipes.md` first, and never simplify away something that makes it wrong.
3. `node <root>/engine/draw.mjs my.mjs --out out --turn` (no `--turn` for flat drawings). Fix every printed line together, with an edit, not a rewrite.
4. **Look** at `out/my.view.png`. Is the main thing seen first? Do labels point at the right spot? Are directions and numbers true? A pass means tidy, not right. Is it as good as a textbook's? Fix all you saw in one go (several edits in one message, or one script), draw, and look again until it is. For 3D, look at `my.turns.png` at the end: nothing floats, nothing cuts through.
5. Hand over the `.html` (3D), `.excalidraw` and `.png`. Keep `my.mjs`. To post it somewhere, `node <root>/cli.mjs draw my.mjs --paper` puts the picture on grainy paper.

Someone is watching live? First start `node <root>/engine/draw.mjs my.mjs --watch`, then save in stages: body, other parts, labels.

```js
export const vars = { open: { min: 0, max: 40, value: 15, label: 'Pull apart', unit: ' mm' } };   // a slider, if it helps
export default (d, v) => {
  d.setup({ message: 'The one thing to learn.' });
  d.title('Say the point, not the topic');
  d.scene3({ yaw: 28, pitch: 18, ground: 0 }, s => {        // cut: 'front' slices the near half away
    s.cyl('z', [0, 0], 30, 0, 40, { name: 'base', fill: 'gray', bore: 12 });
    s.in({ at: [0, 0, 40 + v.open], rot: ['z', 20, 'y', 35] }, () => {   // a joint: all inside moves with it
      s.limb([0, 0, 0], [0, 0, 90], 14, 9, { name: 'arm', fill: 'blue' });
      s.spin([0, -16, 0], 'y', 24, 60, 200, { color: 'blue' });          // turning arrow
    });
    s.label('arm', '1  Shoulder', { note: 'lifts the arm', color: 'blue' });
  });
  d.notes([{ head: 'Idea', text: 'Why it works.', tex: 'r = 2x', color: 'blue' }, { head: 'Next', text: '...' }]);
};
```

**3D.** x right, y away from you, z up, any units. Hiding, shading and outlines are worked out. Solids may overlap but are never subtracted: make hollows with `bore`, `holes` or a shell. Solids with the same `name` are one part. A center `[a, b]` is on the two other axes: `[y, z]` for x, `[x, z]` for y, `[x, y]` for z. Last argument: `{ name, fill }`.

| Solid | |
| --- | --- |
| `s.box(x, y, z, w, depth, h)` `s.ball(x, y, z, r)` | corner and sizes; `r` may be `[rx, ry, rz]` |
| `s.cyl(axis, [a, b], r, from, to)` | `bore: r` |
| `s.rod(p, q, r)` `s.limb(p, q, r1, r2)` `s.tube(points, r)` `s.bolt(p, q, r)` | between 3D points |
| `s.lathe([[r, h], ...], { axis, at })` | a turned shape, listed going up the outside. End where it began for a hollow shell |
| `s.prism(outline, axis, from, to)` | any 2D outline. Helpers: `const { linkOutline, roundRect, circle } = d.h` |
| `s.gear(axis, [a, b], teeth, module, from, to)` `s.mesh(gear, angle, teeth, from, to)` | real teeth; mesh places a second gear on the first, or inside it if that one is a ring. `ring: true` for inward teeth |
| `s.bearing(axis, [a, b], r1, r2, from, to)` | with balls |
| `s.surf((u, v) => [x, y, z], { u: [from, to, steps], v })` `s.graph((x, y) => z, { x: [-2, 2], y: [-2, 2] })` | any surface |
| `s.around(6, 'z', i => { ... })` | the same thing six times around an axis |

**Cut open.** `cut: 'front'` in `scene3` (or `back left right top bottom`, or `[nx, ny, nz, k]` to slice away where n·p > k) shows a hatched section. `cut: false` on a part keeps that part whole. Two states side by side are two `scene3` calls, each with `fit: [x, y, w, h]`.

| Mark | |
| --- | --- |
| `s.label('part', words, { note, color, side })` | placed for you. For an exact spot give `[x, y, z]` and `part: 'name'` |
| `s.arrow(p, q)` `s.line(points)` `s.path(points)` `s.tag(p, 'β')` | force, line, dashed helper, short words at a point |
| `s.vec(p, q, { label })` `s.dots(points)` `s.axes(5)` | vectors, a cloud of points, axes |

**2D.** Pixels, x right, y down, under 1100 wide. `d.box('id', x, y, w, h, 'words', { fill })`, also `d.ellipse`, `d.diamond`. `d.arrow('a', 'b', { label, sides: ['right', 'left'], route: 'elbow', via: [[x, y]] })`. `d.text(x, y, words)`, `d.math(x, y, tex)`, `d.freeArrow(points)`, `d.callout(words, from, to)`, `d.icon('server', x, y, 80)`. Apps and systems: `d.card('db', x, y, 320, 76, 'Neon', 'keeps the data', { logo: 'neon' })` is a box with a picture, its name and its job. It finds the logo or icon from the name; say `icon: 'server'` to choose, and arrows attach to its id; `d.zone('host', x, y, w, h, 'Runs on Vercel')` goes around several. Copy the layout of `<root>/examples/web-app.mjs`. A Mermaid `.mmd` file lays itself out but holds only words: use it when they ask for Mermaid.

**Look.**
- Colors by name: `blue red green yellow violet gray ink mute`. One color per idea: the part, its arrow and its words match. Two to four colors.
- Labels under 4 words, notes under 25. Titles say the point. White space.
- Draw the thing: a server is a rack, a secret is a key. A box with a word in it is the last resort.
- Show the face that matters: yaw 20 to 40 either way, pitch 15 to 35.
- Something changes step by step? Draw each state, same places, only the change is new.

**Only when you need it,** in `<root>/skills/draw/references/`: every 3D option, sliders, exploded and cut views `3d.md`; every 2D call, icons, sequences `2d.md`; control loops, timing, forces `recipes.md`; a fresh reader for drawings that matter `review.md`. Copy an example: `node <root>/cli.mjs examples`. No browser on this computer: `draw.mjs my.mjs --quick` gives the picture alone. Never fake the look another way.
