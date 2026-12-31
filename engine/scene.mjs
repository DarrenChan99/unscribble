// 3D for the kit. Solids go into a depth buffer; what is visible is traced back into a few pen strokes and hatched shapes.
// So parts may tilt, curve, overlap or pass through each other, and nothing has to be sorted by hand.
import { mix, arc, circle, rect, gearOutline, cycloidOutline, measure } from './kit.mjs'; import { core } from './core.mjs'; import { PROPS } from './props.mjs'; import { halfCut } from './edits.mjs'; import { options } from './names.mjs';
const { min, max, abs, hypot, sign, round, floor, ceil, cos, sin, PI, sqrt } = Math, RAD = PI / 180;
const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = a => { const l = hypot(...a) || 1; return a.map(v => v / l); };
const crossP = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const AX = { x: (u, v, t) => [t, u, v], y: (u, v, t) => [u, t, v], z: (u, v, t) => [u, v, t] }, I3 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
const mul = (A, B) => A.map(r => [0, 1, 2].map(j => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j])), app = (R, v) => R.map(r => dot(r, v));
const rotM = (axis, deg) => { const c = cos(deg * RAD), s = sin(deg * RAD); return { x: [[1, 0, 0], [0, c, -s], [0, s, c]], y: [[c, 0, s], [0, 1, 0], [-s, 0, c]], z: [[c, -s, 0], [s, c, 0], [0, 0, 1]] }[axis]; };
const area2 = p => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
const boxOf = P => { const b = [1e9, 1e9, -1e9, -1e9]; for (const [x, y] of P) { if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (x > b[2]) b[2] = x; if (y > b[3]) b[3] = y; } return b; };
const hitSeg = (p, q, r, s) => { const o = (a, b, c) => sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q); };

const angle = (p, q, r) => { const u = [q[0] - p[0], q[1] - p[1]], v = [r[0] - q[0], r[1] - q[1]]; return Math.acos(max(-1, min(1, (u[0] * v[0] + u[1] * v[1]) / (hypot(...u) * hypot(...v) || 1)))) / RAD; };
/** Drop points that don't bend the line by more than tol. */
function simplify(P, tol) {
  const keep = new Uint8Array(P.length), fix = [0]; for (let i = 1; i < P.length - 1; i++) if (P[i][2]) fix.push(i); fix.push(P.length - 1); const st = fix.slice(1).map((j, i) => [fix[i], j]); for (const i of fix) keep[i] = 1; // a third value marks a corner
  while (st.length) { const [i, j] = st.pop(), [ax, ay] = P[i], dx = P[j][0] - ax, dy = P[j][1] - ay, L = hypot(dx, dy); let b = tol, k = -1; for (let q = i + 1; q < j; q++) { const x = P[q][0] - ax, y = P[q][1] - ay, e = L < 1e-6 ? hypot(x, y) : abs(x * dy - y * dx) / L; if (e > b) { b = e; k = q; } } if (k > 0) { keep[k] = 1; st.push([i, k], [k, j]); } }
  return P.filter((_, i) => keep[i]);
}
/** Keep only the points a hand would steer by. Too many points make a curve shiver, and a short last step shrinks the arrowhead. */
function steer(P, step = 55) { if (P.length < 3) return P; const out = [P[0]]; let turn = 0, len = 0; for (let i = 1; i < P.length - 1; i++) { len += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); turn += angle(P[i - 1], P[i], P[i + 1]); if (turn > 17 || len > step && turn > 4) { out.push(P[i]); turn = len = 0; } } if (out.length < 2) { if (turn < 4) return [P[0], P.at(-1)]; out.push(P[P.length >> 1]); } const e = P.at(-1), n = out.length; if (n > 2 && hypot(e[0] - out[n - 1][0], e[1] - out[n - 1][1]) < .5 * hypot(out[n - 1][0] - out[n - 2][0], out[n - 1][1] - out[n - 2][1])) out.pop(); out.push(e); return out; }
/** A smooth curve swings wide where a long step meets a short one. One more point of the outline P, just before the bend, holds it. */
function settle(Q, P) {
  const L = Q.slice(1).map((q, i) => hypot(q[0] - Q[i][0], q[1] - Q[i][1])), out = [Q[0]]; let k = 0;
  L.forEach((l, i) => {
    const [p, q] = [Q[i], Q[i + 1]], j = P.indexOf(q, k), near = d => { let m = k + 1; while (m < j - 1 && hypot(P[m][0] - p[0], P[m][1] - p[1]) < d) m++; const e = P[m], at = m < j ? hypot(e[0] - p[0], e[1] - p[1]) : 1e9; return abs(at - d) < 9 ? e : [0, 1].map(n => p[n] + (q[n] - p[n]) * d / l); };
    if (l > 40) { const a = L[i - 1] ?? 1e9, b = L[i + 1] ?? 1e9, d = max(8, min(a * .6, l / 3)), e = max(8, min(b * .6, l / 3)); if (l > 2 * a) out.push(near(d)); if (l > 2 * b) out.push(near(l - e)); } out.push(q); k = j;
  }); return out;
}
/** Cut an outline into straight-edged runs and curves: [points, curved]. Neighboring straight edges stay one shape. */
export function strokes(P) {
  const far = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) > 3.5, hard = [0, ...P.keys()].filter((i, k) => k && (P[i][2] || i === 0 || i === P.length - 1)); { let h = 0; P = P.filter((p, i) => { while (h < hard.length - 1 && hard[h + 1] <= i) h++; return i === hard[h] || (far(p, P[hard[h]]) && far(p, P[hard[h + 1]] || p.map(v => v + 9))); }); } // pixels next to a corner say nothing about direction
  const runs = []; let run = [P[0]]; for (let i = 1; i < P.length; i++) { run.push(P[i]); if (i < P.length - 1 && (P[i][2] || angle(P[i - 1], P[i], P[i + 1]) > 60)) { runs.push(run); run = [P[i]]; } } runs.push(run); const out = [];
  for (const r of runs) { const S = steer(r), curved = S.length > 2, Q = (curved ? settle(S, r) : S).map(p => p.slice(0, 2)), last = out.at(-1); if (!curved && last && !last[1]) last[0].push(...Q.slice(1)); else out.push([Q, curved]); } return out;
}

/** 2D outline of a link: two round ends joined by straight sides. For prism. */
export const linkOutline = ([ax, ay], [bx, by], r1, r2 = r1, n = 14) => { const a = Math.atan2(by - ay, bx - ax) / RAD, L = hypot(bx - ax, by - ay), t = Math.acos(max(-1, min(1, (r1 - r2) / L))) / RAD; return [...arc(ax, ay, r1, r1, a + t, a + 360 - t, n), ...arc(bx, by, r2, r2, a - t, a + t, n)]; };
/** Holes that leave n spokes between a hub of radius r1 and a rim of radius r2. For a gear's or cylinder's holes. */
export const spokes = ([cx, cy], r1, r2, n = 5, gap = 3) => Array.from({ length: n }, (_, i) => { const a = i * 360 / n, g = r => Math.asin(min(.9, gap / 2 / r)) / RAD, b = a + 360 / n; return [...arc(cx, cy, r2, r2, a + g(r2), b - g(r2), 10), ...arc(cx, cy, r1, r1, b - g(r1), a + g(r1), 6)]; });
/** 2D rectangle with round corners. For prism. */
export const roundRect = (x, y, w, h, r, n = 5) => [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]].flatMap(([a, b, t]) => arc(a, b, r, r, t, t + 90, n));

