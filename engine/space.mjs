// 3D for a moving stage. You place things in space; this works out where they land, what is in front, and which lines are hidden (those turn dashed).
// x right, y away from you, z up. Any unit. Everything is a pure function of the vars, so a view can be turned at any moment.
import { mix, circle, rect, gearOutline } from './kit.mjs';
import { core } from './core.mjs';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
  add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len = a => Math.hypot(...a),
  unit = a => {
    const l = len(a) || 1;
    return a.map(v => v / l);
  },
  mid = P => P.reduce((s, p) => add(s, p), [0, 0, 0]).map(v => v / P.length),
  rad = Math.PI / 180;
const AXES = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] },
  dir = a => unit(typeof a === 'string' ? AXES[a] : a);
/** Two directions across n, so that a drawing in them faces along n. */
const across = n => {
  const u = unit(Math.abs(n[2]) > 0.9 ? cross([0, 1, 0], n) : cross([0, 0, 1], n));
  return [u, cross(n, u)];
};
const area = p =>
  p.reduce((s, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return s + x * b - a * y;
  }, 0) / 2;
const within = ([x, y], P) => {
  let c = false;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
    const [a, b] = P[i],
      [m, n] = P[j];
    if (b > y !== n > y && x < ((m - a) * (y - b)) / (n - b) + a) c = !c;
  }
  return c;
};
const every = (P, n) => (P.length <= n ? P : Array.from({ length: n }, (_, i) => P[Math.floor((i * P.length) / n)]));

/** Where points of space land on the stage. */
export class Camera {
  constructor({ yaw = 35, pitch = 24, zoom = 1, center = [0, 0, 0], scale = 1, at = [480, 270] }) {
    const [cy, sy, cp, sp] = [Math.cos(yaw * rad), Math.sin(yaw * rad), Math.cos(pitch * rad), Math.sin(pitch * rad)];
    Object.assign(this, { cy, sy, cp, sp, at, center, scale: scale * zoom });
    this.g = [sy * cp, cy * cp, -sp]; // g points away from the viewer
  }
  p(x, y, z) {
    if (Array.isArray(x)) [x, y, z] = x;
    x -= this.center[0];
    y -= this.center[1];
    z -= this.center[2];
    const Y = x * this.sy + y * this.cy;
    return [
      this.at[0] + (x * this.cy - y * this.sy) * this.scale,
      this.at[1] - (z * this.cp + Y * this.sp) * this.scale,
    ];
  }
  /** The other way: the point of the level z = height under a stage point. For handles. */
  on(X, Y, height = 0) {
    const a = (X - this.at[0]) / this.scale,
      sp = Math.abs(this.sp) < 0.05 ? 0.05 : this.sp,
      b = ((this.at[1] - Y) / this.scale - (height - this.center[2]) * this.cp) / sp;
    return [this.center[0] + a * this.cy + b * this.sy, this.center[1] - a * this.sy + b * this.cy, height];
  }
}

export class Space extends Camera {
  constructor(k, cam) {
    super(cam);
    Object.assign(this, {
      k,
      solids: [],
      lines: [],
      labels: [],
      floors: [],
      R: [AXES.x, AXES.y, AXES.z],
      T: [0, 0, 0],
      seed: 1,
      tag: { pen: 1, alpha: 1 },
      light: unit([-0.45, -0.65, 0.85]),
      warn: new Set(),
      seen: [],
    });
    this.eps = 3 / this.scale;
  }
  // ---- placing
  r(v) {
    return [0, 1, 2].map(i => this.R[0][i] * v[0] + this.R[1][i] * v[1] + this.R[2][i] * v[2]);
  }
  w(p) {
    return add(this.r(p), this.T);
  }
  /** Everything placed inside fn turns with it. axis is 'x', 'y', 'z' or a direction. */
  turn(axis, deg, about, fn) {
    if (typeof about === 'function') [about, fn] = [[0, 0, 0], about];
    const n = dir(axis),
      c = Math.cos(deg * rad),
      s = Math.sin(deg * rad),
      rot = v =>
        add(
          add(
            v.map(q => q * c),
            cross(n, v),
            s,
          ),
          n,
          dot(n, v) * (1 - c),
        ),
      { R, T } = this,
      a = this.w(about);
    this.R = [AXES.x, AXES.y, AXES.z].map(e => this.r(rot(e)));
    this.T = [0, 0, 0];
    this.T = sub(a, this.r(about));
    fn(this);
    this.R = R;
    this.T = T;
    return this;
  }
  move(by, fn) {
    const T = this.T;
    this.T = this.w(by);
    fn(this);
    this.T = T;
    return this;
  }
  depth(p) {
    return dot(p, this.g);
  }
  tone(fill, n) {
    const q = Math.round(Math.max(-1, Math.min(1, dot(n, this.light))) * 7) / 7;
    return q >= 0.5 ? mix(fill, '#ffffff', (q - 0.5) * 0.4) : mix(fill, '#000000', (0.5 - q) * 0.3);
  }
  put(s) {
    s.tag = this.tag;
    s.seed = this.seed += 97;
    s.fill ??= this.k.pen.blue[1];
    s.order ??= s.glass ? 1 : 0;
    this.seen.push(...s.pts, ...(s.r ? AXES_ALL.map(a => add(s.c, a, s.r)) : []));
    this.solids.push(s);
    return this;
  }

