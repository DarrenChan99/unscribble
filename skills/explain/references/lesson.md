# The lesson file

## Make a lesson

1. Write five lines: the **wrong idea**, the **puzzle** that breaks it, the **picture** that shows why, the **rule's name**, and where it **stops working**. More: `references/teaching.md`.
2. **Copy one file:** `<root>/examples/explain/gradient-descent.mjs` or `chain-rule.mjs` (math, pictures, 3D), or `joining.mjs` (4 KB, only words, for what may join two parts of a sentence: `references/pieces.md`). Fields: `references/lesson.md`.
3. **Fair choices.** Wrong ones are as long as the right one and worded alike. Each `why` says what they were thinking and where it breaks. The page mixes the order.
4. **End with** `recap` (a sentence with blanks the learner fills in) and `next` (one or two things to try).
5. **Build with `--look`,** fix every `CHECK` line (late first question, formula before its picture, choices that can be guessed), look at the sheets, then run `node <root>/engine/walk.mjs my-lesson/my-lesson.html`.
6. **Be the learner.** Pick every wrong answer and read it. Do each sum yourself. Test the rule on an exception.

The page already has the score, replay, chapters, speed, keys, touch, light and dark. Don't build those.

## Fields

```js
export default {
  title: 'Determinants',
  keep: 'The one sentence to keep.',
  scenes: [ /* the story, see scenes.md */ ],
  followups: [ item ], quiz: [ item ], practice: [ item ],
  recap: 'The ball feels the [slope|height: It can’t see how high it is.|bottom: It never sees that.].', // [right|wrong: why|wrong: why]
  next: ['Try step size 3.5.'],
  summary(d) { /* a normal drawing as in the `draw` skill, 960 x 540. No k.row or k.matrix here */ },
};
```

An `item` is a small scene with one question: `{ vars, show: (k, v) => …, reveal: (k, v) => …, ask, … }`. `show` is the picture beside the question. `reveal` is drawn after the right answer. Every quiz and practice item needs a `hint` or a `back`. The quiz counts first tries, and the score page comes by itself. Order practice from easy to hard: the same, a twist, then a mix.

## Questions

In a scene, use `s.ask({ id, kind, ask, … })`. The scene stops there and goes on after a good answer. `hint` works on `pick` and `number`.

**Choose.** `v[id]` is the number of the option picked, so the drawing can act out a wrong one.
```js
{ id: 'q1', kind: 'pick', ask: 'Which one is bigger?', hint: 'Count the squares.',
  options: [{ t: 'Left', why: 'It is wider, but not taller.' }, { t: 'Right', ok: true, why: '…' }] }
```
Give every option its own `why`. With `predict: true` any choice goes on, without a `why`, and the scene shows what happens. `back: 'scene-name'` sends them to the picture again. The page mixes the order, except for A, B, C and yes or no. `v[id]` still counts from your order.

**Number.** `near` holds the likely mistakes. 1/2, −3 and 2,5 all work. `tol: .01` accepts a rounded answer.
```js
{ kind: 'number', ask: 'Determinant?', answer: 5, near: { 11: 'You added the products.' }, hint: '…', why: '…' }
```

**Drag.** `at` places the handle, `set` turns a stage point into vars. Limit and snap it there. `goal` returns `true`, or the hint to show. No goal means free play. `demo` is a state that meets the goal, for the film and Show me.
```js
{ id: 'd', kind: 'drag', ask: 'Make the area 6.', demo: { x: 3 }, done: 'Six.',
  handles: [{ label: 'Tip', color: 'blue', at: v => [100 + v.x * 40, 300], set: (x, y) => ({ x: Math.round((x - 100) / 40) }), step: 40, say: v => `x is ${v.x}` }],
  goal: v => v.x === 3 || 'Wider.' }
```
`step` is how far one arrow key moves it, and `say` is what a screen reader hears.

**Slide.** `slider: { of: 'turn', min, max, step, label, unit }` with the same `goal`, `demo` and `done`. `sliders: [ … ]` for more than one, with or without a `goal`. `loop: 8` runs it by itself until someone takes it. `free: true` makes it a toy with no right answer, and the lesson can go on at any time.

## Inside an app

The page is one string of HTML that loads nothing from the internet. Its own policy blocks everything except its inline script, style and font.

- Set `window.lessonTheme = 'dark'` before it loads. Otherwise it follows the system.
- Set `window.lessonHold = true` to stop it from starting by itself.
- In a `WKWebView`, add a script message handler called `lesson`. Each answer arrives as `{ lesson, scene, kind, question, answer, right, tries }`. The page keeps the place and answers only in `localStorage`, so the app has to save results.
- Give it 900 x 700 or more, and keyboard focus.

Keys: Space play, ← → step, Home and End, 1 to 9 choose, Enter go on, < > speed, C chapters and all keys, / ask, D dark, F full screen. A click on the picture pauses. Pinch or + − zooms. Tab reaches a handle, arrows move it, Esc leaves it. In 3D: Shift and arrows turn the view, + and - zoom, 0 resets.

**The Ask panel in an app.** The page posts `{ask: {id, question, past, on}}` to the `lesson` message handler. Answer with `lesson.reply(id, wholeTextSoFar, isOver, failed)`, as often as text arrives. The panel stays hidden when no app is there to answer. Answers to follow-ups come back like any other, with `kind: 'asked'`.
