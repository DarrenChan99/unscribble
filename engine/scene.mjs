// 3D for the kit. Solids go into a depth buffer; what is visible is traced back into a few pen strokes and hatched shapes.
// So parts may tilt, curve, overlap or pass through each other, and nothing has to be sorted by hand.
import { mix, arc, circle, rect, gearOutline, cycloidOutline, measure } from './kit.mjs';
import { core } from './core.mjs';
import { PROPS } from './props.mjs';
import { halfCut } from './edits.mjs';
import { options } from './names.mjs';
const { min, max, abs, hypot, sign, round, floor, ceil, cos, sin, PI, sqrt } = Math,
  RAD = PI / 180;
const sub = (a, b) => a.map((v, i) => v - b[i]),
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  unit = a => {
    const l = hypot(...a) || 1;
    return a.map(v => v / l);
  };
const crossP = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const AX = { x: (u, v, t) => [t, u, v], y: (u, v, t) => [u, t, v], z: (u, v, t) => [u, v, t] },
  NO = { x: 0, y: 1, z: 2 },
  I3 = [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  xy = q => [q[0], q[1]],
  xyz = q => [q[0], q[1], q[2]];
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])),
  app = (R, v) => R.map(r => dot(r, v));
const rotM = (axis, deg) => {
  const c = cos(deg * RAD),
    s = sin(deg * RAD);
  return {
    x: [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ],
    y: [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ],
    z: [
      [c, -s, 0],
      [s, c, 0],
      [0, 0, 1],
    ],
  }[axis];
};
const hitSeg = (p, q, r, s) => {
  const o = (a, b, c) => sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q);
};

/** 2D outline of a link: two round ends joined by straight sides. For prism. */
export const linkOutline = ([ax, ay], [bx, by], r1, r2 = r1, n = 14) => {
  const a = Math.atan2(by - ay, bx - ax) / RAD,
    L = hypot(bx - ax, by - ay),
    t = Math.acos(max(-1, min(1, (r1 - r2) / L))) / RAD;
  return [...arc(ax, ay, r1, r1, a + t, a + 360 - t, n), ...arc(bx, by, r2, r2, a - t, a + t, n)];
};
/** Holes that leave n spokes between a hub of radius r1 and a rim of radius r2. For a gear's or cylinder's holes. */
export const spokes = ([cx, cy], r1, r2, n = 5, gap = 3) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i * 360) / n,
      g = r => Math.asin(min(0.9, gap / 2 / r)) / RAD,
      b = a + 360 / n;
    return [...arc(cx, cy, r2, r2, a + g(r2), b - g(r2), 10), ...arc(cx, cy, r1, r1, b - g(r1), a + g(r1), 6)];
  });
/** 2D rectangle with round corners. For prism. */
export const roundRect = (x, y, w, h, r, n = 5) =>
  [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ].flatMap(([a, b, t]) => arc(a, b, r, r, t, t + 90, n));

