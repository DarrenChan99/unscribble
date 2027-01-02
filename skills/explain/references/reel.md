# A short vertical video

For Reels, Shorts and TikTok: 28 to 40 seconds, 1080 x 1920, drawn on paper. It needs ffmpeg.

```
node <root>/cli.mjs examples reels/ai-learns     copies a finished one here. Read it first
node <root>/cli.mjs reel my.mjs --look           one sheet with the end of every step, and what to fix
node <root>/cli.mjs reel my.mjs                  the video, cover and caption in out/my/
```

`examples reels/sunday-rocks` is the other model: fire, a painted sky, people. Copy whichever is closer.

## The file

```js
import { ease, lerp, pop } from '<root>/engine/fx.mjs';
export default {
  title: 'Why does ice float?', source: 'https://…', caption: 'The post text.', still: true, vars: { turn: 0 },
  beats: [
    { id: 'hook', say: 'Why does ice float?', show: 'Why does\nice *float?*', to: { turn: 30 }, steady: true, hold: .15 },
    { id: 'gap', say: 'Freezing pushes the molecules apart. That is called crystallizing.', show: 'It makes\n*room*', name: ['crystallizing', .6] },
  ],
  draw(d, v, b, t) { const fx = d.fx, T = b.t; if (b.id === 'hook') fx.ball(270, 470, 90, '#74b9f0'); },
};
```

- `say` is spoken and becomes the captions. `show` is the title: `\n` for lines, `*word*` for the marker. `hold` is quiet time after the voice. `to` moves a variable over the beat.
- `draw` runs for every frame. `b.id`, `b.t` (seconds into the beat), `b.len`. The page is 540 x 960. Keep the drawing between y 235 and 700, and x 25 and 515, centered on 270.
- `d.note(x, y, text, size)` writes a label. Add `'*'` to mark it, `'cream'` on dark paint. `d.space` and `d.scene3` are the 3D from the other guides.
- Their voice: save it as `my.m4a` next to the file, with a second of quiet between lines. The picture follows it.

## Drawing (`d.fx`)

`pen(points, color, width, seed)` · `line` · `dot` · `poly(points, fill)` · `ball(x, y, r, color, seed)` · `hatch` · `shine(x, y, r, color, t)` rays · `spark` · `fire(x, y, angle, length, width, t)` · `burst(x, y, u, size)` · `sparks` · `rush(x, y, t)` speed lines · `streak(from, to, u)` · `rock(x, y, r, t, { seed, detail, color, heat })` · `globe(x, y, r, spin)` · `inside(points, draw)` · `fade(a, draw)` · `shake`. `camera({ at, scale, yaw, pitch, persp })` turns a 3D point into `[x, y, depth, size]`: sort by depth and draw far to near.

`back: { mood: 'space' }`, `'sky'` or `'paint'` puts one painted picture on the page. Leave it out unless the place matters.

## What makes it good

1. **It must look drawn by hand.** Ink, flat color, hatching. No glows, blur, gradients or neon.
2. **Simple.** Bare paper, one thing to follow, two colors, red only for what's wrong.
3. **Show it first, then name it.** Plain words, then the real term with `name`. One or two per video.
4. **Compute it for real** when you can: a real network, a real orbit. Check the main fact and put its page in `source`.
5. **Build to one big picture** about two thirds in, and hold it for a second or two.
6. **End on half a sentence** that runs into the hook, like "So when your friend asks,". The last picture is the first picture.
7. **Write whole sentences.** The voice takes its tune from the punctuation, so clipped bits like "Here's the trick: Earth leans." come out wrong. Write "The real reason is that Earth is tilted." Join ideas with "so", "but" and "because". Keep `?` for real questions and `!` for real surprises.

Fix every `FIX` line, then look at the sheet. Nothing cut off, nothing covering words.
