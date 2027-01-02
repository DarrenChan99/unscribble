# 2D recipes

**Control loop.** The forward path is one straight row, left to right. Sum points are circles with Σ. Put + and − beside the arrowhead they belong to, outside the circle. Feedback leaves the bottom of the plant, runs below the row and comes up into the sum. An inner loop nests inside the outer one and never crosses it. Strictly mathematical, no icons unless the user asks (copy `examples/control-loop.mjs`):

- A block holds its gain or transfer function (`k_p + k_i/s`, `K/(τs + 1)`, `1/s`), with its name under it: position controller, speed controller, motor.
- Put the math in with `d.math('block id', tex)`: it lands exactly in the middle. Same for Σ in a sum circle.
- Every line carries a named signal: target, error, command, state. A dot marks where a signal splits.
- Draw every term in the equations. If u has a k_V v* term, v* must visibly reach that sum through k_V.
- Check it: follow the arrows, write the equation each sum gives, and compare it with the equations on the page. Signs and units must agree.
- State the plant's equations, and what the model leaves out (gravity, friction, limits, sampling). Never drop a term to look simpler.

**State machine.** States in a ring or a row, with the start marked. The arrow's label is what causes the change. Draw the time-out or fault path in red. A state with no way out is a bug: find it on the drawing.

**Timing.** Time goes right, one row per signal, the same scale for all. One vertical line through all rows marks the moment that matters.

**Forces.** Draw the body lightly and the forces boldly. Each arrow starts where the force acts, and its length follows its size. If lengths aren't to scale, say so on the drawing. Draw the axes.

**Ramp.** Write one function that turns (along the ramp, up from the ramp) into page points, and place everything with it: `const at = (s, h) => [x0 + s * cos + h * -sin, y0 - s * sin - h * cos]` with cos and sin of the angle. Weight points straight down the page, not down the ramp. Draw the angle with `d.line(arc(...))`. Mark the center of mass with a circle split into four, two quarters black. It tips when the weight line passes outside the wheels.

**Mechanism.** Work out the positions with math instead of guessing them. Show the moved position dashed. Mark fixed pivots differently from moving ones. Belts and chains touch pulleys at the tangent.

**Before and after.** Same size, same place, same view. Change only what changed.

**Graph.** Label the lines directly, with no legend. If it isn't measured data, write "example, not from a log".

Leave 40 px or more between boxes, and more where an arrow has a label. Boxes in a row share a height.

## Connectors

| Situation | Use |
| --- | --- |
| Boxes on one line | Straight: `d.arrow('a', 'b', { sides: ['right', 'left'] })` |
| Boxes not on one line, in an engineering drawing | Right angles: add `route: 'elbow'` |
| Feedback, or going around something | Your own corners: `via: [[865, 345], [522, 345]]` |
| Loose ideas, a path, motion | Curve: `d.freeArrow(points, { smooth: true })` |
| A ray, force or axis | `d.freeArrow([from, to])` |
| Naming a part | `d.callout(...)`: a thin line that ends in a dot, not an arrow |
| Size | `d.dim(...)`: arrows at both ends |

- **Attach arrows** with `d.arrow` between ids. They then follow the boxes when someone drags them in Excalidraw.
- **One style per drawing.** Don't mix curves and right angles for the same kind of link.
- **Meaning:** solid is the main flow, dashed is a check or something optional, thin is a pointer. Say it once if it isn't obvious.
- **Labels** go beside the line, near its middle, in the line's color. In a loop, put them under the long straight part. Add `label: 'words'` to put one in the line itself.
- **Don't cross lines.** Move a box first, then the line. If two must cross, make them cross at a right angle and list it with `over: ['id']`.
- Two lines may share a start, or join at the end. The checker allows that.
- **Direction:** left to right, or top to bottom. Only feedback goes backward.
- More than about 8 arrows usually means two drawings.