/** A long one-line note on two lines of about the same length. */
const halve = t => {
  if (t.length <= 20 || t.includes('\n')) return t;
  let at = 0;
  for (let i = 0; i < t.length; i++) if (t[i] === ' ' && abs(i - t.length / 2) < abs(at - t.length / 2)) at = i;
  return at ? t.slice(0, at) + '\n' + t.slice(at + 1) : t;
};
export class Scene3 {
  constructor(d, o = {}) {
    Object.assign(this, {
      packs: [],
      parts: [],
      byName: {},
      after: [],
      marks: [],
      gears: {},
      labels: [],
      R: I3,
      t: [0, 0, 0],
    });
    this.view(d, o);
  }
  /** Set the camera. On a turned drawing this runs again for each view, with the solids kept. */
  view(
    d,
    { at, scale, fit, yaw = 35, pitch = 25, light, persp = 0, cut, flip, ground, shadow = true, labelSize = 20 } = {},
  ) {
    Object.assign(this, {
      d,
      persp,
      flip,
      cutBy: cut,
      ground,
      shadow,
      labelSize,
      fit: fit || (at ? null : [40, 100, 1020, 600]),
      at: at || [0, 0],
      scale: scale || 1,
      raw0: null,
      info: null,
      small: 0,
    });
    this.parts = this.parts.filter(p => !p.shadow);
    for (const l of this.labels) l.lean = undefined;
    const lit = () =>
        unit(
          light ||
            [0, 1, 2].map(
              i =>
                -0.3 * [this.cy, -this.sy, 0][i] +
                0.55 * [this.sy * this.sp, this.cy * this.sp, this.cp][i] -
                0.78 * this.g[i],
            ),
        ),
      live = (this.live = d.live);
    this.look(yaw, pitch);
    this.sun = lit(); // the sun stays put, so a shadow doesn't move when the reader does
    if (live) {
      this.keep = live.keep[(live.n = (live.n ?? -1) + 1)] ??= { P: [] };
      this.look(yaw + (live.yaw || 0), max(-85, min(89, pitch + (live.pitch || 0))));
    }
    this.light = lit(); // over the reader's left shoulder
  }
  look(yaw, pitch) {
    this.pitch = pitch;
    this.yaw = yaw;
    [this.cy, this.sy, this.cp, this.sp] = [cos(yaw * RAD), sin(yaw * RAD), cos(pitch * RAD), sin(pitch * RAD)];
    this.g = [this.sy * this.cp, this.cy * this.cp, -this.sp];
  } // depth grows along g
  depth([x, y, z]) {
    return x * this.g[0] + y * this.g[1] + z * this.g[2];
  }
  raw([x, y, z]) {
    const X = x * this.cy - y * this.sy,
      Y = x * this.sy + y * this.cy,
      k = this.persp ? this.persp / (this.persp + this.depth([x, y, z])) : 1;
    return [X * k, -(z * this.cp + Y * this.sp) * k];
  }
  /** World point to page point. Works after scene3 returns. */
  p(x, y, z) {
    if (Array.isArray(x)) [x, y, z] = x;
    const q = this.raw([x, y, z]);
    return [this.at[0] + q[0] * this.scale, this.at[1] + q[1] * this.scale];
  }
  /** Point in the current frame to world. Save it to label a joint later. */
  w(x, y, z) {
    if (Array.isArray(x)) [x, y, z] = x;
    return app(this.R, [x, y, z]).map((v, i) => v + this.t[i]);
  }
  /** Draw inside a moved and turned frame: s.in({ at: [0,0,50], rot: ['y', 30] }, () => {...}). Nest them for a chain of joints. rot may hold several: ['z', 20, 'y', 30]. */
  /** A ready-made thing: rack, laptop, phone, disks. It stands on `at` and faces you. */
  prop(kind, { at, rot, ...o } = {}) {
    if (!PROPS[kind]) throw Error(`There is no prop called "${kind}". There is: ${Object.keys(PROPS).join(', ')}.`);
    this.in({ at, rot }, () => PROPS[kind](this, o));
    return this;
  }
  in({ at = [0, 0, 0], rot = [] }, fn) {
    const { R, t } = this;
    this.t = this.w(...at);
    for (let i = 0; i < rot.length; i += 2) this.R = mul(this.R, rotM(rot[i], rot[i + 1]));
    try {
      return fn(this);
    } finally {
      this.R = R;
      this.t = t;
    }
  }
  // ---- solids
  /** Solids that share a name are one part: one color, one label. */
  part({ name, fill = 'gray', stroke, back, label, note, side, color, cut = true, width = 2, plain } = {}) {
    if (name && this.byName[name]) {
      const p = this.byName[name];
      if (label) this.label(name, label, { note, side, color });
      return p;
    }
    name ??= `part${this.parts.length}`;
    const q = this.d.ed(name);
    if (q) {
      fill = q.fill ?? q.color ?? fill;
      stroke = q.stroke ?? stroke;
      cut = q.cut ?? cut;
    }
    if (this.d.log) this.d.note('part', name, { fill });
    const c = (v, i) => this.d.col(v, i),
      f = c(fill, 1),
      p = {
        id: this.parts.length,
        name,
        hide: q?.hide,
        move: q?.move,
        fill: f,
        back: c(back, 1) || f,
        stroke: stroke === null ? null : c(stroke, 0) || this.d.c.ink,
        cut,
        width,
        plain,
        faces: 0,
      };
    this.parts.push(p);
    this.byName[p.name] = p;
    if (label) this.label(p.name, label, { note, side, color });
    return p;
  }
  /** Hands a solid to the core, which builds its faces in the world. args: what `solid` in core/src/solids.rs reads for this kind. */
  solid(kind, o, args) {
    const p = this.part(o);
    if (p.hide) return this;
    const m = p.move,
      t = m ? this.t.map((v, i) => v + m[i]) : this.t,
      [b, groups] = core.solid(kind, [...this.R.flat(), ...t, p.id, p.cut !== false ? 1 : 0, p.faces], args);
    b.part = p;
    p.faces = groups;
    this.packs.push(b);
    return this;
  }
  /** One face. pts: local loops, the first is the outline. n: normal, or one normal per point. */
  face(part, group, loops, n, two) {
    if (part.hide) return;
    const flat = !Array.isArray(n[0]),
      m = part.move,
      at = q => {
        const p = this.w(...q);
        return m ? p.map((v, i) => v + m[i]) : p;
      },
      b = core.pack([
        {
          part,
          group,
          two,
          loops: loops.map(l => l.map(at)),
          n: flat ? app(this.R, n) : null,
          N: flat ? null : n.map(v => app(this.R, v)),
        },
      ]);
    b.part = part;
    this.packs.push(b);
  }
  /** Every face, for what looks at them one by one. */
  get faces() {
    return this.packs.flatMap(b => core.unpack(b, b.part));
  }
  /** Push an outline along an axis. outline and holes are 2D: axis z uses (x,y), y uses (x,z), x uses (y,z). smooth hides the side edges, for round things. */
  prism(outline, axis, from, to, { holes = [], smooth, ...o } = {}) {
    const l = [outline, ...holes];
    return this.solid('prism', o, [
      NO[axis],
      from,
      to,
      smooth ? 1 : 0,
      l.length,
      ...l.map(q => q.length),
      ...l.flatMap(q => q.flatMap(xy)),
    ]);
  }
  box(x, y, z, w, dep, h, o) {
    return this.prism(rect(x, y, w, dep), 'z', z, z + h, o);
  }
  /** c is the center on the two other axes, in the same order prism uses. */
  cyl(axis, c, r, from, to, o = {}) {
    return this.prism(circle(r, 48, ...c), axis, from, to, {
      smooth: true,
      ...o,
      holes: [...(o.bore ? [circle(o.bore, 48, ...c)] : []), ...(o.holes || [])],
    });
  }
  /** Two gears mesh when their centers are module * (teethA + teethB) / 2 apart and one tooth faces a gap: use turn (degrees). */
  gear(axis, c, teeth, module, from, to, o = {}) {
    if (o.name) this.gears[o.name] = { axis, c, teeth, module, turn: o.turn || 0, ring: !!o.ring };
    const t = (o.turn || 0) * RAD,
      g = gearOutline(teeth, module, o).map(([u, v]) => [
        c[0] + u * cos(t) - v * sin(t),
        c[1] + u * sin(t) + v * cos(t),
      ]);
    if (o.ring)
      return this.prism(circle(o.ring === true ? module * (teeth / 2 + 3) : o.ring, 72, ...c), axis, from, to, {
        ...o,
        smooth: true,
        holes: [g, ...(o.holes || [])],
      });
    return this.prism(g, axis, from, to, {
      ...o,
      holes: [...(o.bore ? [circle(o.bore, 28, ...c)] : []), ...(o.holes || [])],
    });
  }
  /** A gear that meshes with the gear called name, on its side at angle deg. Works out the center and the tooth phase. Returns the center, for its shaft. */
  mesh(name, deg, teeth, from, to, o = {}) {
    const g = this.gears[name];
    if (!g) throw Error(`mesh: no gear called "${name}"`);
    const ring = !!o.ring,
      inner = ring || g.ring;
    if (ring && g.ring)
      throw Error(`mesh: "${name}" is a ring gear, and two rings can't mesh. Take ring: true off one of them.`);
    if (inner && (ring ? teeth <= g.teeth : g.teeth <= teeth))
      throw Error(
        `mesh: a gear inside a ring needs fewer teeth than the ring. "${name}" has ${g.teeth}, this one ${teeth}.`,
      );
    // Inside a ring the small gear touches from within: the centers are the difference apart, and a tooth points into a gap on the same side
    const R = (g.module * (inner ? g.teeth - teeth : g.teeth + teeth)) / 2,
      c = [g.c[0] + R * cos(deg * RAD), g.c[1] + R * sin(deg * RAD)],
      phase = inner ? ((deg - g.turn) * g.teeth) / 360 : 0.5 - ((deg - g.turn) * g.teeth) / 360;
    this.gear(g.axis, c, teeth, g.module, from, to, {
      ...o,
      turn: deg + (inner ? 0 : 180) - ((phase - floor(phase)) * 360) / teeth,
    });
    return c;
  }
  /** Do something n times around an axis through the origin: s.around(6, 'x', i => s.box(...)). from and span in degrees. */
  around(n, axis, fn, { from = 0, span = 360 } = {}) {
    for (let i = 0; i < n; i++)
      this.in({ rot: [axis, from + (span * i) / (span % 360 ? max(1, n - 1) : n)] }, () => fn(i));
    return this;
  }
  /** A bolt from under its head at p to its tip at q, r thick. The hexagon head sits behind p. */
  bolt(p, q, r, o = {}) {
    return this.aim(p, q, L => {
      this.prism(circle(r * 1.9, 6), 'z', -r * 1.3, 0, o);
      this.cyl('z', [0, 0], r, 0, L, { ...o, name: o.name || this.parts.at(-1).name });
    });
  }
  /** A ball bearing: inner and outer rings with grooves, and n balls. The parts are called name, and 'name balls'. */
  bearing(axis, c, r1, r2, from, to, { n, balls = 'blue', name = 'bearing', ...o } = {}) {
    const w = to - from,
      mid = (r1 + r2) / 2,
      b = min((r2 - r1) * 0.3, w * 0.38),
      m = AX[axis],
      z = (from + to) / 2,
      at = m(...c, z),
      k = floor((2 * PI * mid) / (b * 2.5)),
      g = b * 0.55,
      lip = sqrt(max(0, b * b - g * g)),
      arcs = (a0, a1) => arc(mid, 0, b * 1.02, b * 1.02, a0, a1, 6),
      t = Math.asin(min(1, lip / b)) / RAD;
    this.lathe([[mid + g, -w / 2], [r2, -w / 2], [r2, w / 2], [mid + g, w / 2], ...arcs(t, -t), [mid + g, -w / 2]], {
      axis,
      at,
      ...o,
      name,
    });
    this.lathe(
      [[r1, -w / 2], [mid - g, -w / 2], ...arcs(180 + t, 180 - t), [mid - g, w / 2], [r1, w / 2], [r1, -w / 2]],
      { axis, at, name },
    );
    for (let i = 0, N = n || k; i < N; i++) {
      const a = (i / N) * 2 * PI;
      this.ball(...m(c[0] + mid * cos(a), c[1] + mid * sin(a), z), b, {
        name: `${name} balls`,
        fill: balls,
        cut: false,
        u: [0, 2 * PI, 16],
        v: [-PI / 2, PI / 2, 8],
      });
    }
    return this;
  }
  /** The disc of a cycloidal drive, set in its place for a crank angle of turn degrees. pins on a circle of radius R, each pinR thick, disc off center by e. */
  cycloid(axis, c, { pins, R, pinR, e, turn = 0, holes = [], bore, ...o }, from, to) {
    const a = turn * RAD,
      b = -a / (pins - 1),
      put = ([x, y]) => [c[0] + e * cos(a) + x * cos(b) - y * sin(b), c[1] + e * sin(a) + x * sin(b) + y * cos(b)];
    return this.prism(cycloidOutline(pins, R, pinR, e).map(put), axis, from, to, {
      smooth: true,
      ...o,
      holes: [...(bore ? [circle(bore, 40)] : []), ...holes].map(h => h.map(put)),
    });
  }
  /** A solid arrow from p to q that hides and is hidden like any part. For vectors. label puts words at its tip. */
  vec(p, q, { r, label, color = 'blue', fill = color, ...o } = {}) {
    const L = hypot(...sub(q, p));
    if (L < 1e-9) return this;
    r ??= L * 0.018;
    const head = min(L * 0.45, r * 7);
    this.aim(p, q, () =>
      this.lathe(
        [
          [0, 0],
          [r, 0],
          [r, L - head],
          [r * 2.8, L - head],
          [0, L],
        ],
        { n: 16, plain: true, width: 1.2, stroke: fill, ...o, fill },
      ),
    );
    if (label)
      this.tag(
        q.map((v, i) => v + ((v - p[i]) / L) * max(r * 7, L * 0.07)),
        label,
        { color },
      );
    return this;
  }
  /** Three axes from a corner, with their names. size: one length, or [x, y, z]. */
  axes(size, { at = [0, 0, 0], names = ['x', 'y', 'z'], color = 'gray', r } = {}) {
    const S = Array.isArray(size) ? size : [size, size, size];
    S.forEach(
      (L, i) =>
        L &&
        this.vec(
          at,
          at.map((v, j) => v + (i === j ? L : 0)),
          { r: r ?? max(...S) * 0.009, color, name: `${names[i]} axis`, label: names[i] },
        ),
    );
    return this;
  }
  /** A surface z = f(x, y). x and y are [from, to]. */
  graph(f, { x = [-1, 1], y = [-1, 1], steps = 28, grid = [8, 8], ...o } = {}) {
    return this.surf((u, v) => [u, v, f(u, v)], {
      u: [...x.slice(0, 2), steps],
      v: [...y.slice(0, 2), steps],
      grid,
      ...o,
    });
  }
  /** A cloud of points: round dots r pixels wide, hidden by solids in front of them. */
  dots(points, { r = 4, name = 'dots', color = 'blue', fill = color, hide } = {}) {
    const q = this.d.ed(name);
    if (q) {
      fill = q.fill ?? q.color ?? fill;
      hide = q.hide;
    }
    if (this.d.log) this.d.note('dots', name, { fill });
    if (hide) return this;
    const W = points.map(p => this.w(...p));
    this.marks.push(...W);
    this.after.push(() =>
      this.d.group(name, () => {
        for (const w of W) {
          const p = this.p(...w);
          if (this.info && this.behind(p, w)) continue;
          if (this.d.live?.track) this.d.mark = `dot|${w}`;
          this.d.circle(...p, r, { fill, stroke: this.d.col(fill, 0), width: 1 });
        }
        this.d.mark = null;
      }),
    );
    return this;
  }
  /** Flat spiral from radius r1 to r2: mainsprings, hairsprings. at: height along the axis. */
  spiral(axis, c, r1, r2, turns, at, o = {}) {
    const n = ceil(turns * 20),
      m = AX[axis];
    return this.line(
      Array.from({ length: n + 1 }, (_, i) => {
        const r = r1 + ((r2 - r1) * i) / n,
          a = (i / n) * turns * 2 * PI;
        return m(c[0] + r * cos(a), c[1] + r * sin(a), at);
      }),
      { width: 1.5, ...o },
    );
  }
  /** Any surface: f(u,v) gives [x,y,z]. u and v are [from, to, steps]. back: color of the other side. grid: [nu, nv] draws that many lines each way. */
  surf(f, { u = [0, 1, 32], v = [0, 1, 32], grid, gridColor, solid, ...o } = {}) {
    const U = i => u[0] + ((u[1] - u[0]) * i) / u[2],
      V = j => v[0] + ((v[1] - v[0]) * j) / v[2],
      hu = (u[1] - u[0]) * 1e-4,
      hv = (v[1] - v[0]) * 1e-4;
    const pt = [],
      nn = [];
    for (let i = 0; i <= u[2]; i++)
      for (let j = 0; j <= v[2]; j++) {
        const a = U(i),
          b = V(j);
        pt.push(f(a, b));
        let n = crossP(sub(f(a + hu, b), f(a - hu, b)), sub(f(a, b + hv), f(a, b - hv)));
        if (hypot(...n) < 1e-14) {
          const e = U(i + (i < u[2] / 2 ? 0.02 : -0.02)),
            w = V(j + (j < v[2] / 2 ? 0.02 : -0.02));
          n = crossP(sub(f(e + hu, w), f(e - hu, w)), sub(f(e, w + hv), f(e, w - hv)));
        }
        nn.push(unit(n));
      }
    this.solid('surf', o, [u[2], v[2], solid ? 0 : 1, ...pt.flatMap(xyz), ...nn.flatMap(xyz)]);
    const P = this.byName[o.name] || this.parts.at(-1);
    if (grid) {
      const op = { strokeWidth: 1, strokeColor: gridColor || mix(P.fill, this.d.c.ink, 0.45), roughness: 0.5 };
      for (let i = 1; i < grid[0]; i++)
        this.line(
          Array.from({ length: 41 }, (_, j) =>
            f(u[0] + ((u[1] - u[0]) * i) / grid[0], v[0] + ((v[1] - v[0]) * j) / 40),
          ),
          op,
        );
      for (let j = 1; j < grid[1]; j++)
        this.line(
          Array.from({ length: 41 }, (_, i) =>
            f(u[0] + ((u[1] - u[0]) * i) / 40, v[0] + ((v[1] - v[0]) * j) / grid[1]),
          ),
          op,
        );
    }
    return this;
  }
  /** Spin a profile [[radius, height], ...] around an axis through at. For cups, wheels, cases, knobs. List it so the solid is on the left going up the outside. */
  lathe(profile, { axis = 'z', at = [0, 0, 0], n = 48, ...o } = {}) {
    if (at.length === 2) at = AX[axis](...at, 0);
    /* a center on the two other axes, as cyl takes it */ return this.solid('lathe', o, [
      NO[axis],
      ...xyz(at),
      n,
      profile.length,
      ...profile.flatMap(xy),
    ]);
  }
  /** Ball, or an egg shape if r is [rx, ry, rz]. */
  ball(x, y, z, r, { u, v, ...o } = {}) {
    return this.solid('ball', { fill: 'blue', ...o }, [
      x,
      y,
      z,
      ...(Array.isArray(r) ? r : [r, r, r]),
      u?.[2] || 40,
      v?.[2] || 20,
    ]);
  }
  aim(p, q, fn) {
    const { R, t } = this,
      d = sub(q, p),
      L = hypot(...d),
      z = unit(d),
      x = unit(crossP(abs(z[2]) > 0.95 ? [0, 1, 0] : [0, 0, 1], z)),
      y = crossP(z, x);
    this.t = this.w(...p);
    this.R = mul(
      R,
      [0, 1, 2].map(i => [x[i], y[i], z[i]]),
    );
    try {
      fn(L);
    } finally {
      this.R = R;
      this.t = t;
    }
    return this;
  }
  /** Straight round bar between any two points. */
  rod(p, q, r, o = {}) {
    return this.aim(p, q, L => this.cyl('z', [0, 0], r, 0, L, o));
  }
  /** Limb with round ends between two points, r1 at p and r2 at q. */
  limb(p, q, r1, r2 = r1, o = {}) {
    return this.aim(p, q, L => {
      const t = Math.asin(max(-1, min(1, (r1 - r2) / L))) / RAD;
      this.lathe(
        [...arc(0, 0, r1, r1, -90, t, 10), ...arc(0, L, r2, r2, t, 90, 10)].map(([a, b]) => [max(0, a), b]),
        { n: 32, ...o },
      );
    });
  }
  /** Round pipe along points: cables, springs, handles. */
  tube(P, r, { n = 12, ...o } = {}) {
    return this.solid('tube', o, [r, n, P.length, ...P.flatMap(xyz)]);
  }
  // ---- lines and marks. hidden: 'none' cuts what is behind solids, 'dash' dashes it, 'show' draws it all in front.
  line(pts, { hidden = 'none', color, width, dash, arrow, smooth = pts.length > 2, ...o } = {}) {
    const W = pts.map(q => this.w(...q));
    this.marks.push(...W);
    if (width) o.strokeWidth = width;
    if (dash) o.strokeStyle = 'dashed';
    this.after.push(() => {
      if (this.d.live?.track) this.d.mark = `line|${color}|${W.map(q => q.map(v => v.toFixed(2)))}`;
      this.ink(
        W,
        hidden,
        { strokeWidth: 2, strokeColor: this.d.col(color, 0) || this.d.c.ink, roughness: 0.6, ...o },
        arrow,
        smooth,
      );
      this.d.mark = null;
    });
    return this;
  }
  /** Dashed helper line that always shows: axes, center lines, explode paths. */
  path(pts, o = {}) {
    return this.line(pts, {
      hidden: 'show',
      strokeWidth: 1,
      strokeStyle: 'dashed',
      color: 'gray',
      roughness: 0,
      smooth: false,
      ...o,
    });
  }
  arrow(p, q, o = {}) {
    return this.line([p, q], { hidden: 'show', arrow: true, strokeWidth: 2.5, ...o });
  }
  /** Turning arrow around an axis. a0 to a1 in degrees, measured as in prism's plane. */
  spin(c, axis, r, a0, a1, o = {}) {
    const m = AX[axis];
    return this.line(
      arc(0, 0, r, r, a0, a1, 28).map(([u, v]) => m(u, v, 0).map((x, i) => x + c[i])),
      { hidden: 'show', arrow: true, strokeWidth: 2.5, ...o },
    );
  }
  /** Short words at a point, such as L or β. dx, dy move them on the page. */
  tag(q, text, { dx = 0, dy = 0, color = 'ink', size = 20, hide = false } = {}) {
    const w = this.w(...q);
    if (this.live?.phone) size = max(size, 11.5 * this.live.phone);
    if (this.d.log) this.d.note('words', text);
    this.marks.push(w);
    this.after.push(() => {
      const p = this.p(...w);
      if (hide && this.info && this.behind(p, w)) return;
      this.d.text(p[0] + dx, p[1] + dy - size * 0.62, text, { size, color, align: 'center', overArt: true });
    });
    return this;
  }
  /** Name a part, or a point in the current frame. The words are placed for you, in columns left and right of the drawing. note: a smaller second line that says what it does. */
  label(target, text, { note, color, side, size, part } = {}) {
    const on = part || (typeof target === 'string' ? target : null),
      key = text,
      E = this.d.edits;
    let dx,
      dy,
      w = typeof target === 'string' ? target : this.w(...target);
    const seen = this.d.log && this.d.note('label', text, { on, side, note, color });
    if (E) {
      const p = on && this.d.ed(on),
        l = this.d.ed(text),
        q = { ...p, ...l };
      if (q.hide || q.text === '') return this;
      if (color || q.labelcolor) color = p?.labelcolor ?? p?.color ?? color;
      color = l?.color ?? color;
      text = q.text ?? text;
      note = q.note ?? note;
      side = q.side ?? side;
      size = l?.size ?? size;
      ({ dx, dy } = q);
      if (p?.move && typeof w !== 'string') w = w.map((v, i) => v + p.move[i]);
    }
    if (seen) Object.assign(seen, { now: text, side, note, color });
    if (this.flip && side && !E?.[key]?.side && !E?.[on]?.side) side = side === 'left' ? 'right' : 'left'; // seen from the other side, left and right trade places
    const phone = this.live?.phone;
    size ||= this.labelSize;
    let of = on;
    if (phone) {
      // a number in the picture and its name in the list below, so the picture gets the whole width
      const L = (this.d.words ??= { titles: [], labels: [], notes: [] }).labels,
        own = text.match(/^(\d+)\s{2,}(?=\S)/),
        n = own ? own[1] : String.fromCharCode(65 + ((this.d.letters = (this.d.letters ?? -1) + 1) % 26));
      const row = { n, text: own ? text.slice(own[0].length) : text, note, color };
      L.push(row);
      (this.legend ??= []).push(row);
      of ??= key;
      text = n;
      note = null;
      size = 15 * phone;
    }
    this.labels.push({ of, part, target: w, text, note, color, side, size, dx: dx || 0, dy: dy || 0 });
    return this;
  }
  // ---- turning it into a drawing
  /** The view, and what besides solids has to fit on the page, as the core reads them. */
  get cam() {
    return [this.cy, this.sy, this.cp, this.sp, this.persp, ...this.g];
  }
  get rest() {
    const on = this.ground != null && this.shadow;
    return [on ? 1 : 0, on ? this.ground : 0, ...this.sun, this.marks.length, ...this.marks.flatMap(xyz)];
  }
  extent() {
    core.load(this.packs);
    const b = core.extent(this.cam, this.rest);
    if (!b) {
      const p = this.packs.find(p => p.some(Number.isNaN));
      throw Error(
        `${p ? `The solid "${p.part.name}"` : 'A mark'} has a point that isn't three numbers. Check its center, sizes and outline.`,
      );
    }
    return b[2] < b[0] ? [0, 0, 1, 1] : b;
  }
  /** For a drawing the reader turns: one size and one middle that suit every view, so it doesn't jump. */
  hold() {
    const K = this.keep,
      live = this.live,
      [x, y, w, h] = this.fit || [
        this.bounds[0],
        this.bounds[1],
        this.bounds[2] - this.bounds[0],
        this.bounds[3] - this.bounds[1],
      ];
    if (live.probe) {
      core.load(this.packs);
      K.P.push(core.points(this.count < 1500 ? 1 : 5, this.rest));
      K.k = min(K.k ?? 1e9, this.scale);
      K.wl = K.wr = max(K.wl || 0, this.wl + this.gapL, this.wr + this.gapR);
      /* equal, because the columns trade places behind */ K.pitch = this.pitch;
      for (const l of this.labels) (K.side ??= {})[l.text] ??= l.s;
      return true;
    }
    if (!K.C) {
      const { mid, x: X, y: Y } = core.reach(K.P, [K.pitch, 55]);
      K.C = mid;
      const W = this.fit ? max(80, w - K.wl - K.wr) : w;
      /* without a fit, the labels stand outside the size given */ K.scale = min(K.k, W / 2 / X, (h * 1.06) / 2 / Y);
      K.mid = [x + (this.fit ? K.wl : 0) + W / 2, y + h / 2];
      K.low = K.mid[1] + Y * K.scale;
      K.cols = [K.mid[0] - X * K.scale, 0, K.mid[0] + X * K.scale, 0];
      K.span = 2 * max(X, Y);
      K.P = [];
      K.small =
        W < w * 0.42 &&
        this.wl + this.wr > 0 &&
        W / 2 / X <
          min(K.k, (h * 1.06) / 2 / Y) *
            0.9; /* not when height is the limit: shorter labels wouldn't help a tall thing */
    }
    if (K.small)
      (this.d.meta.warn ??= []).push(
        `Labels take more than half the width of the turning page, so the 3D is small.${this.longest()}`,
      );
    this.scale = K.scale * (live.zoom || 1);
    const c = this.raw(K.C),
      b = this.raw0;
    this.at = [K.mid[0] - c[0] * this.scale, K.mid[1] - c[1] * this.scale];
    this.cols = K.cols;
    this.bounds = [
      this.at[0] + b[0] * this.scale,
      this.at[1] + b[1] * this.scale,
      this.at[0] + b[2] * this.scale,
      this.at[1] + b[3] * this.scale,
    ];
  }
  place() {
    const b = (this.raw0 ??= this.extent()),
      cx = (b[0] + b[2]) / 2;
    for (const l of this.labels) {
      if (typeof l.target === 'string') {
        const p = this.byName[l.target];
        if (!p)
          throw Error(
            `The label "${l.text}" is for a part called "${l.target}", and there is none. There is: ${this.parts
              .filter(p => !p.shadow)
              .map(p => p.name)
              .slice(0, 30)
              .join(', ')}. Give a solid { name: '${l.target}' }, or give the label a point [x, y, z].`,
          );
        l.a0 = this.raw(this.center(p));
      } else l.a0 = this.raw(l.target);
      if (this.live && l.note) l.note = halve(l.note);
      /* room for labels is taken on both sides of a turning model */ const rows = l.note ? l.note.split('\n') : [];
      l.w = max(...l.text.split('\n').map(t => measure(t, l.size)), ...rows.map(t => measure(t, 18)), 0);
      l.h1 = l.text.split('\n').length * l.size * 1.25;
      l.h = l.h1 + rows.length * 22.5;
    }
    const auto = this.labels.filter(l => !l.side).sort((p, q) => p.a0[0] - q.a0[0]);
    const behind = this.live && cos((this.live.yaw || 0) * RAD) < 0,
      swap = s => (behind ? { left: 'right', right: 'left' }[s] : s);
    for (const l of this.labels) l.s = swap(l.side);
    for (const l of auto) l.s = swap(l.want) || (l.a0[0] < cx ? 'left' : 'right'); // seen from behind, left and right trade places
    const sum = s => this.labels.filter(l => l.s === s).reduce((t, l) => t + l.h + 18, 0);
    for (let k = 0; k < auto.length; k++) {
      const big = sum('left') > sum('right') ? 'left' : 'right',
        c = auto
          .filter(l => l.s === big)
          .sort((p, q) => (p.lean ?? abs(p.a0[0] - cx)) - (q.lean ?? abs(q.a0[0] - cx)))[0];
      if (
        !c ||
        (sum(big) < (this.fit?.[3] ?? 600) * 0.8 && abs(sum('left') - sum('right')) <= 2.5 * (c.h + 18)) ||
        abs(sum('left') - sum('right')) <= c.h + 18
      )
        break;
      c.s = big === 'left' ? 'right' : 'left';
    }
    const col = s => max(0, ...this.labels.filter(l => l.s === s).map(l => l.w)),
      wl = (this.wl = col('left')),
      wr = (this.wr = col('right'));
    this.gapL = wl ? 44 : 0;
    this.gapR = wr ? 44 : 0;
    if (this.fit) {
      const [x, y, w, h] = this.fit,
        W = max(80, w - wl - wr - this.gapL - this.gapR),
        k = min(W / (b[2] - b[0]), h / (b[3] - b[1]));
      this.scale = k;
      if ((b[2] - b[0]) * k < 0.3 * w && W < 0.5 * w) this.small = round((b[2] - b[0]) * k);
      const used = (b[2] - b[0]) * k,
        slack = (W - used) / 2;
      this.at = [x + wl + this.gapL + slack - b[0] * k, y + min(20, (h - (b[3] - b[1]) * k) / 2) - b[1] * k];
    }
    this.bounds = [
      this.at[0] + b[0] * this.scale,
      this.at[1] + b[1] * this.scale,
      this.at[0] + b[2] * this.scale,
      this.at[1] + b[3] * this.scale,
    ];
  }
  /** Pick the side of each label by drawing small first: go where the line crosses the fewest other parts. */
  sides() {
    const L = this.labels.filter(l => !l.side);
    if (!L.length || !this.count) return;
    this.raster(0.5, true);
    const { W, H, info } = this;
    for (const l of L) {
      const own = typeof l.target === 'string' && this.byName[l.target],
        a = own ? this.spot(own) : this.p(...l.target);
      if (!a) continue;
      const lab = core.labels(W * H),
        x0 = floor((a[0] - this.ox) * this.S),
        y = max(0, min(H - 1, floor((a[1] - this.oy) * this.S))),
        cost = s => {
          let n = 0,
            was = null;
          for (let x = x0; x >= 0 && x < W; x += s) {
            const i = lab[y * W + x],
              p = i < 0 ? null : info[i].part;
            if (p && p !== was && p !== own && !p.shadow) n++;
            was = p;
          }
          return n * 45 + (s < 0 ? a[0] - this.bounds[0] : this.bounds[2] - a[0]);
        };
      const cl = cost(-1),
        cr = cost(1);
      l.want = cl < cr ? 'left' : 'right';
      l.lean = abs(cl - cr);
    }
  }
  get count() {
    return this.packs.reduce((s, p) => s + p.faces, 0);
  }
  center(p) {
    if (!p.mid) {
      core.load(this.packs);
      p.mid = core.middle(p.id);
    }
    return p.mid;
  }
  raster(S = 2, quick) {
    this.S = S;
    const [bx, by, ex, ey] = this.bounds,
      ox = (this.ox = floor(bx) - 4),
      oy = (this.oy = floor(by) - 4),
      sh = this.ground != null && this.shadow && !quick;
    core.load(this.packs);
    if (sh) {
      const P = {
        id: this.parts.length,
        name: 'shadow',
        fill: mix(this.d.c.bg, this.d.c.mute, 0.5),
        back: this.d.c.bg,
        stroke: null,
        shadow: true,
        width: 0,
      };
      this.parts.push(P);
      const b = core.shade(P.id, [...this.cam, this.scale, ...this.at, this.ground, ...this.sun, this.cut ? 1 : 0]);
      this.bounds2 = [min(bx, b[0]), min(by, b[1]), max(ex, b[2]), max(ey, b[3])];
      this.ox = floor(this.bounds2[0]) - 4;
      this.oy = floor(this.bounds2[1]) - 4;
    } else this.bounds2 = this.bounds;
    const W = (this.W = ceil((this.bounds2[2] - this.ox + 5) * S)),
      H = (this.H = ceil((this.bounds2[3] - this.oy + 5) * S)),
      N = W * H;
    if (N > 4e7) throw Error('3D scene is too large on the page: use fit, or a smaller scale');
    const span = (this.span = this.keep?.span || max(this.raw0[2] - this.raw0[0], this.raw0[3] - this.raw0[1]) || 1),
      ks = this.scale * S;
    this.info = core.raster(
      [
        W,
        H,
        0,
        0,
        ks,
        (this.at[0] - this.ox) * S,
        (this.at[1] - this.oy) * S,
        this.persp,
        this.cy,
        this.sy,
        this.cp,
        this.sp,
        span * 1.5e-3,
        span,
        ...this.g,
        ...this.light,
        this.cut ? 1 : 0,
        ...(this.cut || [0, 0, 0, 0]),
      ],
      this.parts.map(p => (p.shadow ? 1 : 0) + (p.plain ? 2 : 0)),
      sh,
    );
    for (const q of this.info) q.part = this.parts[q.part];
  }
  toPage(q) {
    const p = [this.ox + q[0] / this.S, this.oy + q[1] / this.S];
    if (q[2]) p.push(1);
    return p;
  }
  ink(W, hidden, o, arrow, smooth) {
    // a line through the solids: split where it goes behind one
    const d = this.d,
      split = hidden !== 'show' && !!this.info;
    for (const { seen, end, P: R } of core.ink(
      [...this.cam, this.scale, ...this.at, this.ox || 0, this.oy || 0, this.S || 1, (this.span || 0) * 0.012],
      W,
      split,
      smooth,
    )) {
      if (!seen && hidden !== 'dash') continue;
      const head = arrow && end,
        op = {
          smooth: smooth && R.length > 2,
          ...(seen ? o : { ...o, strokeStyle: 'dashed', strokeWidth: min(1.5, o.strokeWidth) }),
        };
      if (!head) {
        d.line(R, op);
        continue;
      }
      for (const [end, i] of [[-1, -2], ...(arrow === 'both' ? [[0, 1]] : [])])
        while (R.length > 3 && hypot(R.at(end)[0] - R.at(i)[0], R.at(end)[1] - R.at(i)[1]) < 36) R.splice(i, 1);
      /* Excalidraw shrinks the head to fit the last step */ op.smooth = o.smooth ?? (smooth && R.length > 2);
      d.freeArrow(R, { ...op, startArrowhead: arrow === 'both' ? 'arrow' : null });
    }
  }
  /** Is world point q, at page point p, hidden by a solid? */
  behind(p, q) {
    return core.behind(
      (p[0] - this.ox) * this.S,
      (p[1] - this.oy) * this.S,
      (this.persp ? this.persp ** 2 / (this.persp + this.depth(q)) : -this.depth(q)) + this.span * 0.012,
    );
  }
  /** The spot of a part that is easiest to point at: as far as possible from its visible edges. */
  spot(part, side) {
    const { W, S } = this,
      b = core.spot(part.id, side ? (side === 'left' ? 1 : 2) : 0, S);
    return b < 0 ? null : this.toPage([b % W, floor(b / W)]);
  }
  flush() {
    this.cut = halfCut(this.cutBy, () => {
      if (!this.count) return [0, 0, 0];
      core.load(this.packs);
      return core.middle(-1); /* of what may be cut */
    });
    if (this.flip && this.cut) this.cut = this.cut.map(v => -v);
    const d = this.d,
      c = d.c,
      live = this.live;
    if (live && !live.probe) for (const l of this.labels) l.want = this.keep.side?.[l.text];
    this.place();
    if (!live?.fast) {
      this.sides();
      this.place();
    }
    if (live && this.hold()) return;
    if (this.count) {
      this.raster(live?.fast ? 1 : 2);
      const G = p => `${p.name}`,
        dk = d.meta.theme === 'dark',
        page = r => r.ring.map(q => this.toPage(q));
      const part = k => this.parts[k >> 2],
        col = k => (k & 1 ? part(k).back : part(k).fill),
        gid = {},
        grouped = (p, fn) => {
          gid[p.id] ??= `${G(p)}-${++d.n}`;
          d.groups.push(gid[p.id]);
          try {
            fn();
          } finally {
            d.groups.pop();
          }
        };
      d.group('scene', () => {
        for (const r of core.regions(false)) {
          const p = part(r.k),
            f = col(r.k);
          grouped(p, () => {
            if (p.shadow) d.poly(page(r), { fill: f, stroke: null, fillStyle: 'hachure', roughness: 1 });
            else {
              d.poly(page(r), { fill: r.k & 2 ? mix(c.bg, f, 0.35) : mix(c.bg, f, dk ? 1 : 0.6), stroke: null });
              if (r.k & 2)
                d.poly(page(r), {
                  fill: mix(f, c.ink, 0.45),
                  stroke: null,
                  fillStyle: 'hachure',
                  roughness: 0.5,
                  strokeWidth: 1.5,
                });
            }
          });
        }
        for (const r of core.regions(true)) {
          const t = r.k & 3,
            k = r.k >> 2,
            p = part(k),
            f = mix(col(k), dk ? '#000000' : c.ink, dk ? 0.45 : t === 2 ? 0.42 : 0.3);
          if (r.a > 160)
            grouped(p, () =>
              d.poly(page(r), {
                fill: f,
                stroke: 'none',
                strokeColor: 'transparent',
                fillStyle: t === 2 ? 'cross-hatch' : 'hachure',
                strokeWidth: t === 2 ? 1 : 1.5,
                roughness: 1,
              }),
            );
        }
        for (const e of core.edges(this.S, this.ox, this.oy)) {
          const p = this.parts[e.part];
          if (!p || !p.stroke) continue;
          grouped(p, () => {
            for (const [s, curved] of e.runs)
              d.line(s, {
                strokeColor: p.stroke,
                strokeWidth: e.k === 2 ? p.width : min(1, p.width),
                roughness: curved ? 0.3 : 0.55,
                smooth: curved,
              });
          });
        }
      });
    }
    if (this.small)
      (d.meta.warn ??= []).push(
        `The labels leave the 3D part only ${this.small}px wide.${this.longest()}${this.fit && this.fit[2] < 980 ? ` Or widen it: fit: [${[40, this.fit[1], 1020, this.fit[3]]}].` : ''}`,
      );
    this.after.forEach(f => f());
    d.quiet(() => this.words());
  }
  /** What to shorten: the widest line of the labels, and to how many letters. */
  longest() {
    const L = this.labels
      .flatMap(l => [...l.text.split('\n').map(t => [t, l.size]), ...(l.note || '').split('\n').map(t => [t, 18])])
      .sort((p, q) => measure(...q) - measure(...p))[0];
    return L ? ` Shorten "${L[0]}" to under ${max(8, floor(L[0].length * 0.6))} letters, or break it with \\n.` : '';
  }
  words() {
    const d = this.d;
    if (!this.labels.length) return;
    const [bx, by, ex, ey] = this.cols || this.bounds,
      [fy, fh] = this.fit ? [this.fit[1], this.fit[3]] : [by - 40, ey - by + 80];
    for (const l of this.labels) {
      if (typeof l.target === 'string') {
        l.a = this.spot(this.byName[l.target], l.s);
        if (!l.a) {
          if (!this.live)
            (d.meta.warn ??= []).push(
              `Nothing of "${l.target}" can be seen, so its label points at nothing. Turn the view (yaw: ${((((round(this.yaw) + 360) % 360) + 180) % 360) - 180 > 0 ? round(this.yaw) - 70 : round(this.yaw) + 70}), or open what covers it (cut: 'front').`,
            );
          l.a = this.p(...this.center(this.byName[l.target]));
          l.gone = !!this.live;
        }
      } else l.a = this.p(...l.target);
    }
    if (this.live && this.info) {
      // turned: a point behind something isn't pointed at, unless it was behind something from the front too
      const home = !this.live.yaw && !this.live.pitch,
        K = this.keep;
      for (const l of this.labels)
        if (typeof l.target !== 'string') {
          const b = this.behind(l.a, l.target);
          if (home) (K.deep ??= {})[l.text] = b;
          else if (b && !K.deep?.[l.text]) {
            const a = this.byName[l.part] && this.spot(this.byName[l.part], l.s);
            if (a) l.a = a;
            else l.gone = true;
          }
        }
    }
    for (const s of ['left', 'right']) {
      const G = this.labels.filter(l => l.s === s).sort((p, q) => p.a[1] - q.a[1]);
      if (!G.length) continue;
      const x = s === 'left' ? bx - this.gapL : ex + this.gapR,
        gap = 16,
        stack = () => {
          let y = fy;
          for (const l of G) {
            l.y = max(y, l.a[1] - l.h1 / 2);
            y = l.y + l.h + gap;
          }
          let low = max(fy + fh, fy + G.reduce((t, l) => t + l.h + gap, -gap));
          if (this.live?.low?.y) low = min(low, this.live.low.y + 20);
          /* the notes stay put, so labels stop above them */ for (const l of [...G].reverse()) {
            l.y = min(l.y, low - l.h);
            low = l.y - gap;
          }
        };
      stack();
      for (let pass = 0; pass < G.length; pass++) {
        let moved = false;
        for (let i = 0; i + 1 < G.length; i++) {
          const [p, q] = [G[i], G[i + 1]];
          if (hitSeg([x, p.y + p.h1 / 2], p.a, [x, q.y + q.h1 / 2], q.a)) {
            [G[i], G[i + 1]] = [q, p];
            stack();
            moved = true;
          }
        }
        if (!moved) break;
      }
      for (const l of G) {
        d.mark = `label|${l.text}|${l.note}|${l.color}`;
        l.y += l.dy;
        const o = { align: s === 'left' ? 'right' : 'left', overArt: true, of: l.of ?? undefined },
          tx = (s === 'left' ? x - 8 : x + 8) + l.dx,
          col = d.col(l.color, 0) || d.c.ink;
        d.text(tx, l.y, l.text, { size: l.size, color: col, ...o });
        if (l.note) d.text(tx, l.y + l.h1, l.note, { size: 18, color: d.c.mute, ...o });
        // dashed, with an open end: the part is behind something from here
        const back = l.gone ? { strokeStyle: 'dashed' } : {};
        d.line([[x + l.dx, l.y + l.h1 / 2], l.a], {
          strokeWidth: 1,
          strokeColor: col,
          roughness: 0,
          leader: true,
          ...back,
        });
        d.circle(...l.a, 3.5, l.gone ? { fill: d.c.bg, stroke: col, width: 1.5 } : { fill: col, stroke: null });
      }
      d.mark = null;
    }
  }
}
// Which argument of each call holds the options, and what comes before it. Checked here once, so each call above stays plain.
const N = 'number',
  C = '[a, b]',
  P3 = '[x, y, z]',
  SHAPE = {
    box: ['x', 'y', 'z', 'width', 'depth', 'height'],
    cyl: ['axis', C, 'radius', 'from', 'to'],
    gear: ['axis', C, 'teeth', 'module', 'from', 'to'],
    bearing: ['axis', C, 'inner radius', 'outer radius', 'from', 'to'],
    mesh: ['gear name', 'angle', 'teeth', 'from', 'to'],
    prism: ['outline', 'axis', 'from', 'to'],
    ball: ['x', 'y', 'z', 'radius or [rx, ry, rz]'],
    rod: [P3, P3, 'radius'],
    bolt: [P3, P3, 'radius'],
    limb: [P3, P3, 'radius', 'second radius'],
    tube: ['points', 'radius'],
    lathe: ['profile'],
    surf: ['f'],
    graph: ['f'],
    dots: ['points'],
    vec: [P3, P3],
    axes: ['size'],
    line: ['points'],
    path: ['points'],
    arrow: [P3, P3],
    spin: ['center', 'axis', 'radius', 'from angle', 'to angle'],
    tag: [P3, 'words'],
    label: ['part or [x, y, z]', 'words'],
    in: [],
  };