/** A long one-line note on two lines of about the same length. */
const halve = t => { if (t.length <= 20 || t.includes('\n')) return t; let at = 0; for (let i = 0; i < t.length; i++) if (t[i] === ' ' && abs(i - t.length / 2) < abs(at - t.length / 2)) at = i; return at ? t.slice(0, at) + '\n' + t.slice(at + 1) : t; };
export class Scene3 {
  constructor(d, o = {}) { Object.assign(this, { faces: [], parts: [], byName: {}, after: [], marks: [], gears: {}, labels: [], R: I3, t: [0, 0, 0] }); this.view(d, o); }
  /** Set the camera. On a turned drawing this runs again for each view, with the solids kept. */
  view(d, { at, scale, fit, yaw = 35, pitch = 25, light, persp = 0, cut, flip, ground, shadow = true, labelSize = 20 } = {}) {
    Object.assign(this, { d, persp, flip, cutBy: cut, ground, shadow, labelSize, fit: fit || (at ? null : [40, 100, 1020, 600]), at: at || [0, 0], scale: scale || 1, raw0: null, info: null, small: 0 }); this.parts = this.parts.filter(p => !p.shadow); for (const l of this.labels) l.lean = undefined;
    const lit = () => unit(light || [0, 1, 2].map(i => -.3 * [this.cy, -this.sy, 0][i] + .55 * [this.sy * this.sp, this.cy * this.sp, this.cp][i] - .78 * this.g[i])), live = this.live = d.live; this.look(yaw, pitch); this.sun = lit(); // the sun stays put, so a shadow doesn't move when the reader does
    if (live) { this.keep = live.keep[live.n = (live.n ?? -1) + 1] ??= { P: [] }; this.look(yaw + (live.yaw || 0), max(-85, min(89, pitch + (live.pitch || 0)))); } this.light = lit(); // over the reader's left shoulder
  }
  look(yaw, pitch) { this.pitch = pitch; this.yaw = yaw; [this.cy, this.sy, this.cp, this.sp] = [cos(yaw * RAD), sin(yaw * RAD), cos(pitch * RAD), sin(pitch * RAD)]; this.g = [this.sy * this.cp, this.cy * this.cp, -this.sp]; } // depth grows along g
  depth([x, y, z]) { return x * this.g[0] + y * this.g[1] + z * this.g[2]; }
  raw([x, y, z]) { const X = x * this.cy - y * this.sy, Y = x * this.sy + y * this.cy, k = this.persp ? this.persp / (this.persp + this.depth([x, y, z])) : 1; return [X * k, -(z * this.cp + Y * this.sp) * k]; }
  /** World point to page point. Works after scene3 returns. */
  p(x, y, z) { if (Array.isArray(x)) [x, y, z] = x; const q = this.raw([x, y, z]); return [this.at[0] + q[0] * this.scale, this.at[1] + q[1] * this.scale]; }
  /** Point in the current frame to world. Save it to label a joint later. */
  w(x, y, z) { if (Array.isArray(x)) [x, y, z] = x; return app(this.R, [x, y, z]).map((v, i) => v + this.t[i]); }
  /** Draw inside a moved and turned frame: s.in({ at: [0,0,50], rot: ['y', 30] }, () => {...}). Nest them for a chain of joints. rot may hold several: ['z', 20, 'y', 30]. */
  /** A ready-made thing: rack, laptop, phone, disks. It stands on `at` and faces you. */
  prop(kind, { at, rot, ...o } = {}) { if (!PROPS[kind]) throw Error(`There is no prop called "${kind}". There is: ${Object.keys(PROPS).join(', ')}.`); this.in({ at, rot }, () => PROPS[kind](this, o)); return this; }
  in({ at = [0, 0, 0], rot = [] }, fn) { const { R, t } = this; this.t = this.w(...at); for (let i = 0; i < rot.length; i += 2) this.R = mul(this.R, rotM(rot[i], rot[i + 1])); try { return fn(this); } finally { this.R = R; this.t = t; } }
  // ---- solids
  /** Solids that share a name are one part: one color, one label. */
  part({ name, fill = 'gray', stroke, back, label, note, side, color, cut = true, width = 2, plain } = {}) {
    if (name && this.byName[name]) { const p = this.byName[name]; if (label) this.label(name, label, { note, side, color }); return p; }
    name ??= `part${this.parts.length}`; const q = this.d.ed(name); if (q) { fill = q.fill ?? q.color ?? fill; stroke = q.stroke ?? stroke; cut = q.cut ?? cut; } if (this.d.log) this.d.note('part', name, { fill });
    const c = (v, i) => this.d.col(v, i), f = c(fill, 1), p = { id: this.parts.length, name, hide: q?.hide, move: q?.move, fill: f, back: c(back, 1) || f, stroke: stroke === null ? null : c(stroke, 0) || this.d.c.ink, cut, width, plain, faces: 0 }; this.parts.push(p); this.byName[p.name] = p; if (label) this.label(p.name, label, { note, side, color }); return p;
  }
  /** pts: local loops, the first is the outline. n: normal, or one normal per point. */
  face(part, group, loops, n, two) { if (part.hide) return; const flat = !Array.isArray(n[0]), m = part.move, at = m ? q => this.w(...q).map((v, i) => v + m[i]) : q => this.w(...q); this.faces.push({ part, group, loops: loops.map(l => l.map(at)), n: flat ? app(this.R, n) : null, N: flat ? null : n.map(v => app(this.R, v)), two }); }
  quad(part, g, a, b, c, e, na, nb, nc, ne, two) { this.face(part, g, [[a, b, c]], [na, nb, nc], two); this.face(part, g, [[a, c, e]], [na, nc, ne], two); }
  /** Push an outline along an axis. outline and holes are 2D: axis z uses (x,y), y uses (x,z), x uses (y,z). smooth hides the side edges, for round things. */
  prism(outline, axis, from, to, { holes = [], smooth, ...o } = {}) {
    if (from > to) [from, to] = [to, from]; const m = AX[axis], P = this.part(o), g0 = P.faces; P.faces += 2;
    for (const [t, s, k] of [[from, -1, 0], [to, 1, 1]]) this.face(P, g0 + k, [outline, ...holes].map(l => l.map(([u, v]) => m(u, v, t))), m(0, 0, s));
    [outline, ...holes].forEach((l, h) => {
      const s = sign(area2(l)) * (h ? -1 : 1), N = l.map((a, i) => { const b = l[(i + 1) % l.length], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [s * (b[1] - a[1]) / L, -s * (b[0] - a[0]) / L]; }); let g = P.faces++;
      l.forEach((a, i) => { const j = (i + 1) % l.length, b = l[j]; if (hypot(a[0] - b[0], a[1] - b[1]) < 1e-9) return; const prev = N[(i + l.length - 1) % l.length], next = N[j], bend = (p, q) => p[0] * q[0] + p[1] * q[1] > .8, av = (p, q) => bend(p, q) ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : q;
        if (i && !(smooth || h) && !bend(prev, N[i])) g = P.faces++; const na = m(...av(prev, N[i]), 0), nb = m(...av(next, N[i]), 0); this.quad(P, g, m(...a, from), m(...b, from), m(...b, to), m(...a, to), na, nb, nb, na); });
    }); return this;
  }
  box(x, y, z, w, dep, h, o) { return this.prism(rect(x, y, w, dep), 'z', z, z + h, o); }
  /** c is the center on the two other axes, in the same order prism uses. */
  cyl(axis, c, r, from, to, o = {}) { return this.prism(circle(r, 48, ...c), axis, from, to, { smooth: true, ...o, holes: [...(o.bore ? [circle(o.bore, 48, ...c)] : []), ...(o.holes || [])] }); }
  /** Two gears mesh when their centers are module * (teethA + teethB) / 2 apart and one tooth faces a gap: use turn (degrees). */
  gear(axis, c, teeth, module, from, to, o = {}) { if (o.name) this.gears[o.name] = { axis, c, teeth, module, turn: o.turn || 0, ring: !!o.ring }; const t = (o.turn || 0) * RAD, g = gearOutline(teeth, module, o).map(([u, v]) => [c[0] + u * cos(t) - v * sin(t), c[1] + u * sin(t) + v * cos(t)]); if (o.ring) return this.prism(circle(o.ring === true ? module * (teeth / 2 + 3) : o.ring, 72, ...c), axis, from, to, { ...o, smooth: true, holes: [g, ...(o.holes || [])] }); return this.prism(g, axis, from, to, { ...o, holes: [...(o.bore ? [circle(o.bore, 28, ...c)] : []), ...(o.holes || [])] }); }
  /** A gear that meshes with the gear called name, on its side at angle deg. Works out the center and the tooth phase. Returns the center, for its shaft. */
  mesh(name, deg, teeth, from, to, o = {}) { const g = this.gears[name]; if (!g) throw Error(`mesh: no gear called "${name}"`); const ring = !!o.ring, inner = ring || g.ring; if (ring && g.ring) throw Error(`mesh: "${name}" is a ring gear, and two rings can't mesh. Take ring: true off one of them.`); if (inner && (ring ? teeth <= g.teeth : g.teeth <= teeth)) throw Error(`mesh: a gear inside a ring needs fewer teeth than the ring. "${name}" has ${g.teeth}, this one ${teeth}.`);
    // Inside a ring the small gear touches from within: the centers are the difference apart, and a tooth points into a gap on the same side
    const R = g.module * (inner ? g.teeth - teeth : g.teeth + teeth) / 2, c = [g.c[0] + R * cos(deg * RAD), g.c[1] + R * sin(deg * RAD)], phase = inner ? (deg - g.turn) * g.teeth / 360 : .5 - (deg - g.turn) * g.teeth / 360; this.gear(g.axis, c, teeth, g.module, from, to, { ...o, turn: deg + (inner ? 0 : 180) - (phase - floor(phase)) * 360 / teeth }); return c; }
  /** Do something n times around an axis through the origin: s.around(6, 'x', i => s.box(...)). from and span in degrees. */
  around(n, axis, fn, { from = 0, span = 360 } = {}) { for (let i = 0; i < n; i++) this.in({ rot: [axis, from + span * i / (span % 360 ? max(1, n - 1) : n)] }, () => fn(i)); return this; }
  /** A bolt from under its head at p to its tip at q, r thick. The hexagon head sits behind p. */
  bolt(p, q, r, o = {}) { return this.aim(p, q, L => { this.prism(circle(r * 1.9, 6), 'z', -r * 1.3, 0, o); this.cyl('z', [0, 0], r, 0, L, { ...o, name: o.name || this.parts.at(-1).name }); }); }
  /** A ball bearing: inner and outer rings with grooves, and n balls. The parts are called name, and 'name balls'. */
  bearing(axis, c, r1, r2, from, to, { n, balls = 'blue', name = 'bearing', ...o } = {}) {
    const w = to - from, mid = (r1 + r2) / 2, b = min((r2 - r1) * .3, w * .38), m = AX[axis], z = (from + to) / 2, at = m(...c, z), k = floor(2 * PI * mid / (b * 2.5)), g = b * .55, lip = sqrt(max(0, b * b - g * g)), arcs = (a0, a1) => arc(mid, 0, b * 1.02, b * 1.02, a0, a1, 6), t = Math.asin(min(1, lip / b)) / RAD;
    this.lathe([[mid + g, -w / 2], [r2, -w / 2], [r2, w / 2], [mid + g, w / 2], ...arcs(t, -t), [mid + g, -w / 2]], { axis, at, ...o, name }); this.lathe([[r1, -w / 2], [mid - g, -w / 2], ...arcs(180 + t, 180 - t), [mid - g, w / 2], [r1, w / 2], [r1, -w / 2]], { axis, at, name });
    for (let i = 0, N = n || k; i < N; i++) { const a = i / N * 2 * PI; this.ball(...m(c[0] + mid * cos(a), c[1] + mid * sin(a), z), b, { name: `${name} balls`, fill: balls, cut: false, u: [0, 2 * PI, 16], v: [-PI / 2, PI / 2, 8] }); } return this;
  }
  /** The disc of a cycloidal drive, set in its place for a crank angle of turn degrees. pins on a circle of radius R, each pinR thick, disc off center by e. */
  cycloid(axis, c, { pins, R, pinR, e, turn = 0, holes = [], bore, ...o }, from, to) { const a = turn * RAD, b = -a / (pins - 1), put = ([x, y]) => [c[0] + e * cos(a) + x * cos(b) - y * sin(b), c[1] + e * sin(a) + x * sin(b) + y * cos(b)]; return this.prism(cycloidOutline(pins, R, pinR, e).map(put), axis, from, to, { smooth: true, ...o, holes: [...(bore ? [circle(bore, 40)] : []), ...holes].map(h => h.map(put)) }); }
  /** A solid arrow from p to q that hides and is hidden like any part. For vectors. label puts words at its tip. */
  vec(p, q, { r, label, color = 'blue', fill = color, ...o } = {}) { const L = hypot(...sub(q, p)); if (L < 1e-9) return this; r ??= L * .018; const head = min(L * .45, r * 7); this.aim(p, q, () => this.lathe([[0, 0], [r, 0], [r, L - head], [r * 2.8, L - head], [0, L]], { n: 16, plain: true, width: 1.2, stroke: fill, ...o, fill })); if (label) this.tag(q.map((v, i) => v + (v - p[i]) / L * max(r * 7, L * .07)), label, { color }); return this; }
  /** Three axes from a corner, with their names. size: one length, or [x, y, z]. */
  axes(size, { at = [0, 0, 0], names = ['x', 'y', 'z'], color = 'gray', r } = {}) { const S = Array.isArray(size) ? size : [size, size, size]; S.forEach((L, i) => L && this.vec(at, at.map((v, j) => v + (i === j ? L : 0)), { r: r ?? max(...S) * .009, color, name: `${names[i]} axis`, label: names[i] })); return this; }
  /** A surface z = f(x, y). x and y are [from, to]. */
  graph(f, { x = [-1, 1], y = [-1, 1], steps = 28, grid = [8, 8], ...o } = {}) { return this.surf((u, v) => [u, v, f(u, v)], { u: [...x.slice(0, 2), steps], v: [...y.slice(0, 2), steps], grid, ...o }); }
  /** A cloud of points: round dots r pixels wide, hidden by solids in front of them. */
  dots(points, { r = 4, name = 'dots', color = 'blue', fill = color, hide } = {}) {
    const q = this.d.ed(name); if (q) { fill = q.fill ?? q.color ?? fill; hide = q.hide; } if (this.d.log) this.d.note('dots', name, { fill }); if (hide) return this; const W = points.map(p => this.w(...p)); this.marks.push(...W);
    this.after.push(() => this.d.group(name, () => { for (const w of W) { const p = this.p(...w); if (this.info && this.behind(p, w)) continue; if (this.d.live?.track) this.d.mark = `dot|${w}`; this.d.circle(...p, r, { fill, stroke: this.d.col(fill, 0), width: 1 }); } this.d.mark = null; })); return this;
  }
  /** Flat spiral from radius r1 to r2: mainsprings, hairsprings. at: height along the axis. */
  spiral(axis, c, r1, r2, turns, at, o = {}) { const n = ceil(turns * 20), m = AX[axis]; return this.line(Array.from({ length: n + 1 }, (_, i) => { const r = r1 + (r2 - r1) * i / n, a = i / n * turns * 2 * PI; return m(c[0] + r * cos(a), c[1] + r * sin(a), at); }), { width: 1.5, ...o }); }
  /** Any surface: f(u,v) gives [x,y,z]. u and v are [from, to, steps]. back: color of the other side. grid: [nu, nv] draws that many lines each way. */
  surf(f, { u = [0, 1, 32], v = [0, 1, 32], grid, gridColor, solid, ...o } = {}) {
    const P = this.part(o), g = P.faces++, U = i => u[0] + (u[1] - u[0]) * i / u[2], V = j => v[0] + (v[1] - v[0]) * j / v[2], hu = (u[1] - u[0]) * 1e-4, hv = (v[1] - v[0]) * 1e-4;
    const pt = [], nn = []; for (let i = 0; i <= u[2]; i++) for (let j = 0; j <= v[2]; j++) { const a = U(i), b = V(j); pt.push(f(a, b)); let n = crossP(sub(f(a + hu, b), f(a - hu, b)), sub(f(a, b + hv), f(a, b - hv))); if (hypot(...n) < 1e-14) { const e = U(i + (i < u[2] / 2 ? .02 : -.02)), w = V(j + (j < v[2] / 2 ? .02 : -.02)); n = crossP(sub(f(e + hu, w), f(e - hu, w)), sub(f(e, w + hv), f(e, w - hv))); } nn.push(unit(n)); }
    const k = (i, j) => i * (v[2] + 1) + j; for (let i = 0; i < u[2]; i++) for (let j = 0; j < v[2]; j++) { const q = [k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)]; this.quad(P, g, ...q.map(z => pt[z]), ...q.map(z => nn[z]), !solid); }
    if (grid) { const op = { strokeWidth: 1, strokeColor: gridColor || mix(P.fill, this.d.c.ink, .45), roughness: .5 }; for (let i = 1; i < grid[0]; i++) this.line(Array.from({ length: 41 }, (_, j) => f(u[0] + (u[1] - u[0]) * i / grid[0], v[0] + (v[1] - v[0]) * j / 40)), op); for (let j = 1; j < grid[1]; j++) this.line(Array.from({ length: 41 }, (_, i) => f(u[0] + (u[1] - u[0]) * i / 40, v[0] + (v[1] - v[0]) * j / grid[1])), op); }
    return this;
  }
  /** Spin a profile [[radius, height], ...] around an axis through at. For cups, wheels, cases, knobs. List it so the solid is on the left going up the outside. */
  lathe(profile, { axis = 'z', at = [0, 0, 0], n = 48, ...o } = {}) {
    const P = this.part(o), m = AX[axis]; if (at.length === 2) at = m(...at, 0); /* a center on the two other axes, as cyl takes it */ const ctr = [0, 1, 2].map(i => profile.reduce((s, q) => s + q[i % 2], 0) / profile.length), seg = profile.slice(1).map((b, i) => { const a = profile[i], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / L, -(b[0] - a[0]) / L]; }), bend = (p, q) => p && q && p[0] * q[0] + p[1] * q[1] > .75, av = (p, q) => bend(p, q) ? [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2] : p; let g = P.faces++;
    const pt = (q, a) => m(q[0] * cos(a), q[0] * sin(a), q[1]).map((v, i) => v + at[i]), nr = (q, a) => m(q[0] * cos(a), q[0] * sin(a), q[1]);
    seg.forEach((s, i) => { if (i && !bend(seg[i - 1], s)) g = P.faces++; const a = profile[i], b = profile[i + 1], na = av(s, seg[i - 1]), nb = av(s, seg[i + 1]); for (let k = 0; k < n; k++) { const t = k / n * 2 * PI, e = (k + 1) / n * 2 * PI; if (a[0] < 1e-9) this.face(P, g, [[pt(a, t), pt(b, t), pt(b, e)]], [nr(na, t), nr(nb, t), nr(nb, e)]); else if (b[0] < 1e-9) this.face(P, g, [[pt(a, t), pt(b, t), pt(a, e)]], [nr(na, t), nr(nb, t), nr(na, e)]); else this.quad(P, g, pt(a, t), pt(b, t), pt(b, e), pt(a, e), nr(na, t), nr(nb, t), nr(nb, e), nr(na, e)); } });
    return this;
  }
  /** Ball, or an egg shape if r is [rx, ry, rz]. */
  ball(x, y, z, r, o = {}) { const [a, b, c] = Array.isArray(r) ? r : [r, r, r]; return this.surf((u, v) => [x + a * cos(u) * cos(v), y + b * sin(u) * cos(v), z + c * sin(v)], { fill: 'blue', ...o, solid: true, u: [0, 2 * PI, 40], v: [-PI / 2, PI / 2, 20] }); }
  aim(p, q, fn) { const { R, t } = this, d = sub(q, p), L = hypot(...d), z = unit(d), x = unit(crossP(abs(z[2]) > .95 ? [0, 1, 0] : [0, 0, 1], z)), y = crossP(z, x); this.t = this.w(...p); this.R = mul(R, [0, 1, 2].map(i => [x[i], y[i], z[i]])); try { fn(L); } finally { this.R = R; this.t = t; } return this; }
  /** Straight round bar between any two points. */
  rod(p, q, r, o = {}) { return this.aim(p, q, L => this.cyl('z', [0, 0], r, 0, L, o)); }
  /** Limb with round ends between two points, r1 at p and r2 at q. */
  limb(p, q, r1, r2 = r1, o = {}) { return this.aim(p, q, L => { const t = Math.asin(max(-1, min(1, (r1 - r2) / L))) / RAD; this.lathe([...arc(0, 0, r1, r1, -90, t, 10), ...arc(0, L, r2, r2, t, 90, 10)].map(([a, b]) => [max(0, a), b]), { n: 32, ...o }); }); }
  /** Round pipe along points: cables, springs, handles. */
  tube(P, r, { n = 12, ...o } = {}) {
    const T = P.map((_, i) => unit(sub(P[min(P.length - 1, i + 1)], P[max(0, i - 1)]))); let N = unit(crossP(T[0], abs(T[0][2]) > .9 ? [1, 0, 0] : [0, 0, 1])); const part = this.part(o), g = part.faces; part.faces += 3;
    const rings = P.map((p, i) => { N = unit(sub(N, T[i].map(v => v * dot(N, T[i])))); const B = crossP(T[i], N); return Array.from({ length: n }, (_, k) => { const a = k / n * 2 * PI, d = N.map((v, j) => v * cos(a) + B[j] * sin(a)); return [p.map((v, j) => v + d[j] * r), d]; }); });
    for (let i = 1; i < P.length; i++) for (let k = 0; k < n; k++) { const [a, b, c, e] = [rings[i - 1][k], rings[i][k], rings[i][(k + 1) % n], rings[i - 1][(k + 1) % n]]; this.quad(part, g, a[0], b[0], c[0], e[0], a[1], b[1], c[1], e[1]); }
    this.face(part, g + 1, [rings[0].map(q => q[0])], T[0].map(v => -v)); this.face(part, g + 2, [rings.at(-1).map(q => q[0])], T.at(-1)); return this;
  }
  // ---- lines and marks. hidden: 'none' cuts what is behind solids, 'dash' dashes it, 'show' draws it all in front.
  line(pts, { hidden = 'none', color, width, dash, arrow, smooth = pts.length > 2, ...o } = {}) { const W = pts.map(q => this.w(...q)); this.marks.push(...W); if (width) o.strokeWidth = width; if (dash) o.strokeStyle = 'dashed'; this.after.push(() => { if (this.d.live?.track) this.d.mark = `line|${color}|${W.map(q => q.map(v => v.toFixed(2)))}`; this.ink(W, hidden, { strokeWidth: 2, strokeColor: this.d.col(color, 0) || this.d.c.ink, roughness: .6, ...o }, arrow, smooth); this.d.mark = null; }); return this; }
  /** Dashed helper line that always shows: axes, center lines, explode paths. */
  path(pts, o = {}) { return this.line(pts, { hidden: 'show', strokeWidth: 1, strokeStyle: 'dashed', color: 'gray', roughness: 0, smooth: false, ...o }); }
  arrow(p, q, o = {}) { return this.line([p, q], { hidden: 'show', arrow: true, strokeWidth: 2.5, ...o }); }
  /** Turning arrow around an axis. a0 to a1 in degrees, measured as in prism's plane. */
  spin(c, axis, r, a0, a1, o = {}) { const m = AX[axis]; return this.line(arc(0, 0, r, r, a0, a1, 28).map(([u, v]) => m(u, v, 0).map((x, i) => x + c[i])), { hidden: 'show', arrow: true, strokeWidth: 2.5, ...o }); }
  /** Short words at a point, such as L or β. dx, dy move them on the page. */
  tag(q, text, { dx = 0, dy = 0, color = 'ink', size = 20, hide = false } = {}) { const w = this.w(...q); if (this.live?.phone) size = max(size, 11.5 * this.live.phone); if (this.d.log) this.d.note('words', text); this.marks.push(w); this.after.push(() => { const p = this.p(...w); if (hide && this.info && this.behind(p, w)) return; this.d.text(p[0] + dx, p[1] + dy - size * .62, text, { size, color, align: 'center', overArt: true }); }); return this; }
  /** Name a part, or a point in the current frame. The words are placed for you, in columns left and right of the drawing. note: a smaller second line that says what it does. */
  label(target, text, { note, color, side, size, part } = {}) {
    const on = part || (typeof target === 'string' ? target : null), key = text, E = this.d.edits; let dx, dy, w = typeof target === 'string' ? target : this.w(...target);
    const seen = this.d.log && this.d.note('label', text, { on, side, note, color });
    if (E) { const p = on && this.d.ed(on), l = this.d.ed(text), q = { ...p, ...l }; if (q.hide || q.text === '') return this; if (color || q.labelcolor) color = p?.labelcolor ?? p?.color ?? color; color = l?.color ?? color; text = q.text ?? text; note = q.note ?? note; side = q.side ?? side; size = l?.size ?? size; ({ dx, dy } = q); if (p?.move && typeof w !== 'string') w = w.map((v, i) => v + p.move[i]); }
    if (seen) Object.assign(seen, { now: text, side, note, color }); if (this.flip && side && !E?.[key]?.side && !E?.[on]?.side) side = side === 'left' ? 'right' : 'left'; // seen from the other side, left and right trade places
    const phone = this.live?.phone; size ||= this.labelSize; let of = on; if (phone) { // a number in the picture and its name in the list below, so the picture gets the whole width
      const L = (this.d.words ??= { titles: [], labels: [], notes: [] }).labels, own = text.match(/^(\d+)\s{2,}(?=\S)/), n = own ? own[1] : String.fromCharCode(65 + (this.d.letters = (this.d.letters ?? -1) + 1) % 26); const row = { n, text: own ? text.slice(own[0].length) : text, note, color }; L.push(row); (this.legend ??= []).push(row); of ??= key; text = n; note = null; size = 15 * phone; }
    this.labels.push({ of, part, target: w, text, note, color, side, size, dx: dx || 0, dy: dy || 0 }); return this;
  }
  // ---- turning it into a drawing
  /** Every point that has to fit on the page. */
  *points() { for (const f of this.faces) yield* f.loops[0]; yield* this.marks; if (this.ground != null && this.shadow) for (const f of this.faces) for (const q of f.loops[0]) yield this.cast(q); }
  extent() {
    let a = 1e9, b = 1e9, c = -1e9, e = -1e9; const Q = this.live && this.flatPts || Float64Array.from((function* (P) { for (const q of P) yield* q; })(this.points())); if (this.flatPts !== Q && Q.some(Number.isNaN)) { const f = this.faces.find(f => f.loops.some(l => l.some(q => q.length < 3 || q.some(Number.isNaN)))); throw Error(`${f ? `The solid "${f.part.name}"` : 'A mark'} has a point that isn't three numbers. Check its center, sizes and outline.`); } this.flatPts = Q; const { cy, sy, cp, sp, persp } = this;
    for (let i = 0; i < Q.length; i += 3) { const X = Q[i] * cy - Q[i + 1] * sy, Y = Q[i] * sy + Q[i + 1] * cy, k = persp ? persp / (persp + this.depth([Q[i], Q[i + 1], Q[i + 2]])) : 1, x = X * k, y = -(Q[i + 2] * cp + Y * sp) * k; if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > e) e = y; } return c < a ? [0, 0, 1, 1] : [a, b, c, e]; }
  /** For a drawing the reader turns: one size and one middle that suit every view, so it doesn't jump. */
  hold() {
    const K = this.keep, live = this.live, [x, y, w, h] = this.fit || [this.bounds[0], this.bounds[1], this.bounds[2] - this.bounds[0], this.bounds[3] - this.bounds[1]];
    if (live.probe) { let i = 0; for (const q of this.points()) if (this.faces.length < 1500 || i++ % 5 === 0) K.P.push(q); K.k = min(K.k ?? 1e9, this.scale); K.wl = K.wr = max(K.wl || 0, this.wl + this.gapL, this.wr + this.gapR); /* equal, because the columns trade places behind */ K.pitch = this.pitch; for (const l of this.labels) (K.side ??= {})[l.text] ??= l.s; return true; }
    if (!K.C) { const m = [0, 1, 2].map(i => { let a = 1e9, b = -1e9; for (const q of K.P) { a = min(a, q[i]); b = max(b, q[i]); } return (a + b) / 2; }); K.C = m; let X = 1e-6, Y = 1e-6;
      for (let t = 0; t < 360; t += 30) for (const p of [K.pitch, 55]) { const cy = cos(t * RAD), sy = sin(t * RAD), cp = cos(p * RAD), sp = sin(p * RAD); for (const q of K.P) { const a = q[0] - m[0], b = q[1] - m[1], Q = a * sy + b * cy; X = max(X, abs(a * cy - b * sy)); if (p === K.pitch) Y = max(Y, abs((q[2] - m[2]) * cp + Q * sp)); } }
      const W = this.fit ? max(80, w - K.wl - K.wr) : w; /* without a fit, the labels stand outside the size given */ K.scale = min(K.k, W / 2 / X, h * 1.06 / 2 / Y); K.mid = [x + (this.fit ? K.wl : 0) + W / 2, y + h / 2]; K.low = K.mid[1] + Y * K.scale; K.cols = [K.mid[0] - X * K.scale, 0, K.mid[0] + X * K.scale, 0]; K.span = 2 * max(X, Y); K.P = []; K.small = W < w * .42 && this.wl + this.wr > 0 && W / 2 / X < min(K.k, h * 1.06 / 2 / Y) * .9; /* not when height is the limit: shorter labels wouldn't help a tall thing */ }
    if (K.small) (this.d.meta.warn ??= []).push(`Labels take more than half the width of the turning page, so the 3D is small.${this.longest()}`);
    this.scale = K.scale * (live.zoom || 1); const c = this.raw(K.C), b = this.raw0; this.at = [K.mid[0] - c[0] * this.scale, K.mid[1] - c[1] * this.scale]; this.cols = K.cols; this.bounds = [this.at[0] + b[0] * this.scale, this.at[1] + b[1] * this.scale, this.at[0] + b[2] * this.scale, this.at[1] + b[3] * this.scale];
  }
  place() {
    const b = this.raw0 ??= this.extent(), cx = (b[0] + b[2]) / 2;
    for (const l of this.labels) { if (typeof l.target === 'string') { const p = this.byName[l.target]; if (!p) throw Error(`The label "${l.text}" is for a part called "${l.target}", and there is none. There is: ${this.parts.filter(p => !p.shadow).map(p => p.name).slice(0, 30).join(', ')}. Give a solid { name: '${l.target}' }, or give the label a point [x, y, z].`); l.a0 = this.raw(this.center(p)); } else l.a0 = this.raw(l.target); if (this.live && l.note) l.note = halve(l.note); /* room for labels is taken on both sides of a turning model */ const rows = l.note ? l.note.split('\n') : []; l.w = max(...l.text.split('\n').map(t => measure(t, l.size)), ...rows.map(t => measure(t, 18)), 0); l.h1 = l.text.split('\n').length * l.size * 1.25; l.h = l.h1 + rows.length * 22.5; }
    const auto = this.labels.filter(l => !l.side).sort((p, q) => p.a0[0] - q.a0[0]); const behind = this.live && cos((this.live.yaw || 0) * RAD) < 0, swap = s => behind ? { left: 'right', right: 'left' }[s] : s; for (const l of this.labels) l.s = swap(l.side); for (const l of auto) l.s = swap(l.want) || (l.a0[0] < cx ? 'left' : 'right'); // seen from behind, left and right trade places
    const sum = s => this.labels.filter(l => l.s === s).reduce((t, l) => t + l.h + 18, 0); for (let k = 0; k < auto.length; k++) { const big = sum('left') > sum('right') ? 'left' : 'right', c = auto.filter(l => l.s === big).sort((p, q) => (p.lean ?? abs(p.a0[0] - cx)) - (q.lean ?? abs(q.a0[0] - cx)))[0]; if (!c || (sum(big) < (this.fit?.[3] ?? 600) * .8 && abs(sum('left') - sum('right')) <= 2.5 * (c.h + 18)) || abs(sum('left') - sum('right')) <= c.h + 18) break; c.s = big === 'left' ? 'right' : 'left'; }
    const col = s => max(0, ...this.labels.filter(l => l.s === s).map(l => l.w)), wl = this.wl = col('left'), wr = this.wr = col('right'); this.gapL = wl ? 44 : 0; this.gapR = wr ? 44 : 0;
    if (this.fit) { const [x, y, w, h] = this.fit, W = max(80, w - wl - wr - this.gapL - this.gapR), k = min(W / (b[2] - b[0]), h / (b[3] - b[1])); this.scale = k; if ((b[2] - b[0]) * k < .3 * w && W < .5 * w) this.small = round((b[2] - b[0]) * k); const used = (b[2] - b[0]) * k, slack = (W - used) / 2; this.at = [x + wl + this.gapL + slack - b[0] * k, y + min(20, (h - (b[3] - b[1]) * k) / 2) - b[1] * k]; }
    this.bounds = [this.at[0] + b[0] * this.scale, this.at[1] + b[1] * this.scale, this.at[0] + b[2] * this.scale, this.at[1] + b[3] * this.scale];
  }
  /** Pick the side of each label by drawing small first: go where the line crosses the fewest other parts. */
  sides() {
    const L = this.labels.filter(l => !l.side); if (!L.length || !this.faces.length) return; this.raster(.5, true); const { W, H, info } = this;
    for (const l of L) { const own = typeof l.target === 'string' && this.byName[l.target], a = own ? this.spot(own) : this.p(...l.target); if (!a) continue; const lab = core.labels(W * H), x0 = floor((a[0] - this.ox) * this.S), y = max(0, min(H - 1, floor((a[1] - this.oy) * this.S))), cost = s => { let n = 0, was = null; for (let x = x0; x >= 0 && x < W; x += s) { const i = lab[y * W + x], p = i < 0 ? null : info[i].part; if (p && p !== was && p !== own && !p.shadow) n++; was = p; } return n * 45 + (s < 0 ? a[0] - this.bounds[0] : this.bounds[2] - a[0]); }; const cl = cost(-1), cr = cost(1); l.want = cl < cr ? 'left' : 'right'; l.lean = abs(cl - cr); }
  }
  /** Where a point's shadow lands. Shorter than the light would make it, so it stays by its object. */
  cast(q) { const t = (q[2] - this.ground) / this.sun[2] * .55; return [q[0] - this.sun[0] * t, q[1] - this.sun[1] * t, this.ground]; }
  center(p) { return p.mid ??= this.middle(p); }
  middle(p) { const F = this.faces.filter(f => f.part === p), P = F.flatMap(f => f.loops[0]); return [0, 1, 2].map(i => { let a = 1e9, b = -1e9; for (const q of P) { a = min(a, q[i]); b = max(b, q[i]); } return (a + b) / 2; }); }
  raster(S = 2, quick) {
    this.S = S; const [bx, by, ex, ey] = this.bounds, ox = this.ox = floor(bx) - 4, oy = this.oy = floor(by) - 4; let sh = null; const F = this.faces;
    if (this.ground != null && this.shadow && !quick) { const L = this.sun, P = { id: this.parts.length, name: 'shadow', fill: mix(this.d.c.bg, this.d.c.mute, .5), back: this.d.c.bg, stroke: null, shadow: true, width: 0 }; this.parts.push(P); sh = this.keptShade || F.filter(f => dot(f.n || f.N[0], L) > 1e-3 || f.two || this.cut).map(f => ({ part: P, group: 0, two: true, n: [0, 0, 1], N: null, loops: f.loops.map(l => l.map(q => this.cast(q))) })); if (this.live) this.keptShade = sh; for (const f of sh) f.part = P; const b = boxOf(sh.flatMap(f => f.loops[0].map(q => this.p(...q)))); this.bounds2 = [min(bx, b[0]), min(by, b[1]), max(ex, b[2]), max(ey, b[3])]; this.ox = floor(this.bounds2[0]) - 4; this.oy = floor(this.bounds2[1]) - 4; } else this.bounds2 = this.bounds;
    const W = this.W = ceil((this.bounds2[2] - this.ox + 5) * S), H = this.H = ceil((this.bounds2[3] - this.oy + 5) * S), N = W * H; if (N > 4e7) throw Error('3D scene is too large on the page: use fit, or a smaller scale');
    const span = this.span = this.keep?.span || max(this.raw0[2] - this.raw0[0], this.raw0[3] - this.raw0[1]) || 1, ks = this.scale * S, pack = this.live ? this.pack ??= core.pack(F) : core.pack(F);
    this.info = core.raster([W, H, 0, 0, ks, (this.at[0] - this.ox) * S, (this.at[1] - this.oy) * S, this.persp, this.cy, this.sy, this.cp, this.sp, span * 1.5e-3, span, ...this.g, ...this.light, this.cut ? 1 : 0, ...(this.cut || [0, 0, 0, 0])], this.parts.map(p => (p.shadow ? 1 : 0) + (p.plain ? 2 : 0)), sh ? [this.live ? this.packShade ??= core.pack(sh) : core.pack(sh), pack] : [pack]); for (const q of this.info) q.part = this.parts[q.part];
  }
  toPage(q) { const p = [this.ox + q[0] / this.S, this.oy + q[1] / this.S]; if (q[2]) p.push(1); return p; }
  ink(W, hidden, o, arrow, smooth) { // a line through the solids: split where it goes behind one
    const d = this.d, S = this.S, P = []; W.forEach((a, i) => { if (!i) return P.push(a); const b = W[i - 1], p = this.p(...a), q = this.p(...b), n = max(1, ceil(hypot(p[0] - q[0], p[1] - q[1]) / 1.5)); for (let k = 1; k <= n; k++) P.push(b.map((v, j) => v + (a[j] - v) * k / n)); });
    const draw = (Q, head, op) => { if (Q.length < 2) return; const R = smooth ? steer(simplify(Q, .15), 70) : simplify(Q, .25); if (head) for (const [end, i] of [[-1, -2], ...(arrow === 'both' ? [[0, 1]] : [])]) while (R.length > 3 && hypot(R.at(end)[0] - R.at(i)[0], R.at(end)[1] - R.at(i)[1]) < 36) R.splice(i, 1); /* Excalidraw shrinks the head to fit the last step */ (head ? d.freeArrow(R, { smooth: smooth && R.length > 2, ...op, startArrowhead: arrow === 'both' ? 'arrow' : null }) : d.line(R, { smooth: smooth && R.length > 2, ...op })); };
    const pg = P.map(q => this.p(...q)); if (hidden === 'show' || !this.info) return draw(pg, arrow, o); const Z = core.depth(this.W * this.H), see = P.map((q, i) => !this.behind(pg[i], q, Z));
    let i = 0; while (i < P.length) { let j = i; while (j + 1 < P.length && see[j + 1] === see[i]) j++; const Q = pg.slice(max(0, i - 1), j + 1); if (see[i] ? Q.length > 2 : Q.length > 3 && hidden === 'dash') draw(Q, arrow && j === P.length - 1, see[i] ? o : { ...o, strokeStyle: 'dashed', strokeWidth: min(1.5, o.strokeWidth) }); i = j + 1; }
  }
  /** Is world point q, at page point p, hidden by a solid? */
  behind(p, q, Z = core.depth(this.W * this.H)) {
    const x = floor((p[0] - this.ox) * this.S), y = floor((p[1] - this.oy) * this.S); if (x < 1 || y < 1 || x >= this.W - 1 || y >= this.H - 1) return false; const z = (this.persp ? this.persp ** 2 / (this.persp + this.depth(q)) : -this.depth(q)) + this.span * .012; for (const k of [0, 1, -1, this.W, -this.W]) if (z >= Z[y * this.W + x + k]) return false; return true;
  }
  /** The spot of a part that is easiest to point at: as far as possible from its visible edges. */
  spot(part, side) {
    const { W, S } = this, b = core.spot(part.id, side ? side === 'left' ? 1 : 2 : 0, S); return b < 0 ? null : this.toPage([b % W, floor(b / W)]);
  }
  /** The middle of the parts that may be cut, for a cut given as 'front'. */
  heart() { const F = this.faces.filter(f => f.part.cut), P = (F.length ? F : this.faces).flatMap(f => f.loops[0]); return P.length ? [0, 1, 2].map(i => { let a = 1e9, b = -1e9; for (const q of P) { a = min(a, q[i]); b = max(b, q[i]); } return (a + b) / 2; }) : [0, 0, 0]; }
  flush() {
    this.cut = halfCut(this.cutBy, () => this.heart()); if (this.flip && this.cut) this.cut = this.cut.map(v => -v);
    const d = this.d, c = d.c, live = this.live; if (live && !live.probe) for (const l of this.labels) l.want = this.keep.side?.[l.text]; this.place(); if (!live?.fast) { this.sides(); this.place(); } if (live && this.hold()) return; if (this.faces.length) {
      this.raster(live?.fast ? 1 : 2); const G = p => `${p.name}`, dk = d.meta.theme === 'dark', page = r => r.ring.map(q => this.toPage(q));
      const part = k => this.parts[k >> 2], col = k => k & 1 ? part(k).back : part(k).fill, gid = {}, grouped = (p, fn) => { gid[p.id] ??= `${G(p)}-${++d.n}`; d.groups.push(gid[p.id]); try { fn(); } finally { d.groups.pop(); } };
      d.group('scene', () => {
        for (const r of core.regions(false)) { const p = part(r.k), f = col(r.k); grouped(p, () => { if (p.shadow) d.poly(page(r), { fill: f, stroke: null, fillStyle: 'hachure', roughness: 1 }); else { d.poly(page(r), { fill: r.k & 2 ? mix(c.bg, f, .35) : mix(c.bg, f, dk ? 1 : .6), stroke: null }); if (r.k & 2) d.poly(page(r), { fill: mix(f, c.ink, .45), stroke: null, fillStyle: 'hachure', roughness: .5, strokeWidth: 1.5 }); } }); }
        for (const r of core.regions(true)) { const t = r.k & 3, k = r.k >> 2, p = part(k), f = mix(col(k), dk ? '#000000' : c.ink, dk ? .45 : t === 2 ? .42 : .3); if (r.a > 160) grouped(p, () => d.poly(page(r), { fill: f, stroke: 'none', strokeColor: 'transparent', fillStyle: t === 2 ? 'cross-hatch' : 'hachure', strokeWidth: t === 2 ? 1 : 1.5, roughness: 1 })); }
        for (const e of core.edges(this.S)) { const p = this.parts[e.part]; if (!p || !p.stroke) continue; const Q = e.P.map(q => this.toPage(q)); grouped(p, () => { for (const [s, curved] of strokes(Q)) d.line(s, { strokeColor: p.stroke, strokeWidth: e.k === 2 ? p.width : min(1, p.width), roughness: .55, smooth: curved }); }); }
      });
    }
    if (this.small) (d.meta.warn ??= []).push(`The labels leave the 3D part only ${this.small}px wide.${this.longest()}${this.fit && this.fit[2] < 980 ? ` Or widen it: fit: [${[40, this.fit[1], 1020, this.fit[3]]}].` : ''}`);
    this.after.forEach(f => f()); d.quiet(() => this.words());
  }
  /** What to shorten: the widest line of the labels, and to how many letters. */
  longest() { const L = this.labels.flatMap(l => [...l.text.split('\n').map(t => [t, l.size]), ...(l.note || '').split('\n').map(t => [t, 18])]).sort((p, q) => measure(...q) - measure(...p))[0]; return L ? ` Shorten "${L[0]}" to under ${max(8, floor(L[0].length * .6))} letters, or break it with \\n.` : ''; }
  words() {
    const d = this.d; if (!this.labels.length) return; const [bx, by, ex, ey] = this.cols || this.bounds, [fy, fh] = this.fit ? [this.fit[1], this.fit[3]] : [by - 40, ey - by + 80];
    for (const l of this.labels) { if (typeof l.target === 'string') { l.a = this.spot(this.byName[l.target], l.s); if (!l.a) { if (!this.live) (d.meta.warn ??= []).push(`Nothing of "${l.target}" can be seen, so its label points at nothing. Turn the view (yaw: ${((round(this.yaw) + 360) % 360 + 180) % 360 - 180 > 0 ? round(this.yaw) - 70 : round(this.yaw) + 70}), open what covers it (cut: 'front'), or remove the label.`); l.a = this.p(...this.center(this.byName[l.target])); l.gone = !!this.live; } } else l.a = this.p(...l.target); }
    if (this.live && this.info) { // turned: a point behind something isn't pointed at, unless it was behind something from the front too
      const home = !this.live.yaw && !this.live.pitch, K = this.keep, Z = core.depth(this.W * this.H); for (const l of this.labels) if (typeof l.target !== 'string') { const b = this.behind(l.a, l.target, Z); if (home) (K.deep ??= {})[l.text] = b; else if (b && !K.deep?.[l.text]) { const a = this.byName[l.part] && this.spot(this.byName[l.part], l.s); if (a) l.a = a; else l.gone = true; } }
    }
    for (const s of ['left', 'right']) {
      const G = this.labels.filter(l => l.s === s).sort((p, q) => p.a[1] - q.a[1]); if (!G.length) continue; const x = s === 'left' ? bx - this.gapL : ex + this.gapR, gap = 16, stack = () => { let y = fy; for (const l of G) { l.y = max(y, l.a[1] - l.h1 / 2); y = l.y + l.h + gap; } let low = max(fy + fh, fy + G.reduce((t, l) => t + l.h + gap, -gap)); if (this.live?.low?.y) low = min(low, this.live.low.y + 20); /* the notes stay put, so labels stop above them */ for (const l of [...G].reverse()) { l.y = min(l.y, low - l.h); low = l.y - gap; } }; stack();
      for (let pass = 0; pass < G.length; pass++) { let moved = false; for (let i = 0; i + 1 < G.length; i++) { const [p, q] = [G[i], G[i + 1]]; if (hitSeg([x, p.y + p.h1 / 2], p.a, [x, q.y + q.h1 / 2], q.a)) { [G[i], G[i + 1]] = [q, p]; stack(); moved = true; } } if (!moved) break; }
      for (const l of G) { d.mark = `label|${l.text}|${l.note}|${l.color}`; l.y += l.dy; const o = { align: s === 'left' ? 'right' : 'left', overArt: true, of: l.of ?? undefined }, tx = (s === 'left' ? x - 8 : x + 8) + l.dx, dim = q => l.gone ? mix(d.c.bg, d.c.mute, .5) : q, col = d.col(l.color, 0) || d.c.ink; d.text(tx, l.y, l.text, { size: l.size, color: dim(col), ...o }); if (l.note) d.text(tx, l.y + l.h1, l.note, { size: 18, color: dim(d.c.mute), ...o }); if (l.gone) continue; d.line([[x + l.dx, l.y + l.h1 / 2], l.a], { strokeWidth: 1, strokeColor: col, roughness: 0, leader: true }); d.circle(...l.a, 3.5, { fill: col, stroke: null }); } d.mark = null;
    }
  }
}
// Which argument of each call holds the options, and what comes before it. Checked here once, so each call above stays plain.
const N = 'number', C = '[a, b]', P3 = '[x, y, z]', SHAPE = { box: ['x', 'y', 'z', 'width', 'depth', 'height'], cyl: ['axis', C, 'radius', 'from', 'to'], gear: ['axis', C, 'teeth', 'module', 'from', 'to'], bearing: ['axis', C, 'inner radius', 'outer radius', 'from', 'to'], mesh: ['gear name', 'angle', 'teeth', 'from', 'to'], prism: ['outline', 'axis', 'from', 'to'], ball: ['x', 'y', 'z', 'radius or [rx, ry, rz]'], rod: [P3, P3, 'radius'], bolt: [P3, P3, 'radius'], limb: [P3, P3, 'radius', 'second radius'], tube: ['points', 'radius'], lathe: ['profile'], surf: ['f'], graph: ['f'], dots: ['points'], vec: [P3, P3], axes: ['size'], line: ['points'], path: ['points'], arrow: [P3, P3], spin: ['center', 'axis', 'radius', 'from angle', 'to angle'], tag: [P3, 'words'], label: ['part or [x, y, z]', 'words'], in: [] };
const fits = (want, v) => want === 'axis' ? v in AX : want === C ? Array.isArray(v) && v.length === 2 && v.every(Number.isFinite) : want === P3 ? Array.isArray(v) && v.length === 3 && v.every(Number.isFinite) : ['points', 'outline', 'profile'].includes(want) ? Array.isArray(v) && Array.isArray(v[0]) : want === 'f' ? typeof v === 'function' : ['words', 'gear name', 'size', 'center', 'part or [x, y, z]', 'radius or [rx, ry, rz]', 'second radius'].includes(want) ? v != null : Number.isFinite(v);
const SOLIDS = new Set(['box', 'cyl', 'gear', 'mesh', 'prism', 'ball', 'rod', 'bolt', 'limb', 'tube', 'lathe', 'surf', 'graph', 'dots', 'bearing']), show = v => v === undefined ? 'nothing' : typeof v === 'function' ? 'a function' : typeof v === 'number' ? String(v) : JSON.stringify(v)?.slice(0, 40);
for (const [call, want] of Object.entries(SHAPE)) { const run = Scene3.prototype[call]; Scene3.prototype[call] = function (...a) {
  if (this.inner) return run.apply(this, a); let at = want.length; if (call === 'limb' && typeof a[3] === 'object') at = 3; const bad = want.slice(0, at).findIndex((w, i) => !(call === 'limb' && i === 3 && a[3] === undefined) && !fits(w, a[i]));
  if (bad >= 0) { const axis = want[bad] === C && a[0] in AX && { x: '[y, z]', y: '[x, z]', z: '[x, y]' }[a[0]]; throw Error(`${call} takes (${want.join(', ')}, { options }). ${want[bad] === C ? `The center ${axis ? `for axis ${a[0]} is ${axis}` : 'is two numbers'}` : `Argument ${bad + 1}, ${want[bad]}, is wrong`}: got ${show(a[bad])}.`); }
  a[at] = options(call, a[at], this.d.meta); if (a[at] === undefined) a.length = at; else if (call !== 'in' && SOLIDS.has(call) && a[at].color && !a[at].fill && !a[at].label) { const { color, ...r } = a[at]; a[at] = { ...r, fill: color }; (this.d.meta.tips ??= []).push(`${call}: a solid's own color is fill. color is for its label. It was used as fill.`); }
  if (call === 'in') return run.apply(this, a); this.inner = true; try { return run.apply(this, a); } finally { this.inner = false; } }; }
