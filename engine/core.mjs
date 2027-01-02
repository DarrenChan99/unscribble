// The way into the Rust core (core/src), which is WebAssembly, so the same file runs in Node and in a page.
import wasm from './core.wasm.mjs';
let X, loaded, size;
const wake = () =>
  (X ??= new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(wasm), c => c.charCodeAt(0)))).exports); // only when something is 3D
// Fresh views each time: the memory moves when it grows.
const f64 = (at, n) => new Float64Array(X.memory.buffer, at, n),
  out = n => f64(X.output(), n),
  send = v => {
    wake();
    f64(X.input(v.length), v.length).set(v);
  },
  total = (l, f) => l.reduce((s, q) => s + f(q), 0);
const KIND = { prism: 0, lathe: 1, tube: 2, surf: 3, ball: 4 };
/** Reads lists of points out of the core's answer. */
const reader = () => {
  const o = new Float64Array(X.memory.buffer, X.output());
  let i = 0;
  return {
    n: () => o[i++],
    list: (n, f) => {
      const l = Array(n);
      for (let k = 0; k < n; k++) l[k] = f();
      return l;
    },
    xy: () => [o[i++], o[i++]],
    xyc: () => {
      const p = [o[i++], o[i++]];
      if (o[i++]) p.push(1);
      return p;
    },
  };
};
export const core = {
  /** A solid as packed faces. head: its frame, part, whether it may be cut, and the part's groups so far. */
  solid(kind, head, args) {
    send([...head, ...args]);
    const n = X.solid(KIND[kind]),
      b = out(X.out_len()).slice(1);
    b.faces = n;
    return [b, out(1)[0]];
  },
  /** Faces given one by one as { part, group, loops, n or N, two }, packed the same way. */
  pack(faces) {
    let n = 0;
    for (const f of faces) {
      let p = 0;
      for (const l of f.loops) p += l.length;
      n += 7 + f.loops.length + p * 3 + (f.n ? 0 : f.loops[0].length * 3);
    }
    const b = new Float64Array(n);
    let i = 0;
    const put = q => {
      b[i++] = q[0];
      b[i++] = q[1];
      b[i++] = q[2];
    };
    b.faces = faces.length;
    for (const f of faces) {
      b[i++] = f.part.id;
      b[i++] = f.group;
      b[i++] = (f.two ? 1 : 0) + (f.n ? 2 : 0) + (f.part.cut !== false ? 4 : 0);
      put(f.n || f.N[0]);
      b[i++] = f.loops.length;
      for (const l of f.loops) b[i++] = l.length;
      for (const l of f.loops) l.forEach(put);
      if (!f.n) f.N.forEach(put);
    }
    return b;
  },
  /** Packed faces read back, for what looks at them one by one. */
  unpack(b, part) {
    const F = [];
    let i = 0;
    const p3 = () => [b[i++], b[i++], b[i++]],
      many = n => Array.from({ length: n }, p3);
    while (i < b.length) {
      i++;
      const group = b[i++],
        fl = b[i++],
        n = p3(),
        lens = Array.from({ length: b[i++] }, () => b[i++]),
        loops = lens.map(many);
      F.push({ part, group, two: !!(fl & 1), n: fl & 2 ? n : null, N: fl & 2 ? null : many(lens[0]), loops });
    }
    return F;
  },
  /** Makes these packed faces the scene the calls below are about. */
  load(packs) {
    wake();
    if (loaded === packs && size === packs.length) return;
    const n = total(packs, p => p.length),
      b = f64(
        X.mesh(
          n,
          total(packs, p => p.faces),
        ),
        n,
      );
    let i = 0;
    for (const p of packs) {
      b.set(p, i);
      i += p.length;
    }
    loaded = packs;
    size = packs.length;
  },
  /** How far the scene reaches before scale: [x0, y0, x1, y1], or null when a point is not a number. rest: the shadow, then the marks. */
  extent(cam, rest) {
    send([...cam, ...rest]);
    return X.extent() ? [...out(4)] : null;
  },
  points(step, rest) {
    send(rest);
    return out(X.points(step)).slice();
  },
  /** The middle of points, and half the width and height they need when turned all the way around at each pitch. */
  reach(lists, pitches) {
    const all = new Float64Array(total(lists, l => l.length));
    let i = 0;
    for (const l of lists) {
      all.set(l, i);
      i += l.length;
    }
    send(all);
    const R = pitches.map(p => {
      X.reach(p);
      return [...out(5)];
    });
    return { mid: R[0].slice(0, 3), x: Math.max(...R.map(r => r[3])), y: R[0][4] };
  },
  middle(part) {
    X.middle(part);
    return [...out(3)];
  },
  /** Casts the shadow the next raster draws. Returns the page it covers. */
  shade(part, head) {
    send(head);
    X.shade(part);
    return [...out(4)];
  },
  /** Draws the loaded scene into the depth buffer. head: the numbers `raster` reads first. Returns what each label stands for. */
  raster(head, flags, shadow) {
    send([...head, flags.length, ...flags]);
    const r = X.raster(shadow ? 1 : 0),
      o = out(r * 4);
    return Array.from({ length: r }, (_, j) => ({
      part: o[j * 4],
      group: o[j * 4 + 1],
      back: !!o[j * 4 + 2],
      sec: !!o[j * 4 + 3],
    }));
  },
  /** Areas of one color, or with dark, of one shade: { k, a: area, ring }. */
  regions(dark) {
    const n = X.regions(dark ? 1 : 0),
      r = reader();
    return r.list(n, () => ({ k: r.n(), a: r.n(), ring: r.list(r.n(), r.xy) }));
  },
  /** Lines to ink, as strokes on the page: { k: 1 fold or 2 outline, part, runs: [points, curved] }. S: samples per pixel. x, y: the page's corner. */
  edges(S, x, y) {
    X.edges(S);
    const n = X.strokes(S, x, y),
      r = reader();
    return r.list(n, () => ({
      k: r.n(),
      part: r.n(),
      runs: r.list(r.n(), () => {
        const curved = !!r.n();
        return [r.list(r.n(), r.xy), curved];
      }),
    }));
  },
  /** A line through the solids, split where it goes behind one: { seen, end, P }. split: false draws it all as one. */
  ink(head, W, split, smooth) {
    send([...head, ...W.flat()]);
    const n = X.ink(W.length, split ? 1 : 0, smooth ? 1 : 0),
      r = reader();
    return r.list(n, () => ({ seen: !!r.n(), end: !!r.n(), P: r.list(r.n(), r.xy) }));
  },
  behind: (x, y, z) => !!X.behind(x, y, z),
  spot: (part, side, S) => X.spot(part, side, S),
  labels: n => new Int32Array(X.memory.buffer, X.label_ptr(), n),
  /** How near each pixel is, larger is nearer. For pictures of the engine at work. */
  depth: n => new Float32Array(X.memory.buffer, X.depth_ptr(), n),
};
/** Joins the crumbs of a line and drops those left on their own, as `edges` does with the lines it finds. s: samples per pixel. */
export function tidy(E, s = 2) {
  send(E.flatMap(e => [e.k, e.part, e.P.length, ...e.P.flatMap(q => [q[0], q[1], q[2] || 0])]));
  const n = X.join(E.length, s),
    r = reader();
  return r.list(n, () => ({ k: r.n(), part: r.n(), P: r.list(r.n(), r.xyc) }));
}
