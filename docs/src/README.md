# The site

One sheet of paper. Your scroll position is one number, and everything drawn is worked out from it, so scrolling back undoes it exactly.

- `drawings.mjs`: the drawings on the sheet. **To add one, add a line**, then build with `--demos --stills`.
- `page.html`, `site.css`: the words and how they look. `../index.html` is made from them, so don't edit it.
- `site.mjs`: scrolling, camera, pen, names, dragging and the question.
- `worker.mjs`, `strokes.mjs`, `alone.mjs`: the real engine, on other threads. It works out the strokes ahead of the reader, and the page only draws them.

```bash
node docs/src/build.mjs                    # the page
node docs/src/build.mjs --demos --stills   # also the pages of single drawings, and the pictures for no scripts
node docs/src/check.mjs                    # everything that can break, in a real browser
```

It works from `file://` and under any path. Without scripts, or with reduced motion, readers get the same words with finished drawings.

## Put it online

It is a static site with no build step. On Vercel, set the root directory to `docs`. `vercel.json` there turns the build off and sets caching, and `.vercelignore` keeps this folder out.

The public address is set once, as `homepage` in `package.json`. Change it everywhere with `node scripts/address.mjs https://your-site.vercel.app`. The site itself works at any address. Only link previews and the README need the real one.
