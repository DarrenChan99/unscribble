// A drawing file run again and again: for another view, or another value of its vars.
import { Kit } from './kit.mjs';
import { tex } from './stage.mjs';
export const valuesOf = vars => Object.fromEntries(Object.entries(vars || {}).map(([k, o]) => [k, o.value ?? o.max]));
/** One drawing of one view. live: { yaw, pitch, zoom, fast, keep }. */
export function sketch(fn, theme, v, live) {
  const d = new Kit(theme);
  d.texSize = (t, size) => {
    const m = tex(t);
    return { w: m.w * size, h: m.h * size };
  };
  d.live = { ...live, n: undefined };
  if (live?.file) {
    d.file = live.file;
    d.log = [];
  }
  fn(d, v);
  d.els = d.shown();
  return d;
}
/** Every view the reader can reach, tried once, so the size suits them all. */
export function hold(fn, vars, theme, more) {
  const keep = [],
    v = valuesOf(vars),
    low = {},
    all = [
      v,
      ...Object.entries(vars || {}).flatMap(([k, o]) =>
        [0, 0.25, 0.5, 0.75, 1].map(u => ({ ...v, [k]: o.min + (o.max - o.min) * u })),
      ),
    ];
  for (const q of all) sketch(fn, theme, q, { ...more, keep, low, probe: true });
  return { keep, low };
}
/** May the solids be kept while only the view changes? Draws a turned view both ways and compares. */
export function keeps(fn, theme, v, view, held) {
  const plain = e => JSON.stringify(e.els);
  try {
    const kept = [],
      turned = { ...view, yaw: (view.yaw || 0) + 40 },
      go = q => sketch(fn, theme, v, { ...held, ...q, kept });
    go(view);
    return held.keep.length > 0 && plain(go(turned)) === plain(sketch(fn, theme, v, { ...held, ...turned }));
  } catch {
    return false;
  }
}
/** Draws views quickly: while only the view changes, the solids are kept, if that draws nothing differently. same: the answer of keeps(), when it is known already. */
export function artist(fn, vars, same = null) {
  let held, kept, was;
  return (theme, v, view) => {
    held ??= hold(fn, vars, theme, { phone: view.phone });
    const key = theme + JSON.stringify(v),
      run = kept => sketch(fn, theme, v, { ...held, ...view, kept });
    same ??= keeps(fn, theme, v, view, held);
    if (!same) return run();
    if (key !== was) {
      kept = [];
      was = key;
    }
    return run(kept);
  };
}