const fits = (want, v) =>
  want === 'axis'
    ? v in AX
    : want === C
      ? Array.isArray(v) && v.length === 2 && v.every(Number.isFinite)
      : want === P3
        ? Array.isArray(v) && v.length === 3 && v.every(Number.isFinite)
        : ['points', 'outline', 'profile'].includes(want)
          ? Array.isArray(v) && Array.isArray(v[0])
          : want === 'f'
            ? typeof v === 'function'
            : [
                  'words',
                  'gear name',
                  'size',
                  'center',
                  'part or [x, y, z]',
                  'radius or [rx, ry, rz]',
                  'second radius',
                ].includes(want)
              ? v != null
              : Number.isFinite(v);
const SOLIDS = new Set([
    'box',
    'cyl',
    'gear',
    'mesh',
    'prism',
    'ball',
    'rod',
    'bolt',
    'limb',
    'tube',
    'lathe',
    'surf',
    'graph',
    'dots',
    'bearing',
  ]),
  show = v =>
    v === undefined
      ? 'nothing'
      : typeof v === 'function'
        ? 'a function'
        : typeof v === 'number'
          ? String(v)
          : JSON.stringify(v)?.slice(0, 40);
for (const [call, want] of Object.entries(SHAPE)) {
  const run = Scene3.prototype[call];
  Scene3.prototype[call] = function (...a) {
    if (this.inner) return run.apply(this, a);
    let at = want.length;
    if (call === 'limb' && typeof a[3] === 'object') at = 3;
    const bad = want
      .slice(0, at)
      .findIndex((w, i) => !(call === 'limb' && i === 3 && a[3] === undefined) && !fits(w, a[i]));
    if (bad >= 0) {
      const axis = want[bad] === C && a[0] in AX && { x: '[y, z]', y: '[x, z]', z: '[x, y]' }[a[0]];
      throw Error(
        `${call} takes (${want.join(', ')}, { options }). ${want[bad] === C ? `The center ${axis ? `for axis ${a[0]} is ${axis}` : 'is two numbers'}` : `Argument ${bad + 1}, ${want[bad]}, is wrong`}: got ${show(a[bad])}.`,
      );
    }
    a[at] = options(call, a[at], this.d.meta);
    if (a[at] === undefined) a.length = at;
    else if (call !== 'in' && SOLIDS.has(call) && a[at].color && !a[at].fill && !a[at].label) {
      const { color, ...r } = a[at];
      a[at] = { ...r, fill: color };
      (this.d.meta.tips ??= []).push(
        `${call}: a solid's own color is fill. color is for its label. It was used as fill.`,
      );
    }
    if (call === 'in') return run.apply(this, a);
    this.inner = true;
    try {
      return run.apply(this, a);
    } finally {
      this.inner = false;
    }
  };
}
