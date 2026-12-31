// The way into the Rust core (core/src/lib.rs), which is WebAssembly, so the same file runs in Node and in a page.
import wasm from './core.wasm.mjs';
let X; const wake = () => X ??= new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(wasm), c => c.charCodeAt(0)))).exports; // only when something is 3D
const f64 = (at, n) => new Float64Array(X.memory.buffer, at, n);
export const core = {
  /** Faces as one row of numbers. */
  pack(faces) {
    let n = 0; for (const f of faces) { let p = 0; for (const l of f.loops) p += l.length; n += 7 + f.loops.length + p * 3 + (f.n ? 0 : f.loops[0].length * 3); }
    const b = new Float64Array(n); let i = 0; const put = q => { b[i++] = q[0]; b[i++] = q[1]; b[i++] = q[2]; }; b.faces = faces.length;
    for (const f of faces) { b[i++] = f.part.id; b[i++] = f.group; b[i++] = (f.two ? 1 : 0) + (f.n ? 2 : 0) + (f.part.cut !== false ? 4 : 0); put(f.n || f.N[0]); b[i++] = f.loops.length; for (const l of f.loops) b[i++] = l.length; for (const l of f.loops) l.forEach(put); if (!f.n) f.N.forEach(put); }
    return b;
  },
  /** Draws packed faces into the depth buffer. head: the numbers `raster` reads first. Returns what each label stands for. */
  raster(head, flags, packs) {
    wake(); const n = head.length + 2 + flags.length + packs.reduce((s, p) => s + p.length, 0), b = f64(X.input(n), n); let i = 0; for (const v of head) b[i++] = v; b[i++] = flags.length; for (const v of flags) b[i++] = v; b[i++] = packs.reduce((s, p) => s + p.faces, 0); for (const p of packs) { b.set(p, i); i += p.length; }
    const k = X.raster(), o = f64(X.output(), k * 4); return Array.from({ length: k }, (_, j) => ({ part: o[j * 4], group: o[j * 4 + 1], back: !!o[j * 4 + 2], sec: !!o[j * 4 + 3] }));
  },
  /** Areas of one color, or with dark, of one shade: { k, a: area, ring }. */
  regions(dark) { const n = X.regions(dark ? 1 : 0), o = new Float64Array(X.memory.buffer, X.output()), out = []; let i = 0; for (let j = 0; j < n; j++) { const k = o[i++], a = o[i++], ring = Array(o[i++]); for (let m = 0; m < ring.length; m++) ring[m] = [o[i++], o[i++]]; out.push({ k, a, ring }); } return out; },
  /** Lines to ink: { k: 1 fold or 2 outline, part, P }. A third number in a point marks a corner. */
  edges(s) { const n = X.edges(), o = new Float64Array(X.memory.buffer, X.output()), out = []; let i = 0; for (let j = 0; j < n; j++) { const k = o[i++], part = o[i++], P = Array(o[i++]); for (let m = 0; m < P.length; m++) { P[m] = o[i + 2] ? [o[i], o[i + 1], 1] : [o[i], o[i + 1]]; i += 3; } out.push({ k, part, P }); } return tidy(out, s); },
  spot: (part, side, S) => X.spot(part, side, S),
  // Fresh views each time: the memory moves when it grows.
  depth: n => new Float32Array(X.memory.buffer, X.depth_ptr(), n), labels: n => new Int32Array(X.memory.buffer, X.label_ptr(), n),
};
/** A surface that folds almost edge on is found in crumbs. Join the ones that follow each other, and drop those left on their own. s: samples per pixel. */
export function tidy(E, s = 2) {
  const cell = 2, key = (x, y) => Math.round(x / cell) * 65536 + Math.round(y / cell), at = new Map(), ends = e => [e.P[0], e.P.at(-1)], far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); for (const e of E) for (const p of ends(e)) { const k = key(...p); at.set(k, (at.get(k) || 0) + 1); }
  const alone = p => { let n = 0; for (const x of [-cell, 0, cell]) for (const y of [-cell, 0, cell]) n += at.get(key(p[0] + x, p[1] + y)) || 0; return n < 2; }, loose = []; // an end that no other line touches
  for (const e of E) if (e.k === 2 && e.P.length > 1 && far(...ends(e)) > 1) for (const i of [0, 1]) if (alone(ends(e)[i])) { const P = i ? e.P : [...e.P].reverse(), p = P.at(-1); let j = P.length - 2; while (j > 0 && far(P[j], p) < 5 * s) j--; const L = far(P[j], p) || 1; loose.push({ e, i, p, d: [(p[0] - P[j][0]) / L, (p[1] - P[j][1]) / L] }); }
  if (!loose.length) return E; const pairs = [], reach = 9 * s; loose.sort((a, b) => a.p[0] - b.p[0]); for (let a = 0; a < loose.length; a++) for (let b = a + 1; b < loose.length && loose[b].p[0] - loose[a].p[0] < reach; b++) { const u = loose[a], v = loose[b], L = far(u.p, v.p); if (u.e === v.e || u.e.part !== v.e.part || L > reach) continue; const w = L < 2 ? null : [(v.p[0] - u.p[0]) / L, (v.p[1] - u.p[1]) / L], along = w ? Math.min(u.d[0] * w[0] + u.d[1] * w[1], -(v.d[0] * w[0] + v.d[1] * w[1])) : -(u.d[0] * v.d[0] + u.d[1] * v.d[1]); if (along > .55) pairs.push([L - along * 4, u, v]); }
  pairs.sort((a, b) => a[0] - b[0]); const used = new Set(), gone = new Set(), root = e => { while (e.to) e = e.to; return e; };
  for (const [, u, v] of pairs) { if (used.has(u) || used.has(v)) continue; const a = root(u.e), b = root(v.e); if (a === b) continue; used.add(u); used.add(v); const A = far(a.P.at(-1), u.p) < 1e-6 ? a.P : [...a.P].reverse(), B = far(b.P[0], v.p) < 1e-6 ? b.P : [...b.P].reverse(); a.P = [...A, ...B]; b.to = a; gone.add(b); }
  const short = new Set(), both = new Set(); for (const l of loose) if (!used.has(l)) { const e = root(l.e); let n = 0; for (let i = 1; i < e.P.length; i++) n += far(e.P[i], e.P[i - 1]); if (n < 14 * s) short.add(e); else both.add(e); }
  // a loose fold a few pixels inside its own outline is that outline drawn twice
  for (const e of both.keys()) if (!gone.has(e)) { let by = 0; const r = 5 * s, O = E.filter(o => o !== e && o.part === e.part && o.k === 2 && !gone.has(o) && !short.has(o)); for (const p of e.P) if (O.some(o => o.P.some((q, i) => { if (!i) return false; const a = o.P[i - 1], x = q[0] - a[0], y = q[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.abs(p[0] - a[0] - t * x) < r && Math.abs(p[1] - a[1] - t * y) < r; }))) by++; if (by > e.P.length * .8) short.add(e); }
  return E.filter(e => !gone.has(e) && !short.has(e));
}
