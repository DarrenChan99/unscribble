// On a phone: things that stand side by side go one under the other, each as wide as the page. Nothing is redrawn, only moved and made larger.
import { measure } from './kit.mjs';
import { linkPoints } from './links.mjs';
import { tex } from './stage.mjs';
const join = (a, b) =>
    a ? [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])] : b,
  words = e => e.type === 'text' || e.type === 'math';
/** Where an element is: [left, top, right, bottom]. */
export function extent(e, by = {}) {
  if (e.type === 'text') {
    const w = measure(e.text, e.fontSize),
      h = e.text.split('\n').length * e.fontSize * 1.25,
      x = e._align === 'center' ? e.x - w / 2 : e._align === 'right' ? e.x - w : e.x,
      a = e.angle || 0,
      W = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)),
      H = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a)),
      X = x + w / 2,
      Y = e.y + h / 2;
    return [X - W / 2, Y - H / 2, X + W / 2, Y + H / 2];
  }
  if (e.type === 'math') {
    const m = tex(e.tex),
      w = m.w * e.size,
      x = e.center ? e.x - w / 2 : e.x;
    return [x, e.y, x + w, e.y + m.h * e.size];
  }
  const P = e.from ? linkPoints(e, by) : e.points;
  if (P) return P.reduce((b, [x, y]) => join(b, [x, y, x, y]), null);
  return [e.x, e.y, e.x + (e.width || 0), e.y + (e.height || 0)];
}
/** Things to place: each 3D picture is one, every other element is one. views: the same drawing at several slider values. */
function things(views, keep) {
  const S = [],
    out = [];
  for (const d of views) {
    const by = Object.fromEntries(d.els.map(e => [e.id, e]));
    for (const e of d.els) {
      const b = extent(e, by);
      if (!b) continue;
      if (e.in == null) out.push({ b, e });
      else (S[e.in] ??= { b: null, scene: e.in }).b = join(S[e.in].b, b);
    }
  }
  S.forEach((s, i) => {
    const k = keep[i];
    if (k?.cols) s.b = join(s.b, [k.cols[0] - k.wl, 2 * k.mid[1] - k.low, k.cols[2] + k.wr, k.low]);
  });
  return [...S.filter(Boolean), ...out]; // the room it needs when turned
}
/** Cuts through empty strips along one axis, widest strip first, as long as every piece keeps `least`. */
function cuts(T, axis, gap, least) {
  const R = T.map(t => [t.b[axis], t.b[axis + 2]]).sort((p, q) => p[0] - q[0]),
    free = [],
    lo = R[0][0];
  let end = R[0][1];
  for (const [a, b] of R) {
    if (a - end >= gap) free.push([a - end, (a + end) / 2, end, a]);
    end = Math.max(end, b);
  }
  const C = [];
  for (const f of free.sort((p, q) => q[0] - p[0])) {
    const E = [...C, f].sort((p, q) => p[1] - q[1]);
    if (E.every((c, i) => c[2] - (i ? E[i - 1][3] : lo) >= least) && end - E.at(-1)[3] >= least) C.push(f);
  }
  return C.map(c => c[1]).sort((p, q) => p - q);
}
/** How to stack a drawing on a page `px` pixels wide, or null if nothing stands side by side. unit: drawing units in a pixel. */
export function stack(views, keep, px, unit) {
  const T = things(views, keep);
  if (!T.length) return null;
  const all = T.reduce((b, t) => join(b, t.b), null),
    W = all[2] - all[0],
    H = all[3] - all[1],
    mid = (t, a) => (t.b[a] + t.b[a + 2]) / 2,
    parts = (T, a, C) => [...C, 1e9].map((c, i) => T.filter(t => mid(t, a) < c && mid(t, a) >= (i ? C[i - 1] : -1e9)));
  if (!cuts(T, 0, 12, W * 0.22).length && T.length < 2) return null;
  const rowAt = cuts(T, 1, 12, H * 0.25),
    rows = parts(T, 1, rowAt),
    cols = rows.map(r => cuts(r, 0, 12, W * 0.22));
  let R = rowAt,
    C = cols;
  if (!(R.length && cols.every(c => c.length))) {
    R = [];
    C = [cuts(T, 0, 12, W * 0.22)];
  }
  if (!C.some(c => c.length)) return null; // a grid is read row by row, anything else column by column
  const wide = px * unit,
    side = 12 * unit,
    space = 20 * unit,
    blocks = [];
  let y = side;
  (R.length ? rows : [T]).forEach((row, r) =>
    parts(row, 0, C[r]).forEach((G, c) => {
      const b = G.reduce((b, t) => join(b, t.b), null),
        least = Math.min(...G.filter(t => t.e && words(t.e)).map(t => t.e.fontSize || t.e.size * 0.8)),
        scene = G.some(t => t.scene != null),
        k = Math.min((wide - 2 * side) / (b[2] - b[0]), scene ? 1e9 : Math.max(1, (14.5 * unit) / least)); // small print grows to 14 px, not to a headline
      blocks.push({ r, c, k, x: (wide - (b[2] - b[0]) * k) / 2 - b[0] * k, y: y - b[1] * k });
      y += (b[3] - b[1]) * k + space;
    }),
  );
  y += side - space;
  const scenes = {};
  T.forEach(t => {
    if (t.scene != null) scenes[t.scene] = find(t.b);
  });
  function find(b) {
    const x = (b[0] + b[2]) / 2,
      v = (b[1] + b[3]) / 2,
      r = R.filter(q => v >= q).length,
      c = C[r].filter(q => x >= q).length;
    return blocks.findIndex(q => q.r === r && q.c === c);
  }
  return {
    box: [0, 0, wide, y],
    blocks,
    of: (e, by) => (e.in != null ? scenes[e.in] : find(extent(e, by) || [0, 0, 0, 0])),
  };
}
