// Scenes on a timeline. No page needed: a frame is a pure function of (time, what the learner did), so scrubbing, stepping back and film export can't drift.
import { Kit, THEMES, PEN, PEN_DARK, lerp } from './kit.mjs';
import { Camera, camOf, drawWorld, fitWorld } from './space.mjs';
export const smooth = u => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * u * (u * (6 * u - 15) + 10));
export const GAP = 0.35; // seconds of fade between two scenes

/** Typeset math, by LaTeX source. build.mjs fills it in; a page only reads it. */
export const TEX = { table: {}, compile: null };
export const tex = src =>
  (TEX.table[src] ??= TEX.compile
    ? TEX.compile(src)
    : (console.error('LaTeX not built: ' + src), { w: 1, h: 1, b: 1, g: [] }));
export const num = (n, places = 1) => {
  const r = Math.round(n * 10 ** places) / 10 ** places;
  return String(r === 0 ? 0 : r);
};

/** The drawing kit plus math that can change while it plays. */
export class Stage extends Kit {
  constructor(theme) {
    super(theme);
    this.setup({ message: 'stage', theme });
  }
  /** Math pieces side by side on one baseline. A number is set digit by digit, so it may change every frame. */
  row(x, y, items, { size = 26, color = this.c.ink, align = 'left', base } = {}) {
    const bits = items.flatMap(i => {
      const [v, col] = Array.isArray(i) ? i : [i, color];
      return typeof v === 'number' ? [...num(v)].map(ch => [ch, col]) : [[v, col]];
    });
    const m = bits.map(([src]) => tex(src)),
      W = m.reduce((s, q) => s + q.w * size, 0),
      top = base !== undefined ? (base - y) / size : Math.max(...m.map(q => q.b));
    let at = align === 'center' ? x - W / 2 : align === 'right' ? x - W : x;
    const ids = [];
    bits.forEach(([src, col], i) => {
      ids.push(this.math(at, y + (top - m[i].b) * size, src, { size, color: col, center: false, on: [...ids] }));
      at += m[i].w * size;
    }); // on: pieces of one row may touch
    return at;
  }
  wide(src, size) {
    return tex(src).w * size;
  }
  /** Columns of numbers or LaTeX between hand-drawn brackets. x, y is the middle. Each column takes a color, so it matches its arrow. */
  matrix(x, y, columns, { size = 28, colors = [], gap = 62 } = {}) {
    const n = columns.length,
      rows = columns[0].length,
      w = n * gap,
      h = rows * size * 1.55,
      L = x - w / 2,
      T = y - h / 2;
    for (const [e, s] of [
      [L, 1],
      [L + w, -1],
    ])
      this.line(
        [
          [e + 9 * s, T],
          [e, T],
          [e, T + h],
          [e + 9 * s, T + h],
        ],
        { roughness: 0.6 },
      );
    columns.forEach((col, i) =>
      col.forEach((v, j) =>
        this.row(L + gap * (i + 0.5), 0, [v], {
          size,
          color: colors[i],
          align: 'center',
          base: T + (h * (j + 0.5)) / rows + size * 0.34,
        }),
      ),
    );
    return { left: L, right: L + w, top: T, bottom: T + h };
  }
}

const PROPS = { pen: 0, alpha: 1, dim: 1, dx: 0, dy: 0, rot: 0, scale: 1 };
export class Scene {
  constructor(def) {
    this.def = def;
    this.name = def.name;
    this.parts = new Map();
    this.base = { 'cam.x': 480, 'cam.y': 270, 'cam.w': 960 };
    this.tracks = {};
    this.steps = [];
    this.asks = [];
    this.t = 0;
    this.cache = new Map();
    def.build(this);
    this.end();
    for (const k in this.tracks) this.tracks[k].sort((a, b) => a.t0 - b.t0);
    this.stops = [...this.asks.map(a => a.t), ...this.steps.filter(s => !s.quiet).map(s => s.t1 - 0.01)].sort(
      (a, b) => a - b,
    );
    this.dur = this.t + GAP;
  }
  // ---- what is on the stage
  /** Numbers the drawing depends on. s.to animates them, sliders and handles set them. */
  vars(o) {
    for (const k in o) this.base['$' + k] = o[k];
  }
  /** draw(k) for a fixed picture, draw(k, v) for one that follows the vars. Hidden until s.draw or s.show. pivot: the point it turns and scales around. */
  part(name, draw, { pivot = [480, 270] } = {}) {
    if (this.parts.has(name)) throw Error(`Two parts are called "${name}"`);
    this.parts.set(name, { name, draw, pivot, live: draw.length > 1 });
    for (const p in PROPS) this.base[`${name}.${p}`] = PROPS[p];
    return name;
  }

