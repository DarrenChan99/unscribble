# Scenes

A scene is a function that says what is on the stage and what happens in order. The stage is 960 x 540, x right and y down.

```js
{ name: 'slide', title: 'Slide it', build(s) {
  s.vars({ x: 0 });
  s.part('tile', (k, v) => k.poly([[200, 400], [400, 400], [400 + v.x, 250], [200 + v.x, 250]], { hatch: true }));
  s.part('rule', k => k.math(700, 200, '\\class{blue}{b}\\cdot h', { size: 40 }));
  s.say('A tile, 2 wide.');           s.draw('tile');
  s.say('Slide the top. Same area.'); s.to({ x: 90 }); s.draw('rule');
} }
```

- `s.part(name, draw, { pivot })` names a drawing. `draw(k)` stays the same. `draw(k, v)` is drawn again whenever a var changes. Parts are hidden until you draw or show them, and later parts sit on top.
- `k` draws in 2D: `k.text(x, y, words, { size, color, align, along: [p, q] })`, `k.math(x, y, tex, { size, color })`, `k.line(points, { color, width, dash, smooth })`, `k.freeArrow(points, {…})`, `k.poly(points, { fill, stroke, width })`, `k.circle(x, y, r, { fill, stroke })`, `k.box(id, x, y, w, h, words, { fill, stroke, size })`. `flat` parts are safe between x 40 and 920, y 50 and 480. Always take colors from `k.pen` (blue, red, green, yellow, violet, gray; `[0]` is the line, `[1]` the fill) and `k.c` (ink, mute, soft, bg), so both themes work.
- `s.say(text)` starts a step: one line under the drawing, and one stop for the arrow keys. It stays up long enough to read. `$x^2$` is math and `*words*` are marked. It can be `v => text`.

| Call | Does |
| --- | --- |
| `s.draw(name)` | Lines draw on, words and math write on |
| `s.show` `s.hide` | Fade |
| `s.move(name, { dx, dy, rot, scale })` | Measured from where it was drawn. Turns around `pivot` |
| `s.to({ x: 3 })` | Animates vars. `{ x: v => v.x + 1 }` starts from what the learner left |
| `s.morph(a, b)` | a becomes b. Equal math symbols travel to their new place, shapes bend |
| `s.camera(x, y, width)` | Middle and width of the view. 960 is everything |
| `s.focus(...names)` `s.unfocus()` | Dims everything else |
| `s.together(() => { … })` | Runs at the same time |
| `s.wait(seconds)` | |
| `s.ask({ … })` | The learner's turn. See `lesson.md` |

For things in 3D, `s.world` and `s.look`: see `3d.md`.

Every motion takes `{ dur, delay, ease }`, in seconds. `delay` inside `together` staggers things.

**Math that changes.** `k.row(x, y, ['x=', [v.x, k.pen.blue[0]]])` puts math and live numbers on one line. `k.matrix(x, y, columns, { colors })` draws a matrix around x, y. LaTeX brackets that stretch (`\left(`, `bmatrix`) can't be written on, and the build says so: use `k.matrix` or plain brackets.

## What works

- Words 18 or bigger, math 26 or bigger. A phone shrinks the whole stage.
- Keep the figure in one place while it changes. Zoom in for a detail, then come back.
- 0.8 to 1.5 seconds for a move. Slower for the one that matters.
- Put marks that highlight something under it, so they never cover a digit.
- `rules: { … }` on a scene changes a limit of the still checker. Use it for a color count that is truly needed, not to hide an overlap.
- Never use `Math.random` or the clock in a drawing. A frame depends only on the time and what the learner did, and that is why scrubbing and film match.
