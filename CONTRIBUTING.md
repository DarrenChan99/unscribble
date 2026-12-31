# Add a drawing

Pick something you know well. One file is enough.

1. Copy the closest file in [`examples`](examples) and change it, or ask your agent to `/draw` it.
2. Run it: `node engine/draw.mjs examples/yours.mjs --out out --turn`
3. Fix everything the checker prints, then look at the picture yourself.
4. Open a pull request with the file, the picture, and **how you know it's right**: your job or study, a datasheet, or a book.

Your name goes in a comment at the top of the file.

**A good drawing** makes one point, uses real proportions, and shows the thing itself instead of a box with its name in it.

## Found a mistake?

A wrong fact in a drawing matters more than a bug. Open an issue with the "Wrong fact" form.

## Change the engine

```bash
npm run format   # Prettier and rustfmt
npm test
```

The tests also install the package into an empty folder and draw, the way a new user would. For lessons, run `node test/player.mjs docs/demos/explain-*.html`, which presses every button with a real mouse. The 3D core is Rust, and you only need it to change `core/`: `rustup target add wasm32-unknown-unknown`, then `sh core/build.sh`.

If a drawing needs a workaround, that's a bug in the engine. Please report it.
