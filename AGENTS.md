# For AI agents

Unscribble draws hand-drawn 3D pictures and builds short lessons. You write one small `.mjs` file. The engine draws it on this computer. It needs Node 22.20 or newer, and no image model or extra API key.

## Someone asked for a drawing or a lesson

In their folder, run the one that fits, with their own words:

```bash
npx -y github:DarrenChan99/unscribble start draw "how a jet engine works"
npx -y github:DarrenChan99/unscribble start explain "why the moon has phases"
```

If it prints `DONE`, give them the files it lists. If not, it prints the one page you need. Follow that page.

Inside this repo, use `node cli.mjs` in place of `npx -y github:DarrenChan99/unscribble`.

## Read only what you need

- [skills/draw/SKILL.md](skills/draw/SKILL.md): one drawing, or a change to one
- [skills/explain/SKILL.md](skills/explain/SKILL.md): a lesson
- [skills/explain/references/reel.md](skills/explain/references/reel.md): a vertical video
- [examples](examples): finished drawings. Start from the closest one

## Commands

```bash
npx -y github:DarrenChan99/unscribble draw my.mjs --quick         # one picture to look at, my.view.png, with no browser
npx -y github:DarrenChan99/unscribble draw my.mjs --turn          # .excalidraw, .svg, .png and a page they can turn
npx -y github:DarrenChan99/unscribble parts my.mjs                # the names you can change
npx -y github:DarrenChan99/unscribble edit my.mjs fan color=red   # change one part. Don't rewrite the file
npx -y github:DarrenChan99/unscribble doctor                      # what is missing, and how to fix it
```

- Look at the picture before you hand it over. The check finds overlaps, not wrong facts.
- The first full drawing downloads a small browser, once.

## Someone wants it installed

```bash
npx skills add DarrenChan99/unscribble
```

## Working on this repo

- `core/src` is the Rust core. `engine` is the JavaScript around it. `docs/src` is the website.
- Read [CONTRIBUTING.md](CONTRIBUTING.md) first.
- `docs/index.html`, `docs/site.js` and `docs/engine.js` are built files. Change `docs/src`, then run `node docs/src/build.mjs`.
- Measured numbers live in `bench/engine.json` and `bench/compare.json`. [bench/README.md](bench/README.md) says how to update them.