  // ---- solids. Options: fill, glass (see through), order (higher is in front), name
  /** Middle, then [width, depth, height]. */
  box(c, [w, d, h], o = {}) {
    return this.prism(rect(-w / 2, -d / 2, w, d), h, { ...o, at: add(c, [0, 0, -h / 2]) });
  }
  /** A 2D outline pushed out along an axis, starting at `at`. holes are 2D outlines too. */
  prism(outline, height, { at = [0, 0, 0], axis = 'z', holes = [], top = 1, smooth = false, ...o } = {}) {
    const n = dir(axis),
      [u, v] = axis === 'z' ? [AXES.x, AXES.y] : across(n),
      ccw = p => (area(p) < 0 ? [...p].reverse() : p);
    return this.loft({
      o: this.w(at),
      u: this.r(u),
      v: this.r(v),
      n: this.r(n),
      h: height,
      s0: 1,
      s1: top,
      ring: ccw(outline),
      holes: holes.map(ccw),
      smooth,
      ...o,
    });
  }
  /** A round bar between two points. r2 makes a cone. bore makes a pipe. */
  cyl(a, b, r, { r2 = r, bore, n = 40, ...o } = {}) {
    const d = sub(b, a);
    return this.prism(circle(r, n), len(d), {
      at: a,
      axis: d,
      top: r2 / r,
      smooth: true,
      holes: bore ? [circle(bore, 24)] : [],
      ...o,
    });
  }
  cone(a, b, r, o = {}) {
    return this.cyl(a, b, r, { r2: 0, ...o });
  }
  /** Gears of one module mesh when their middles are module * (teethA + teethB) / 2 apart and a tooth faces a gap: use turn. */
  gear(c, axis, { teeth = 16, module = 1, thick = 1, turn = 0, bore, ...o } = {}) {
    const n = dir(axis),
      q = turn * rad;
    return this.prism(
      gearOutline(teeth, module).map(([x, y]) => [
        x * Math.cos(q) - y * Math.sin(q),
        x * Math.sin(q) + y * Math.cos(q),
      ]),
      thick,
      { at: add(c, n, -thick / 2), axis, holes: bore ? [circle(bore, 24)] : [], teeth: true, ...o },
    );
  }
  loft(s) {
    const P = (q, t) => {
        const k = s.s0 + ((s.s1 - s.s0) * t) / s.h;
        return add(add(add(s.o, s.u, q[0] * k), s.v, q[1] * k), s.n, t);
      },
      rim = every(s.ring, 16);
    s.reach = Math.max(...s.ring.map(q => Math.hypot(...q)));
    return this.put({ kind: 'loft', t0: 0, t1: s.h, P, ...s, pts: [0, s.h].flatMap(t => rim.map(q => P(q, t))) });
  }
  /** lit: a direction light comes from, which leaves the far half dark. lines: draws a globe's lines, so you can see it spin. */
  ball(c, r, { lit, lines, ...o } = {}) {
    const at = this.w(c);
    this.put({ kind: 'ball', c: at, r, lit: lit && unit(lit), pts: [at], ...o });
    if (lines) {
      const color = mix(o.fill || this.k.pen.blue[1], this.k.c.ink, 0.45),
        on = (la, lo) => add(c, [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)], r),
        O = { color, width: 1.2, hidden: 'none', quiet: true };
      for (let i = 0; i < 4; i++) this.curve(t => on(t * 2 * Math.PI, (i * Math.PI) / 4), { ...O, n: 40 });
      for (const l of [-0.6, 0, 0.6]) this.curve(t => on(l, t * 2 * Math.PI), { ...O, n: 40 });
    }
    return this;
  }
  /** z = f(x, y). color(x, y, z) paints it, for height or temperature. */
  surface(f, { x = [-1, 1], y = x, n = 14, color, ...o } = {}) {
    const X = i => x[0] + ((x[1] - x[0]) * i) / n,
      Y = i => y[0] + ((y[1] - y[0]) * i) / n,
      F = [];
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++)
        F.push(
          [
            [X(i), Y(j)],
            [X(i + 1), Y(j)],
            [X(i + 1), Y(j + 1)],
            [X(i), Y(j + 1)],
          ].map(([a, b]) => [a, b, f(a, b)]),
        );
    return this.mesh(F, { ...o, paint: color && (p => color(...p)) });
  }
  /** A profile [[radius, z], …] spun around the z axis, all the way or by `sweep` degrees. */
  lathe(profile, { sweep = 360, n = 28, ...o } = {}) {
    const m = Math.max(1, Math.round((n * sweep) / 360)),
      at = ([r, z], i) => {
        const a = ((sweep * i) / m) * rad;
        return [r * Math.cos(a), r * Math.sin(a), z];
      },
      F = [];
    for (let i = 0; i < m; i++)
      for (let j = 0; j + 1 < profile.length; j++)
        F.push([at(profile[j], i), at(profile[j], i + 1), at(profile[j + 1], i + 1), at(profile[j + 1], i)]);
    return this.mesh(F, o);
  }
  /** Any faces, each a list of 3D points. grid: false hides the lines between them. */
  mesh(faces, { grid = true, paint, ...o } = {}) {
    const F = faces.map(f => ({ pts: f.map(p => this.w(p)), tint: paint?.(mid(f)) }));
    return this.put({
      kind: 'mesh',
      F,
      grid,
      pts: every(
        F.flatMap(f => f.pts),
        400,
      ),
      ...o,
    });
  }
  /** A flat see-through sheet: a plane, a slice, a shadow. */
  sheet(pts, o = {}) {
    return this.put({ kind: 'sheet', glass: true, pts: pts.map(p => this.w(p)), ...o });
  }

  // ---- lines. They go dashed where a solid hides them. hidden: 'dash', 'none' or 'show'
  curve(path, { n = 60, ...o } = {}) {
    return this.trace(typeof path === 'function' ? Array.from({ length: n + 1 }, (_, i) => path(i / n)) : path, o);
  }
  line(a, b, o = {}) {
    return this.trace([a, b], o);
  }
  /** label sits past the tip. An arrow that points right at you turns into a dot, away from you into a cross. */
  arrow(a, b, o = {}) {
    return this.trace([a, b], { color: this.k.c.ink, width: 3, ...o, arrow: true });
  }
  measure(a, b, label, o = {}) {
    this.trace([a, b], { color: this.k.c.mute, width: 1.5, arrow: true, both: true, ...o });
    return label
      ? this.label(
          label,
          a.map((v, i) => (v + b[i]) / 2),
          { color: this.k.c.mute, size: 20, ...o },
        )
      : this;
  }
  trace(pts, o) {
    const W = pts.map(p => this.w(p));
    if (!o.quiet) this.seen.push(...W);
    this.lines.push({ pts: W, tag: this.tag, seed: (this.seed += 97), ...o });
    return this;
  }
  dot(p, { r = 6, color = this.k.c.ink, label, ...o } = {}) {
    this.lines.push({ dot: this.w(p), r, color, tag: this.tag, ...o });
    this.seen.push(this.w(p));
    return label ? this.label(label, p, { color, ...o }) : this;
  }
  floor(size = 4, step = 1, z = 0) {
    const P = [];
    for (let i = -size; i <= size + 1e-9; i += step)
      P.push(
        [
          [i, -size, z],
          [i, size, z],
        ],
        [
          [-size, i, z],
          [size, i, z],
        ],
      );
    this.floors.push({ tag: this.tag, P: P.map(l => l.map(p => this.w(p))) });
    return this;
  }
  axes(size = 3, names = ['x', 'y', 'z']) {
    Object.values(AXES).forEach((a, i) =>
      this.arrow(
        [0, 0, 0],
        a.map(v => v * size),
        { color: this.k.c.mute, width: 1.8, math: names[i], quiet: true },
      ),
    );
    return this;
  }

  // ---- words. They face the reader and stay clear of each other. off is in pixels
  label(text, p, { color = this.k.c.ink, size = 22, off = [0, -26], math } = {}) {
    this.labels.push({ text, math, at: this.p(this.w(p)), color, size, off, tag: this.tag });
    return this;
  }
  math(tex, p, o = {}) {
    return this.label(tex, p, { size: 28, ...o, math: true });
  }

  // ---- drawing it all
  inkOf(tag, fn) {
    const E = this.k.els,
      i = E.length;
    fn();
    for (const e of E.slice(i)) {
      if (tag.pen < 1) e.pen = tag.pen;
      if (tag.alpha < 1) e.opacity = Math.max(1, Math.round((e.opacity ?? 100) * tag.alpha));
    }
  }
  /** A solid as faces for the core. What a face's group is painted with goes in s.paints. */
  faces(s) {
    const part = s.part,
      out = [],
      put = (group, loops, n, two) =>
        out.push({ part, group, loops, n: Array.isArray(n[0]) ? null : n, N: Array.isArray(n[0]) ? n : null, two });
    const quad = (g, [a, b, c, e], [m, n, o, p]) => {
      put(g, [[a, b, c]], [m, n, o]);
      put(g, [[a, c, e]], [m, o, p]);
    };
    if (s.kind === 'loft') {
      const { P, ring, holes, t0, t1 } = s;
      let g = 2;
      for (const [t, k] of [
        [t0, -1],
        [t1, 1],
      ])
        if (s.s0 + ((s.s1 - s.s0) * t) / s.h > 1e-3)
          put(
            k > 0 ? 1 : 0,
            [ring, ...holes].map(l => l.map(q => P(q, t))),
            s.n.map(v => v * k),
          );
      [ring, ...holes].forEach((R, h) => {
        const side = h ? -1 : 1,
          L = R.length,
          W = R.map((a, i) => {
            const b = R[(i + 1) % L],
              p = [P(a, t0), P(b, t0), P(b, t1), P(a, t1)],
              e = sub(p[1], p[0]);
            return {
              p,
              n: unit(cross(len(e) > 1e-9 ? e : sub(p[2], p[3]), sub(mid([p[2], p[3]]), mid([p[0], p[1]])))).map(
                v => v * side,
              ),
            };
          }),
          av = (a, b) => (dot(a, b) > 0.8 ? unit(add(a, b)) : b);
        g++;
        W.forEach(({ p, n }, i) => {
          const was = W[(i + L - 1) % L].n;
          if (i && !(s.smooth || h) && dot(was, n) <= 0.8) g++;
          const a = av(was, n),
            b = av(W[(i + 1) % L].n, n);
          quad(g, p, [a, b, b, a]);
        });
      });
    } else if (s.kind === 'ball') {
      // its poles lie along the light, so the line between lit and dark is exact
      const w = s.lit || AXES.z,
        [u, v] = across(w),
        at = (i, j) => {
          const a = i * 15 * rad,
            b = (j * 15 - 90) * rad,
            c = Math.cos(b);
          return add(
            add(
              u.map(q => q * c * Math.cos(a)),
              v,
              c * Math.sin(a),
            ),
            w,
            Math.sin(b),
          );
        };
      for (let i = 0; i < 24; i++)
        for (let j = 0; j < 12; j++) {
          const N = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
          quad(
            s.lit && j < 6 ? 1 : 0,
            N.map(n => add(s.c, n, s.r)),
            N,
          );
        }
    } else if (s.kind === 'sheet') put(0, [s.pts], unit(cross(sub(s.pts[1], s.pts[0]), sub(s.pts[2], s.pts[0]))), true);
    else
      s.F.forEach((f, i) =>
        put(s.grid || f.tint ? i : 0, [f.pts], unit(cross(sub(f.pts[2], f.pts[0]), sub(f.pts.at(-1), f.pts[1]))), true),
      );
    return out;
  }
  /** Solids through the core. Returns the visible areas and lines of those that `want` picks. */
  trace3(solids, want) {
    solids.forEach((s, i) => {
      s.part = { id: i };
      s.pack = null;
    });
    const S = this.S,
      span = 480 / this.scale;
    const flags = solids.map(
        s => (s.lit || s.kind === 'mesh' ? 4 : 0) + (s.lit || s.kind === 'mesh' || s.kind === 'sheet' ? 2 : 0),
      ),
      faces = solids.flatMap(s => (s.F3 ??= this.faces(s)));
    for (const s of solids) for (const f of s.F3) f.part = s.part;
    const c = this.center,
      { cy, sy, cp, sp } = this,
      Y = c[0] * sy + c[1] * cy;
    // only the window that holds what is wanted, on the same pixel grid as the whole page (1000 x 580 from -20, -20), so nothing is drawn differently
    let x0 = 1e9,
      y0 = 1e9,
      x1 = -1e9,
      y1 = -1e9;
    for (const s of solids)
      if (!want || want(s))
        for (const f of s.F3)
          for (const l of f.loops)
            for (const q of l) {
              const [x, y] = this.p(q);
              if (x < x0) x0 = x;
              if (x > x1) x1 = x;
              if (y < y0) y0 = y;
              if (y > y1) y1 = y;
            }
    const lo = v => Math.max(0, Math.floor((v + 20) * S) - 24),
      X0 = lo(x0),
      Y0 = lo(y0),
      W = Math.max(4, Math.min(Math.ceil(1000 * S), Math.ceil((x1 + 20) * S) + 24) - X0),
      H = Math.max(4, Math.min(Math.ceil(580 * S), Math.ceil((y1 + 20) * S) + 24) - Y0),
      box = [-20, -20];
    this.size = [W, H];
    this.box = [X0 / S - 20, Y0 / S - 20];
    core.load([core.pack(faces)]);
    const info = core.raster(
      [
        W,
        H,
        X0,
        Y0,
        this.scale * S,
        (this.at[0] + 20 - (c[0] * cy - c[1] * sy) * this.scale) * S,
        (this.at[1] + 20 + (c[2] * cp + Y * sp) * this.scale) * S,
        0,
        cy,
        sy,
        cp,
        sp,
        span * 1.5e-3,
        span,
        ...this.g,
        ...this.shine,
        0,
        0,
        0,
        0,
        0,
      ],
      flags,
    );
    if (!want) return null;
    const page = r => r.map(q => [box[0] + q[0] / S, box[1] + q[1] / S]),
      of = k => (k >= 1 << 24 ? [solids[info[k - (1 << 24)].part], info[k - (1 << 24)].group] : [solids[k >> 2], 0]),
      keep = (list, get) => list.map(r => ({ ...r, at: get(r) })).filter(r => r.at[0] && want(r.at[0]));
    return {
      base: keep(core.regions(false), r => of(r.k)).map(r => ({ ...r, ring: page(r.ring) })),
      dark: !solids.some(s => want(s) && !s.glass)
        ? []
        : keep(core.regions(true), r => of(r.k >> 2)).map(r => ({ ...r, ring: page(r.ring) })),
      edges: keep(core.edges(S, ...box), e => [solids[e.part]]),
    };
  }
  /** Fills, then shade, then lines. The same look as a still drawing. */
  inkSolids(t) {
    const k = this.k,
      dk = k.meta.theme === 'dark';
    if (!t) return;
    for (const {
      ring,
      at: [s, group],
    } of t.base)
      this.inkOf(s.tag, () => {
        let fill = mix(k.c.bg, s.fill, dk ? 1 : 0.6);
        if (s.lit && group) fill = mix(s.fill, dk ? '#000000' : '#16181d', 0.72);
        if (s.kind === 'mesh') {
          const f = s.F[group] || {},
            F = s.F3[group],
            up = F && this.depth(F.n) < 0;
          fill = this.tone(mix(f.tint || s.fill, k.c.bg, dk ? 0 : 0.12), F ? (up ? F.n : F.n.map(v => -v)) : AXES.z);
        }
        k.poly(ring, {
          fill,
          stroke: null,
          seed: s.seed,
          ...(s.glass ? { opacity: s.kind === 'sheet' ? 40 : 30 } : {}),
        });
      });
    for (const {
      ring,
      a,
      k: key,
      at: [s],
    } of t.dark)
      if (a > 160 && !s.glass)
        this.inkOf(s.tag, () => {
          const two = (key & 3) === 2;
          k.poly(ring, {
            fill: mix(s.fill, dk ? '#000000' : k.c.ink, dk ? 0.45 : two ? 0.42 : 0.3),
            stroke: 'none',
            strokeColor: 'transparent',
            fillStyle: two ? 'cross-hatch' : 'hachure',
            strokeWidth: two ? 1 : 1.5,
            roughness: 1,
            seed: s.seed,
          });
        });
    for (const {
      runs,
      k: kind,
      at: [s],
    } of t.edges)
      this.inkOf(s.tag, () => {
        const fine = s.kind === 'mesh' && kind === 1;
        if (fine && !s.grid) return;
        for (const [Q, smooth] of runs)
          k.line(Q, {
            strokeColor: fine ? mix(s.fill, k.c.ink, 0.5) : s.stroke || k.c.ink,
            strokeWidth: fine ? 0.9 : kind === 2 ? (s.teeth ? 1.3 : 1.9) : 1,
            roughness: 0.5,
            smooth,
            seed: s.seed,
          });
      });
  }
  solidBlocks(s) {
    return !s.glass && s.tag.alpha > 0.6 && s.tag.pen > 0.6;
  }
  flush() {
    const k = this.k,
      line = mix(k.c.mute, k.c.bg, 0.62),
      full = this.solids.filter(s => this.solidBlocks(s)),
      thin = this.solids.filter(s => !s.glass && !full.includes(s)),
      glass = this.solids.filter(s => s.glass),
      v = this.g;
    this.S = 1.5;
    this.shine = unit(
      [0, 1, 2].map(
        i => -0.3 * [this.cy, -this.sy, 0][i] + 0.55 * [this.sy * this.sp, this.cy * this.sp, this.cp][i] - 0.78 * v[i],
      ),
    );
    for (const f of this.floors)
      this.inkOf(f.tag, () =>
        f.P.forEach((l, i) =>
          k.line(
            l.map(p => this.p(p)),
            { strokeWidth: 1, strokeColor: line, roughness: 0.4, seed: i + 5 },
          ),
        ),
      );
    // what is faint, half drawn or glass is traced against the solids, but hides nothing itself
    const over = [
      ...(thin.length ? [this.trace3([...full, ...thin], s => thin.includes(s))] : []),
      ...glass
        .sort((a, b) => this.depth(mid(b.pts)) - this.depth(mid(a.pts)))
        .map(g => this.trace3([...full, g], s => s === g)),
    ];
    this.solid = full.length > 0;
    if (this.solid) this.inkSolids(this.trace3(full, () => true));
    for (const t of over) this.inkSolids(t);
    for (const s of glass)
      if (s.kind === 'loft' && !s.smooth)
        this.inkOf(s.tag, () => {
          const { P, ring, t0, t1 } = s,
            away = this.depth(s.n) > 0,
            far = away ? t1 : t0,
            near = away ? t0 : t1,
            N = ring.length,
            seen = ring.map((a, i) => {
              const b = ring[(i + 1) % N];
              return this.depth(cross(sub(P(b, t0), P(a, t0)), s.n)) < 0;
            });
          ring.forEach((a, i) => {
            const o = { strokeWidth: 1.2, strokeStyle: 'dashed', strokeColor: k.c.mute, roughness: 0 };
            if (!seen[i]) k.line([this.p(P(a, far)), this.p(P(ring[(i + 1) % N], far))], o);
            if (!seen[i] && !seen[(i + N - 1) % N]) k.line([this.p(P(a, far)), this.p(P(a, near))], o);
          });
        });
    this.lines.forEach(l =>
      this.inkOf({ ...l.tag, pen: 1 }, () => (l.dot ? l.tag.pen > 0.5 && this.inkDot(l) : this.inkLine(l))),
    );
    this.inkLabels();
    return this;
  }
  /** Is this point behind a solid? */
  covered(P) {
    if (!this.solid) return false;
    const [x, y] = this.p(P);
    return core.behind((x - this.box[0]) * this.S, (y - this.box[1]) * this.S, -this.depth(P) + 5 / this.scale);
  }
  inkLine({ pts, tag, seed, color = this.k.c.ink, width = 2.2, dash, arrow, both, hidden = 'dash', label, math }) {
    if (tag.pen <= 0.01) return;
    const k = this.k,
      two = pts.length === 2,
      Q = [];
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = this.p(pts[i]),
        b = this.p(pts[i + 1]),
        n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[1] - b[1]) / 9));
      for (let j = 0; j < n; j++) Q.push(add(pts[i], sub(pts[i + 1], pts[i]), j / n));
    }
    Q.push(pts.at(-1));
    const D = [0];
    for (let i = 1; i < Q.length; i++) D.push(D[i - 1] + len(sub(Q[i], Q[i - 1])));
    if (tag.pen < 1) {
      const L = D.at(-1) * tag.pen,
        m = D.findIndex(d => d >= L),
        i = Math.max(1, m);
      Q.splice(i, Infinity, add(Q[i - 1], sub(Q[i], Q[i - 1]), (L - D[i - 1]) / (D[i] - D[i - 1] || 1)));
    }
    const [s0, s1] = [this.p(Q[0]), this.p(Q.at(-1))],
      long = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]),
      o = { strokeColor: color, strokeWidth: width, roughness: two ? 0.7 : 0.35, seed };
    if (label || math) {
      const u = long > 8 ? [(s1[0] - s0[0]) / long, (s1[1] - s0[1]) / long] : [0, -1.4];
      this.labels.push({
        text: math || label,
        math: !!math,
        at: s1,
        off: [u[0] * 24, u[1] * 22],
        color,
        size: math ? 26 : 22,
        tag,
      });
    }
    if (arrow && two && long < 12) {
      const away = this.depth(sub(Q.at(-1), Q[0])) > 0;
      k.circle(...s1, 10, { fill: k.c.bg, stroke: color, width: 2, roughness: 0.5 });
      if (away)
        for (const m of [1, -1])
          k.line(
            [
              [s1[0] - 6, s1[1] - 6 * m],
              [s1[0] + 6, s1[1] + 6 * m],
            ],
            o,
          );
      else k.circle(...s1, 3, { fill: color, stroke: null });
      return;
    }
    const hid = hidden === 'show' ? Q.map(() => false) : Q.map(q => this.covered(q)),
      runs = [];
    let run = [Q[0]];
    for (let i = 1; i < Q.length; i++) {
      if (hid[i] === hid[i - 1]) {
        run.push(Q[i]);
        continue;
      }
      let a = Q[i - 1],
        b = Q[i];
      for (let j = 0; j < 4; j++) {
        const m = add(a, sub(b, a), 0.5);
        this.covered(m) === hid[i - 1] ? (a = m) : (b = m);
      }
      run.push(a);
      runs.push([run, hid[i - 1]]);
      run = [a, Q[i]];
    }
    runs.push([run, hid.at(-1)]);
    runs.forEach(([r, h], i) => {
      if (h && hidden === 'none') return;
      const P = (two ? [r[0], r.at(-1)] : r).map(p => this.p(p)),
        L = P.slice(1).reduce((s, p, j) => s + Math.hypot(p[0] - P[j][0], p[1] - P[j][1]), 0);
      if (L < 1.5) return;
      const S = {
          ...o,
          ...(h
            ? { strokeStyle: 'dashed', strokeWidth: Math.min(width, 1.6), opacity: 60 }
            : dash
              ? { strokeStyle: 'dashed' }
              : {}),
        },
        head = arrow && i === runs.length - 1;
      head || (both && !i)
        ? k.freeArrow(P, {
            ...S,
            ...(head ? {} : { endArrowhead: null }),
            ...(both && !i ? { startArrowhead: 'arrow' } : {}),
          })
        : k.line(P, S);
    });
  }
  inkDot({ dot: p, r, color }) {
    const h = this.covered(p);
    this.k.circle(
      ...this.p(p),
      r,
      h
        ? { fill: this.k.c.bg, stroke: color, width: 1.5 }
        : { fill: color, stroke: this.k.c.bg, width: 1.5, roughness: 0.4 },
    );
  }
  inkLabels() {
    const k = this.k,
      B = this.labels
        .filter(l => l.tag.pen > 0.3)
        .map(l => {
          const n = String(l.text).split('\n'),
            w = l.math ? k.wide(l.text, l.size) : Math.max(...n.map(s => s.length)) * l.size * 0.52,
            h = l.math ? l.size * 1.1 : l.size * 1.25 * n.length,
            side = l.off[0] ? (((Math.sign(l.off[0]) * Math.abs(l.off[0])) / Math.hypot(...l.off)) * w) / 2 : 0;
          return { l, w, h, x: l.at[0] + l.off[0] + side, y: l.at[1] + l.off[1] };
        });
    for (let n = 0; n < 12; n++)
      for (let i = 0; i < B.length; i++)
        for (let j = i + 1; j < B.length; j++) {
          const a = B[i],
            b = B[j],
            X = (a.w + b.w) / 2 + 6 - Math.abs(a.x - b.x),
            Y = (a.h + b.h) / 2 + 2 - Math.abs(a.y - b.y);
          if (X > 0 && Y > 0) {
            const s = ((a.y <= b.y ? 1 : -1) * Math.min(Y, X)) / 2;
            a.y -= s;
            b.y += s;
          }
        }
    for (const { l, w, h, x, y } of B) {
      const X = Math.max(w / 2 + 8, Math.min(952 - w / 2, x)),
        Y = Math.max(h / 2 + 4, Math.min(536 - h / 2, y));
      this.inkOf({ ...l.tag, pen: Math.min(1, (l.tag.pen - 0.3) / 0.7) }, () =>
        l.math
          ? k.math(X, Y - h / 2, l.text, { size: l.size, color: l.color, overArt: true })
          : k.text(X, Y - h / 2, l.text, { size: l.size, color: l.color, align: 'center', overArt: true }),
      );
    }
  }
}
const AXES_ALL = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/** Draws named things in one shared space. Each can be drawn, faded and dimmed by itself, and still hides the others correctly. */
export function drawWorld(k, v, W) {
  const w = new Space(k, camOf(v, W));
  w.v = v;
  for (const n in W.things) {
    const pen = v['_p:' + n],
      alpha = v['_a:' + n] * v['_d:' + n];
    if (pen <= 0 || alpha < 0.01) continue;
    w.tag = { pen, alpha };
    w.name = n;
    W.things[n](w, v);
  }
  w.flush();
  w.warn.forEach(x => W.warn.add(x));
  return w;
}
export const camOf = (v, W) => ({
  yaw: v.yaw + (v._yaw || 0),
  pitch: Math.max(-89, Math.min(89, v.pitch + (v._pitch || 0))),
  zoom: v.zoom * (v._zoom || 1),
  center: [v._cx, v._cy, v._cz],
  scale: W.scale,
  at: W.at,
});
/** Finds the middle and the size of everything, over every state the story passes through, so nothing needs to be measured by hand. */
export function fitWorld(k, states, W) {
  const [x0, y0, x1, y1] = W.room;
  W.at = [(x0 + x1) / 2, (y0 + y1) / 2];
  if (W.center && W.scale) return;
  const pts = [],
    probe = new Space(k, { scale: 50 });
  for (const v of states)
    for (const n in W.things) {
      W.things[n](probe, v);
    }
  pts.push(...probe.seen);
  if (!pts.length) pts.push([1, 1, 1], [-1, -1, -1]);
  W.center ??= [0, 1, 2].map(i => (Math.min(...pts.map(p => p[i])) + Math.max(...pts.map(p => p[i]))) / 2);
  if (!W.scale) {
    let X = 1e-6,
      Y = 1e-6;
    for (const { yaw, pitch } of states) {
      const c = new Camera({ yaw, pitch, center: W.center, at: [0, 0] });
      for (const p of pts) {
        const [a, b] = c.p(p);
        X = Math.max(X, Math.abs(a));
        Y = Math.max(Y, Math.abs(b));
      }
    }
    W.scale = Math.min((x1 - x0) / 2 / X, (y1 - y0) / 2 / Y) * 0.9;
    // the reader may turn it, so from most sides it should still fit, with less room to spare
    let A = 1e-6,
      B = 1e-6;
    for (let yaw = 0; yaw < 360; yaw += 30)
      for (const pitch of [states[0].pitch, 65]) {
        const c = new Camera({ yaw, pitch, center: W.center, at: [0, 0] });
        for (const p of pts) {
          const [a, b] = c.p(p);
          A = Math.max(A, Math.abs(a));
          B = Math.max(B, Math.abs(b));
        }
      }
    W.scale = Math.min(W.scale, (((x1 - x0) / 2) * 1.1) / A, 268 / B);
  }
}