  /** One 3D space with named things in it: things: { name: (w, v) => w.box(…) }. s.draw, show, hide and focus take their names. Returns cam(v), which turns points of space into stage points. */
  world({ things, room = [70, 40, 890, 500], scale, center, yaw = 35, pitch = 24, zoom = 1, states } = {}) {
    if (this.space) throw Error('A scene has one world. Put everything in its things.');
    const W = (this.space = { things, room, scale, center, warn: new Set() });
    this.vars({ yaw, pitch, zoom });
    for (const n in things) this.vars({ ['_p:' + n]: 0, ['_a:' + n]: 0, ['_d:' + n]: 1 });
    const v0 = this.vals(0, {});
    fitWorld(
      new Stage('light'),
      (states || [{}]).map(s => ({ ...v0, ...s })),
      W,
    );
    this.vars({ _cx: W.center[0], _cy: W.center[1], _cz: W.center[2] });
    this.part('world', (k, v) => {
      drawWorld(k, v, W);
    });
    this.track('world.alpha', 1, 0);
    this.track('world.pen', 1, 0);
    return (this.cam = v => new Camera(camOf(v, W)));
  }
  /** Turns the 3D view: { yaw, pitch, zoom, center: [x, y, z] }. */
  look({ center, ...o }, how = {}) {
    this.to({ ...o, ...(center ? { _cx: center[0], _cy: center[1], _cz: center[2] } : {}) }, { dur: 1.6, ...how });
  }
  thing(name) {
    return this.space && name in this.space.things;
  }

  // ---- time
  track(key, to, dur, { delay = 0, ease = smooth } = {}) {
    if (!(key in this.base)) throw Error(`Nothing on this stage is called "${key.replace(/^\$/, '')}"`);
    (this.tracks[key] ??= []).push({ t0: this.t + delay, t1: this.t + delay + dur, to, ease });
  }
  after(dur, o) {
    const end = this.t + (o?.delay || 0) + dur;
    if (this.par) this.par.end = Math.max(this.par.end, end);
    else this.t = end;
  }
  /** Everything started inside fn runs at once. Give one a delay to stagger it. */
  together(fn) {
    const par = (this.par = { end: this.t });
    fn();
    this.par = null;
    this.t = par.end;
  }
  wait(sec) {
    this.after(sec);
  }
  /** One idea on screen, in one short line under the drawing. text may be v => text. It stays long enough to read. */
  say(text) {
    this.end();
    this.steps.push({ t0: this.t, text });
  }
  end(quiet) {
    const s = this.steps.at(-1);
    if (!s || s.t1 !== undefined) return;
    if (!quiet) {
      const words = typeof s.text === 'function' ? s.text(this.vals(this.t, {})) : s.text || '';
      this.t = Math.max(this.t + 0.7, s.t0 + 1.1 + words.split(/\s+/).length * 0.3);
    }
    s.t1 = this.t;
    s.quiet = quiet;
  }

