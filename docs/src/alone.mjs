// One example's 3D part by itself, sized for the page.
import { sketch, hold, valuesOf } from '../../engine/live.mjs';
const BOX = [1000, 640];
/** The drawing's 3D part alone, filling BOX. The page sets the words itself, so labels only say where they point. */
export const alone = (mod, pose) => (d, v) => {
  let before = [],
    art = [],
    scene;
  const own = d.scene3.bind(d);
  d.scene3 = (o, f) => {
    if (scene) return scene;
    before = d.els.slice();
    scene = own(
      {
        ...o,
        fit: [0, 0, ...BOX],
        ...(pose.cut !== undefined && o.cut ? { cut: [...o.cut.slice(0, 3), pose.cut] } : {}),
      },
      s => {
        s.names = [];
        s.label = (target, text, o = {}) => {
          s.names.push({ target: typeof target === 'string' ? target : s.w(...target), text, ...o });
          return s;
        };
        if (mod.bare) {
          s.arrow = s.tag = () => s;
          const path = s.path;
          s.path = () => s;
          f(s);
          s.path = path;
          mod.bare(s, v);
        } else f(s);
        for (const p of s.parts) p.was = [p.fill, p.back];
        const flush = s.flush;
        s.flush = () => {
          for (const p of s.parts)
            if (p.was) {
              const c = s.d.tint?.[p.name];
              [p.fill, p.back] = c ? [s.d.col(c, 1), s.d.col(c, 1)] : p.was;
            }
          flush.call(s);
        };
      },
    );
    art = d.els.slice(before.length);
    return scene;
  };
  d.tint = pose.tint;
  d.math = () => {};
  d.texSize = () => ({ w: 1, h: 1 });
  mod.default(d, v); // What the file put behind the scene afterwards, like the network's thin lines, stays. Titles and notes go.
  if (scene) d.els = [...d.els.slice(0, Math.max(0, d.els.indexOf(art[0]))).filter(e => !before.includes(e)), ...art];
  d.scene = scene;
};
/** Sizes that suit every view. Worked out when the page is built, because it takes up to a second. */
export const measure = mod => {
  const { keep, low } = hold(alone(mod, {}), mod.vars, 'light'),
    v = valuesOf(mod.vars);
  sketch(alone(mod, {}), 'light', v, { keep, low });
  return JSON.parse(JSON.stringify(keep));
};
/** The page area a drawing covers in all these poses: [x0, y0, x1, y1]. The camera frames this. */
export const reach = (mod, keep, poses) => {
  const b = [1e9, 1e9, -1e9, -1e9];
  for (const p of poses) {
    const d = sketch(
      alone(mod, p),
      'light',
      { ...valuesOf(mod.vars), ...p.v },
      { keep: structuredClone(keep), low: {}, yaw: p.yaw, pitch: p.pitch || 0, zoom: 1, fast: true },
    );
    for (const e of d.els)
      if (e.type === 'text' && e.fontSize > 60)
        b[2] = Math.max(b[2], e.x + e.fontSize * 0.7 * e.text.length); /* the network's big answer */
      else if (e.points && !e.strokeStyle)
        for (const [x, y] of e.points) {
          b[0] = Math.min(b[0], x);
          b[1] = Math.min(b[1], y);
          b[2] = Math.max(b[2], x);
          b[3] = Math.max(b[3], y);
        }
  }
  return b.map(Math.round);
};

/** The sentence the file says its picture should leave you with. */
export const message = mod =>
  sketch(alone(mod, {}), 'light', valuesOf(mod.vars), { keep: [], low: {}, probe: true }).meta.message;