  // ---- motion
  draw(name, { dur = 1, ...o } = {}) {
    if (this.thing(name)) {
      this.track(`$_a:${name}`, 1, 0, o);
      this.track(`$_p:${name}`, 0, 0, o);
      this.track(`$_p:${name}`, 1, dur, { ease: u => u, ...o });
      return this.after(dur, o);
    }
    this.track(name + '.alpha', 1, 0, o);
    this.track(name + '.pen', 0, 0, o);
    this.track(name + '.pen', 1, dur, { ease: u => u, ...o });
    this.after(dur, o);
  }
  show(name, { dur = 0.4, ...o } = {}) {
    if (this.thing(name)) {
      this.track(`$_a:${name}`, 0, 0, o);
      this.track(`$_p:${name}`, 1, 0, o);
      this.track(`$_a:${name}`, 1, dur, o);
      return this.after(dur, o);
    }
    this.track(name + '.alpha', 0, 0, o);
    this.track(name + '.pen', 1, 0, o);
    this.track(name + '.alpha', 1, dur, o);
    this.after(dur, o);
  }
  hide(name, { dur = 0.4, ...o } = {}) {
    if (this.thing(name)) {
      this.track(`$_a:${name}`, 0, dur, o);
      return this.after(dur, o);
    }
    this.track(name + '.alpha', 0, dur, o);
    this.after(dur, o);
  }
  /** dx, dy, rot (degrees) and scale, measured from where the part was drawn. */
  move(name, to, { dur = 0.8, ...o } = {}) {
    for (const p in to) this.track(`${name}.${p}`, to[p], dur, o);
    this.after(dur, o);
  }
  /** Animate vars. to: {x: 3}, or v => value per var to start from what the learner left. */
  to(vars, { dur = 1.2, ...o } = {}) {
    for (const k in vars) this.track('$' + k, vars[k], dur, o);
    this.after(dur, o);
  }
  camera(x, y, w, { dur = 1.2, ...o } = {}) {
    for (const [k, v] of [
      ['x', x],
      ['y', y],
      ['w', w],
    ])
      this.track('cam.' + k, v, dur, o);
    this.after(dur, o);
  }
  focus(...names) {
    for (const n of names) if (!this.parts.has(n) && !this.thing(n)) throw Error(`No part called "${n}"`);
    for (const n of this.parts.keys())
      if (n !== 'world' || !this.space) this.track(n + '.dim', names.includes(n) ? 1 : 0.16, 0.4);
    for (const n in this.space?.things) this.track(`$_d:${n}`, names.includes(n) ? 1 : 0.16, 0.4);
    this.after(0.4);
  }
  unfocus() {
    for (const n of this.parts.keys()) this.track(n + '.dim', 1, 0.4);
    for (const n in this.space?.things) this.track(`$_d:${n}`, 1, 0.4);
    this.after(0.4);
  }
  /** a turns into b. Equal symbols travel to their new place, shapes bend, the rest fades. */
  morph(a, b, { dur = 1.1, ...o } = {}) {
    const name = `${a}>${b}${this.parts.size}`;
    this.part(name, () => {});
    this.parts.get(name).morph = [a, b];
    const end = { ...o, delay: (o.delay || 0) + dur };
    this.track(name + '.alpha', 1, 0, o);
    this.track(name + '.pen', 1, dur, o);
    this.track(name + '.alpha', 0, 0, end);
    this.track(a + '.alpha', 0, 0, o);
    this.track(b + '.alpha', 0, 0, o);
    this.track(b + '.pen', 1, 0, end);
    this.track(b + '.alpha', 1, 0, end);
    this.after(dur, o);
  }

  // ---- the learner's turn
  /** Playing stops here. What the learner does becomes vars from this moment on, plus v[id] for the option they picked. */
  ask(q) {
    this.end(true);
    q.t = this.t;
    this.asks.push(q);
    this.base['$' + q.id] ??= undefined;
    for (const k in this.base) if (k[0] === '$') (this.tracks[k] ??= []).push({ t0: this.t, ask: q.id });
    this.t += 0.02;
  }
  rest() {
    this.end(true);
    this.t += 0.5;
    this.ask({ id: 'rest', kind: 'rest' });
  }

  // ---- reading a moment
  value(key, t, held) {
    let x = this.base[key];
    for (const g of this.tracks[key] || []) {
      if (g.t0 > t + 1e-6) break; // the clock is a sum of scene lengths, so allow for rounding
      if (g.ask) {
        const h = held[g.ask]?.[key.slice(1)];
        if (h !== undefined) x = h;
        continue;
      }
      const to = typeof g.to === 'function' ? g.to(this.vals(g.t0 - 1e-5, held)) : g.to;
      x = t >= g.t1 || typeof x !== 'number' ? to : x + (to - x) * g.ease((t - g.t0) / (g.t1 - g.t0));
    }
    return x;
  }
  vals(t, held) {
    const v = {};
    for (const k in this.base) if (k[0] === '$') v[k.slice(1)] = this.value(k, t, held);
    return v;
  }
  els(part, v, theme) {
    const key = part.name + theme + (part.live ? JSON.stringify(v) : ''),
      old = this.cache.get(part.name + theme);
    if (old?.key === key) return old.els;
    const k = new Stage(theme);
    part.draw(k, v);
    this.cache.set(part.name + theme, { key, els: k.els });
    return k.els;
  }
  /** Everything about one moment: the camera and every part you can see. */
  frame(t, held = {}, theme = 'light', extra) {
    const v = { ...this.vals(t, held), ...extra },
      val = k => this.value(k, t, held),
      w = val('cam.w'),
      fade = Math.min(1, Math.max(0, (this.dur - t) / GAP)),
      parts = [];
    for (const p of this.parts.values()) {
      const at = {};
      for (const q in PROPS) at[q] = val(`${p.name}.${q}`);
      at.alpha *= at.dim * fade;
      if (at.alpha < 0.004 || at.pen <= 0) continue;
      parts.push({
        name: p.name,
        ...at,
        pivot: p.pivot,
        ...(p.morph
          ? {
              from: this.els(this.parts.get(p.morph[0]), v, theme),
              els: this.els(this.parts.get(p.morph[1]), v, theme),
            }
          : { els: this.els(p, v, theme) }),
      });
    }
    return { view: [val('cam.x') - w / 2, val('cam.y') - (w * 9) / 32, w, (w * 9) / 16], parts, v };
  }
}

/** The clock over all scenes. It stops at every question and can't be played past one that isn't answered; scrubbing may go anywhere. */
export class Player {
  constructor(scenes) {
    this.scenes = scenes;
    let t = 0;
    this.starts = scenes.map(s => {
      const a = t;
      t += s.dur;
      return a;
    });
    this.dur = t - GAP;
    const s = scenes.at(-1),
      q = s?.asks.at(-1),
      g = q && q.t + this.starts.at(-1);
    if (g && this.dur - g < 0.1) this.dur = g;
    /* the clock ends on the last question, not a hair past it, where its sliders would be dead */ this.t = 0;
    this.playing = false;
    this.held = scenes.map(() => ({}));
    this.done = scenes.map(() => ({}));
  }
  where(t = this.t) {
    let i = this.starts.findLastIndex(s => t >= s - 1e-9);
    if (i < 0) i = 0;
    return [i, t - this.starts[i]];
  }
  get stops() {
    return (this._stops ??= this.scenes.flatMap((s, i) => s.stops.map(t => t + this.starts[i])));
  }
  /** The question the clock stands on, if any. */
  pending() {
    const [i, t] = this.where(),
      q = this.scenes[i].asks.find(a => Math.abs(a.t - t) < 1e-6);
    return q && { q, i, done: q.kind === 'rest' || !!q.free || !!this.done[i][q.id] };
  }
  play() {
    const p = this.pending();
    if (p && !p.done) return false;
    if (this.t >= this.dur - 1e-6) return false;
    return (this.playing = true);
  }
  pause() {
    this.playing = false;
  }
  tick(dt) {
    if (!this.playing) return;
    const to = Math.min(this.dur, this.t + Math.max(0, dt)); // never back: the first frame after a click can be stamped earlier than the click, and a step back would stop at the same stop again
    let hit = Infinity;
    this.scenes.forEach((s, i) => {
      for (const a of s.asks) {
        const g = a.t + this.starts[i];
        if (g > this.t + 1e-6 && g <= to && g < hit) hit = g;
      }
    });
    if (hit < Infinity) {
      this.t = hit;
      this.playing = false;
    } else {
      this.t = to;
      if (to >= this.dur) this.playing = false;
    }
  }
  seek(t) {
    this.t = Math.max(0, Math.min(this.dur, t));
    this.playing = false;
  }
  step(n) {
    const s = this.stops;
    this.seek(n > 0 ? (s.find(x => x > this.t + 1e-6) ?? this.dur) : (s.findLast(x => x < this.t - 1e-6) ?? 0));
  }
  /** What the learner set or picked at the question they are on. */
  hold(vars, done) {
    const p = this.pending();
    if (!p) return;
    this.held[p.i] = { ...this.held[p.i], [p.q.id]: { ...this.held[p.i][p.q.id], ...vars } };
    if (done) this.done[p.i][p.q.id] = true;
  }
  /** still: Reduce Motion. The clock runs the same, but the picture only ever shows finished steps. */
  frame(theme, extra, still) {
    const [i, t] = this.where();
    return this.scenes[i].frame(
      still ? (this.scenes[i].stops.find(s => s >= t - 1e-6) ?? t) : t,
      this.held[i],
      theme,
      extra,
    );
  }
}
export { THEMES, PEN, PEN_DARK, lerp };
