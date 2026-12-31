// The scroll world. Where you are on the page is one number, T. Everything on the paper is worked out from T, so scrolling back undoes it exactly.
import DRAWINGS from './drawings.mjs';
import { VARS, REACH } from 'drawings:vars';
const $ = s => document.querySelector(s),
  { min, max, abs, exp, sign, round, floor, hypot, PI, sin, cos, log } = Math,
  clamp = (u, a = 0, b = 1) => max(a, min(b, u)),
  smooth = u => u * u * (3 - 2 * u),
  lerp = (a, b, u) => a + (b - a) * u;
const CELL = [1200, 900],
  NAMES = ['1  Fan', '2  Compressor', '3  Combustor', '4  First turbine', '5  Last turbines', '6  Nozzle'];

// ---- the sheet: the jet engine in the middle, the others around it, in the order the camera visits them
const wideRing = [
    [3, 0],
    [3, 1],
    [3, 2],
    [2, 2],
    [1, 2],
    [0, 2],
    [0, 1],
    [0, 0],
  ],
  tallRing = [
    [1, 1],
    [1, 0],
    [0, 0],
    [0, 1],
    [0, 4],
    [0, 5],
    [1, 5],
    [1, 4],
  ];
const jet = { name: 'jet-engine', reach: REACH.apart, yaw: 0, pitch: 0, vy: 0, vp: 0 },
  stops = DRAWINGS.map(d => ({
    ...d,
    reach: REACH[d.name],
    sweep: d.yaw,
    play:
      d.play ||
      Object.fromEntries(
        Object.entries(VARS[d.name] || {})
          .slice(0, 1)
          .map(([k, o]) => [k, [o.min, o.max]]),
      ),
    yaw: 0,
    pitch: 0,
    vy: 0,
    vp: 0,
  })),
  all = [jet, ...stops];
let W,
  H,
  D /* canvas dots per page dot right now */,
  sharp /* and at rest */,
  tall,
  pitch /* where the words on the first screen end */,
  sheet,
  sections,
  colors,
  theme;
function layout() {
  W = innerWidth;
  H = innerHeight;
  D = sharp = min(2, devicePixelRatio || 1);
  size();
  tall = W < 820 || W < H;
  pitch = $('.pitch').offsetTop + $('.pitch').offsetHeight;
  CELL[0] = tall ? clamp((W / (H - 126)) * 2700, 1200, 2100) : 1200;
  /* a phone's sheet is as wide as the phone */ const [cw, ch] = CELL,
    ring = tall ? tallRing : wideRing,
    put = (s, x, y, n) => {
      const [a, b, c, d] = s.reach,
        k = min((cw * n - 170) / (c - a), (ch * n - 220) / (d - b)),
        cx = (x + n / 2) * cw,
        cy = (y + n / 2) * ch - 25;
      Object.assign(s, {
        x: x * cw,
        y: y * ch,
        n,
        k,
        cx,
        cy,
        left: cx - ((a + c) / 2) * k,
        top: cy - ((b + d) / 2) * k,
      });
    };
  put(jet, tall ? 0 : 1, tall ? 2 : 0, 2);
  stops.forEach((s, i) => {
    const extra = floor(i / 8),
      [x, y] = ring[i % 8];
    put(s, x, y + extra * (tall ? 6 : 3), 1);
  });
  const x1 = max(...all.map(s => s.x + cw * s.n)),
    y1 = max(...all.map(s => s.y + ch * s.n));
  sheet = { cx: x1 / 2, cy: y1 / 2, w: x1, h: y1 };
  sections = [...document.querySelectorAll('.world > section')].map((el, i) => ({
    el,
    id: el.id,
    i,
    top: el.offsetTop,
    h: el.offsetHeight,
    say: el.querySelector('.say'),
  }));
  for (const s of sections) at[s.id] = s.i;
  end = sections.at(-1).top + sections.at(-1).h;
  shots = camera();
  for (const s of all) s.small = null;
}
const size = () => {
  canvas.width = round(canvas.clientWidth * D);
  canvas.height = round(canvas.clientHeight * D);
  drawn = '';
};
const canvas = $('canvas'),
  at = {};
let drawn = '' /* what is on the canvas now */,
  ctx = canvas.getContext('2d'),
  end = 0,
  shots;
/** Scroll position to T: 3.5 is halfway through section 3. A section starts when its top is 45% up the screen. */
const timeAt = y => {
  const n = sections.length;
  for (let i = n - 1; i > 0; i--) {
    const a = sections[i].top - 0.45 * H;
    if (y >= a) return i + clamp((y - a) / (sections[i].h - (i === n - 1 ? 0.55 * H : 0)), 0, 0.9999);
  }
  return clamp(y / (sections[1].top - 0.45 * H), 0, 0.9999);
};
/** A value that eases from key to key: [T, value]. */
const track = keys => T => {
  let i = 0;
  while (i < keys.length && keys[i][0] <= T) i++;
  if (!i) return keys[0][1];
  if (i === keys.length) return keys[i - 1][1];
  const [a, b] = [keys[i - 1], keys[i]];
  return lerp(a[1], b[1], smooth((T - a[0]) / (b[0] - a[0])));
};
let J;
function script() {
  const k = (id, u) => at[id] + u;
  J = {
    draw: track([
      [0.5, 1],
      [0.96, 0],
      [k('sketch', 0.05), 0],
      [k('sketch', 0.8), 1],
    ]), // finished on the first screen, taken back for the wall of words, then drawn by the reader
    yaw: track([
      [k('why', 0.5), 378],
      [k('why', 0.51), 34],
      [k('turn', 0.02), 34],
      [k('turn', 0.95), 360],
      [k('apart', 0.2), 360],
      [k('names', 0.1), 370],
      [k('names', 0.95), 380],
      [k('together', 0.7), 360],
      [k('color', 0.9), 360],
      [k('learn', 1), 378],
    ]),
    pitch: track([
      [k('turn', 0.1), 0],
      [k('turn', 0.5), 12],
      [k('turn', 0.95), 0],
    ]),
    cut: track([
      [k('why', 0.5), 0],
      [k('why', 0.51), 105],
      [k('cut', 0.12), 105],
      [k('cut', 0.85), 0],
    ]),
    open: track([
      [k('why', 0.5), 100],
      [k('why', 0.51), 0],
      [k('apart', 0.1), 0],
      [k('apart', 0.9), 100],
      [k('together', 0.05), 100],
      [k('together', 0.7), 0],
      [k('color', 0.9), 0],
      [k('learn', 0.16), 100],
    ]),
    names: track([
      [k('names', 0.06), 0],
      [k('names', 0.16), 1],
      [k('names', 0.22), 1],
      [k('names', 0.31), 2],
      [k('names', 0.36), 2],
      [k('names', 0.45), 3],
      [k('names', 0.5), 3],
      [k('names', 0.59), 4],
      [k('names', 0.64), 4],
      [k('names', 0.73), 5],
      [k('names', 0.78), 5],
      [k('names', 0.87), 6],
    ]),
    away: track([
      [k('together', 0.02), 1],
      [k('together', 0.2), 0],
    ]),
    line: track([
      [k('sketch', 0.5), 1],
      [k('sketch', 0.85), 0],
      [k('apart', 0.2), 0],
      [k('apart', 0.7), 1],
      [k('together', 0.2), 1],
      [k('together', 0.7), 0],
      [k('color', 0.92), 0],
      [k('learn', 0.14), 1],
    ]),
    green: track([
      [k('color', 0.4), 0],
      [k('color', 0.64), 1], // and it stays: a change you asked for doesn't undo itself
    ]),
  };
}
/** Part of the screen a drawing should fill: [x, y, w, h]. */
const room = kind =>
  tall
    ? {
        first: [0.04 * W, pitch + 14, 0.92 * W, max(150, H - pitch - 40)],
        main: [0.04 * W, 66, 0.92 * W, 0.6 * H - 120],
        stop: [0.05 * W, 72, 0.9 * W, 0.6 * H - 84],
        learn: [0.04 * W, 60, 0.92 * W, 0.48 * H - 120],
        sheet: [0, 116, W, H - 126],
      }[kind]
    : {
        first: [0.45 * W, 96, 0.53 * W, H - 150],
        main: [0.31 * W, 76, 0.66 * W, H - 190],
        stop: [0.33 * W, 84, 0.62 * W, H - 144],
        learn: [0.31 * W, 76, 0.66 * W, H - 190],
        sheet: [0.02 * W, 118, 0.96 * W, H - 128],
      }[kind];
/** The camera that fits a box of the sheet into that part of the screen. */
const area = (s, [a, b, c, d]) => ({
  cx: s.left + ((a + c) / 2) * s.k,
  cy: s.top + ((b + d) / 2) * s.k,
  w: (c - a) * s.k,
  h: (d - b) * s.k,
});
const aim = ({ w, h, ...b }, kind, k = 1) => {
  const [x, y, rw, rh] = room(kind),
    z = k * min(rw / w, rh / h);
  return [b.cx - (x + rw / 2 - W / 2) / z, b.cy - (y + rh / 2 - H / 2) / z, log(z)];
};
function camera() {
  const J = (kind, reach, k) => aim(area(jet, REACH[reach]), kind, k),
    K = (id, u, shot) => [at[id] + u, shot],
    shut = J('main', 'shut', 0.92),
    round = J('main', 'turn', 1.04),
    apart = J('main', 'apart', tall ? 0.98 : 0.94),
    first = J('first', 'apart', 1),
    learn = J('learn', 'apart', 0.94);
  return [
    [0, first],
    K('why', 0.3, first),
    K('sketch', 0.2, shut),
    K('turn', 0.02, shut),
    K('turn', 0.3, round),
    K('turn', 0.7, round),
    K('turn', 0.95, shut),
    K('apart', 0.1, shut),
    K('apart', 0.9, apart),
    K('together', 0.05, apart),
    K('together', 0.7, shut),
    K('color', 0.9, shut),
    K('learn', 0.16, learn),
    K('learn', 0.9, learn),
    K('sheet', 0.32, aim(sheet, 'sheet')),
  ];
}
/** The camera flies rather than slides: it lifts off the paper between two drawings. */
function look(T) {
  let i = 0;
  while (i < shots.length && shots[i][0] <= T) i++;
  const a = shots[max(0, i - 1)],
    b = shots[min(shots.length - 1, i)];
  if (a === b) return { x: a[1][0], y: a[1][1], z: exp(a[1][2]) };
  const u = smooth((T - a[0]) / (b[0] - a[0])),
    [p, q] = [a[1], b[1]],
    far = (hypot(q[0] - p[0], q[1] - p[1]) * exp(min(p[2], q[2]))) / max(W, H);
  return {
    x: lerp(p[0], q[0], u),
    y: lerp(p[1], q[1], u),
    z: exp(lerp(p[2], q[2], u) - min(0.55, far * 0.3) * sin(PI * u)),
  };
}

// ---- frames: pen strokes for one pose, worked out by the engine on other threads and kept
const frames = new Map(),
  busy = new Map(),
  workers = [],
  most = navigator.deviceMemory <= 4 ? 240 : 520; // frames to keep. A frame is about 250 KB
let ms = 30,
  failed = 0,
  dead = false,
  asked = 0,
  shows = 0,
  views = 0;
const step = (v, q) => round(v / q) * q,
  turnOf = a => ((a % 360) + 360) % 360;
/** What a drawing looks like at T, plus what the reader's hand added. Rounded, so nearby moments share a frame. */
function pose(s, T, hand = true) {
  const mine = hand && (s.yaw || s.pitch),
    live = mine && (s.held || s.vy || s.vp), // on the move: lighter drawings, so they keep up with the hand
    fine = live ? 1 : mine ? 0.5 : s === jet ? 1.5 : 0.1;
  let p;
  if (s === jet)
    p = {
      yaw: J.yaw(T),
      pitch: J.pitch(T),
      cut: step(J.cut(T), 1.5),
      v: { open: step(T < 1 ? J.open(T) * parting() : J.open(T), 1) },
    };
  else
    p = {
      yaw: lerp(...s.sweep, 0.55),
      pitch: 0,
      v: Object.fromEntries(Object.entries(s.play).map(([k, [a, b]]) => [k, lerp(a, b, smooth(0.56))])),
    };
  if (mine) {
    p.yaw += s.yaw;
    p.pitch += s.pitch;
  }
  p.yaw = turnOf(step(p.yaw, fine));
  p.pitch = step(clamp(p.pitch, -70, 70), fine);
  if (live) p.fast = true;
  return p;
}
const keyOf = (s, p) =>
  `${theme} ${s.name} ${p.yaw} ${p.pitch} ${p.cut ?? ''} ${Object.values(p.v)} ${p.tint ? 1 : ''}${p.fast ? 'f' : ''}`;
const keep = () => (tall ? min(300, most) : most);
const have = key => {
  const f = frames.get(key);
  if (f) {
    frames.delete(key);
    frames.set(key, f);
  }
  return f;
}; // the newest go last, so the oldest are dropped
function want(list) {
  if (document.hidden) return;
  // give every free worker the first thing nobody has done
  for (const w of workers)
    if (!w.job) {
      const job = list.find(([s, p, k]) => !frames.has(k) && !busy.has(k));
      if (!job) return;
      const [s, p, key] = job;
      w.job = key;
      w.of = [s, !!p.tint, ++asked];
      busy.set(key, w);
      w.postMessage({ id: key, name: s.name, pose: p, theme, fast: p.fast });
      // the second wait is for a computer that just woke up: its answers come after the timers
      w.late = setTimeout(() => {
        w.late = setTimeout(lose, 2000, w);
      }, 15000);
    }
}
/** A worker that crashed or went silent is replaced. After three failures in a row the page stops trying. */
function lose(w) {
  if (dead || !workers.includes(w)) return;
  clearTimeout(w.late);
  w.terminate();
  busy.delete(w.job);
  workers.splice(workers.indexOf(w), 1);
  if (++failed > 2) return plain();
  hire(1);
  wake();
}
/** No drawing is possible here: show the words with the finished pictures, like without scripts. */
function plain() {
  if (dead) return;
  dead = true;
  for (const w of workers) {
    clearTimeout(w.late);
    w.terminate();
  }
  document.documentElement.className = '';
  for (const s of sections) {
    s.say?.removeAttribute('style');
    s.type?.(2);
    s.chat?.(1);
  }
  typers[0](2);
  $('.pins').removeAttribute('style');
}
let code;
function hire(n) {
  const src = (code ??= URL.createObjectURL(new Blob([`(${window.DRAW})()`], { type: 'text/javascript' })));
  for (let i = 0; i < n; i++) {
    const w = new Worker(src);
    w.onerror = () => lose(w);
    w.onmessage = ({ data }) => {
      clearTimeout(w.late);
      w.job = null;
      busy.delete(data.id);
      ms = lerp(ms, data.ms, 0.1);
      $('#views').textContent = ++views;
      frames.set(data.id, data.frame); // an empty one too, so that it isn't asked for again and again
      if (!data.frame && ++failed > 2) return plain();
      if (data.frame) {
        failed = 0;
        // the hand has moved on by now, but this is still the newest view there is
        const [s, tint, n] = w.of;
        if ((s.held || s.vy || s.vp) && !tint && n > (s.newest || 0)) {
          s.last = data.frame;
          s.newest = n;
        }
        if (frames.size > keep()) frames.delete(frames.keys().next().value);
      }
      if (!asleep || todo.some(([, , k]) => k === data.id)) wake();
      else want([...todo, ...ahead(timeAt(y), dir)]); // what is on screen first: with one busy worker it may not have been asked for yet
    };
    workers.push(w);
  }
}

// ---- drawing strokes
const trace = (g, ops, a, b) => {
  for (let i = a; i < b;) {
    const c = ops[i];
    if (c === 0) {
      g.moveTo(ops[i + 1], ops[i + 2]);
      i += 3;
    } else if (c === 1) {
      g.lineTo(ops[i + 1], ops[i + 2]);
      i += 3;
    } else {
      g.bezierCurveTo(ops[i + 1], ops[i + 2], ops[i + 3], ops[i + 4], ops[i + 5], ops[i + 6]);
      i += 7;
    }
  }
};
/** When each stroke is drawn. The pen goes part by part from front to back: lines, then hatching, then color. */
function order(f) {
  return (f.when ??= (() => {
    const mid = {};
    for (const [, , , , , part, , x] of f.items) (mid[part] ??= []).push(x);
    for (const p in mid) mid[p] = mid[p].reduce((a, b) => a + b) / mid[p].length;
    const when = Array(f.items.length);
    for (const [kind, from, span] of [
      [2, 0, 0.7],
      [1, 0.42, 0.4],
      [0, 0.62, 0.38],
    ]) {
      const L = f.items
          .map((e, i) => [e, i])
          .filter(([e]) => e[0] === kind)
          .sort(([a], [b]) => (a[5] === '' ? -1e9 : mid[a[5]]) - (b[5] === '' ? -1e9 : mid[b[5]]) || a[7] - b[7]),
        len = e => 24 + min(e[6], 700),
        sum = L.reduce((t, [e]) => t + len(e), 0) || 1;
      let t = 0;
      for (const [e, i] of L) {
        const w = len(e) / sum;
        when[i] = [from + span * t * 0.94, from + span * min(1, (t + w) * 0.94 + 0.06)];
        t += w;
      }
    }
    return when;
  })());
}
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)),
  blend = (a, b, u) => {
    const p = rgb(a),
      q = rgb(b);
    return `rgb(${p.map((v, i) => round(lerp(v, q[i], u))).join()})`;
  };
/** u: how much is drawn. to, g: the same view in other colors, and how far they have spread. show(part): how strong a part is. Returns where the pen is. */
function draw(g, f, { u = 1, to, g: spread = 0, show, line = 1, seen = 1 } = {}) {
  const when = u < 1 && order(f),
    n = f.items.length;
  let pen = null,
    last = -1;
  g.lineCap = g.lineJoin = 'round';
  if (to && to.items.length !== n) to = null;
  for (let i = 0; i < n; i++) {
    const e = f.items[i],
      [kind, color, width, a, b, part, len, x, dash, alpha] = e;
    let k = 1;
    if (when) {
      const [p, q] = when[i];
      k = clamp((u - p) / (q - p));
      if (k <= 0) continue;
    }
    let c = color;
    if (to && to.items[i][1] !== color)
      c = blend(color, to.items[i][1], smooth(clamp(spread * 2.2 - (((i * 37) % 64) / 64) * 1.2)));
    const s = dash && !part ? line : show ? show(part) : 1;
    if (!s) continue;
    g.globalAlpha = alpha * s * seen * (kind === 0 ? k : 1);
    g.beginPath();
    trace(g, f.ops, a, b);
    if (kind === 0) {
      g.fillStyle = c;
      g.fill();
    } else {
      g.strokeStyle = c;
      g.lineWidth = width;
      if (k < 1 && dash) {
        const n = b - a > 6 ? b - 3 : a + 3,
          x0 = f.ops[a + 1],
          x1 = f.ops[n + 1];
        g.save();
        g.clip(strip(x0, x1, k));
        g.setLineDash(dash);
        g.stroke();
        g.restore();
        if (when[i][0] > last) {
          last = when[i][0];
          pen = [lerp(x0, x1, k), lerp(f.ops[a + 2], f.ops[n + 2], k)];
        }
        continue;
      }
      if (k < 1) {
        const L = kind === 1 ? len * 0.55 : len * 0.52;
        g.setLineDash([L * k, len * 2]);
      } else g.setLineDash(dash || []);
      g.stroke();
      if (k < 1 && kind === 2 && when[i][0] > last) {
        last = when[i][0];
        pen = tip(f.ops, a, b, k);
      }
    }
  }
  g.setLineDash([]);
  for (const t of f.words) {
    g.globalAlpha = u >= 1 ? 1 : clamp(u * 6 - 5);
    g.globalAlpha *= seen;
    g.fillStyle = t.color;
    g.font = `${t.size}px Excalifont`;
    g.textAlign = t.align;
    g.textBaseline = 'alphabetic';
    t.text.split('\n').forEach((l, i) => g.fillText(l, t.x, t.y + t.size * (0.881 + 1.25 * i)));
  }
  g.globalAlpha = 1;
  return pen;
}
const strip = (a, b, k) => {
  const p = new Path2D();
  p.rect(min(a, lerp(a, b, k)), -1e4, abs(b - a) * k, 2e4);
  return p;
};
const tip = (ops, a, b, k) => {
  const P = [];
  for (let i = a; i < b;) {
    const c = ops[i];
    P.push(c === 2 ? [ops[i + 5], ops[i + 6]] : [ops[i + 1], ops[i + 2]]);
    i += c === 2 ? 7 : 3;
  }
  const half = P.slice(0, max(2, P.length >> 1)),
    q = k * (half.length - 1),
    i = min(half.length - 2, floor(q));
  return [0, 1].map(j => lerp(half[max(0, i)][j], half[i + 1][j], q - i));
};
function paper(cam) {
  const g = ctx,
    z = cam.z,
    x0 = cam.x - W / 2 / z,
    y0 = cam.y - H / 2 / z,
    h = canvas.height / D;
  g.fillStyle = colors.paper;
  g.fillRect(0, 0, W, h);
  g.lineWidth = 1;
  g.strokeStyle = colors.rule; // finer lines fade as you rise
  for (const [gap, fade] of [
    [50, clamp((z * 50 - 14) / 20)],
    [250, 1],
  ])
    if (fade > 0) {
      g.globalAlpha = fade * (gap === 50 ? 0.8 : 1);
      g.beginPath();
      for (let x = floor(x0 / gap) * gap; (x - x0) * z < W; x += gap) {
        const X = round((x - x0) * z) + 0.5;
        g.moveTo(X, 0);
        g.lineTo(X, h);
      }
      for (let y = floor(y0 / gap) * gap; (y - y0) * z < h; y += gap) {
        const Y = round((y - y0) * z) + 0.5;
        g.moveTo(0, Y);
        g.lineTo(W, Y);
      }
      g.stroke();
    }
  g.globalAlpha = 1;
}

// ---- words that name parts. Each keeps a leader line to its part
const slots = {};
/** L: { key, text, note, at: page point, u: how much is written, color }. Laid out in rows above and below the drawing, in the order of their parts, so no two leaders cross. */
function names(L, [x, y, w, h], T) {
  const g = ctx,
    size = tall ? 17 : clamp(W / 72, 16, 23),
    small = size * 0.82,
    one = tall;
  g.textBaseline = 'alphabetic';
  g.lineCap = 'round';
  for (const l of L) {
    g.font = `${size}px Excalifont`;
    l.w = g.measureText(l.text).width;
    g.font = `${small}px Excalifont`;
    if (l.note) l.w = max(l.w, g.measureText(l.note).width);
  }
  const row = [...L].sort((a, b) => a.at[0] - b.at[0]),
    gap = size * 1.1,
    up = row.filter(l => l.up),
    down = row.filter(l => !l.up);
  for (const R of one ? L.map(l => [l]) : [up, down]) {
    let sum = R.reduce((s, l) => s + l.w + gap, -gap),
      k = 0;
    if (sum > w) for (const l of R) l.low = k++ % 2;
    /* two rows when one is too short */ const rows = sum > w ? [R.filter(l => !l.low), R.filter(l => l.low)] : [R];
    for (const Q of rows) {
      // pushed apart from the left, then from the right: halfway between is fair to both
      const at = l => clamp(l.at[0] - l.w / 2, x, x + w - l.w);
      let from = x,
        to = x + w;
      for (const l of Q) {
        l.x = max(from, at(l));
        from = l.x + l.w + gap;
      }
      for (const l of [...Q].reverse()) {
        const r = min(to - l.w, at(l));
        to = r - gap;
        l.x = (l.x + r) / 2;
      }
      const over = max(0, ...Q.map(l => l.x + l.w - x - w));
      for (const l of Q) l.x -= over;
    }
  }
  for (const l of L) {
    const s = (slots[l.key] ??= { x: l.x });
    s.x = l.u < 0.05 || abs(s.x - l.x) < 0.4 ? l.x : lerp(s.x, l.x, 0.25);
    if (s.x !== l.x) again = true;
    if (l.u <= 0.01) continue;
    const X = s.x,
      top = l.up ? y - 20 : y + h + 20 + (l.low ? size * 2.8 : 0),
      a = [X + l.w / 2, l.up ? top + size * (l.note ? 2.45 : 1.35) : top - 5],
      u = clamp(l.u * 2),
      v = clamp(l.u * 2 - 0.7),
      p = [lerp(l.at[0], a[0], u), lerp(l.at[1], a[1], u)];
    g.globalAlpha = l.alpha ?? 1;
    g.strokeStyle = g.fillStyle = l.color;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(...l.at);
    g.lineTo(...p);
    g.stroke();
    g.beginPath();
    g.arc(...l.at, 4 * min(1, l.u * 4), 0, 7);
    g.fill();
    if (v <= 0) continue;
    g.save();
    g.beginPath();
    g.rect(X - 8, top - 8, (l.w + 16) * v, size * 3.4);
    g.clip();
    g.textAlign = 'center';
    g.lineJoin = 'round';
    const put = (t, q, base, c) => {
      g.font = `${q}px Excalifont`;
      g.lineWidth = 6;
      g.strokeStyle = colors.paper;
      g.strokeText(t, X + l.w / 2, base);
      g.fillStyle = c;
      g.fillText(t, X + l.w / 2, base);
    };
    put(l.text, size, top + size * 0.95, l.color);
    if (l.note) put(l.note, small, top + size * 2.05, colors.soft);
    if (l.strike) {
      g.strokeStyle = colors.pen;
      g.lineWidth = 2.5;
      g.beginPath();
      g.moveTo(X - 3, top + size * 0.66);
      g.lineTo(X - 3 + (l.w + 6) * l.strike, top + size * 0.56);
      g.stroke();
    }
    g.restore();
  }
  g.globalAlpha = 1;
}

// ---- one picture
let y = 0,
  shown = 0,
  asleep = true,
  again = false,
  was = 0,
  born = 0,
  picked = null,
  dim = 0,
  cam,
  lookedAt = [];
const gone = s => !s || s.cx === undefined;
/** The frame for this moment, or the closest one that is ready. */
function frameFor(s, T, tint) {
  const p = pose(s, T);
  if (tint) p.tint = { fan: 'green' };
  const key = keyOf(s, p),
    f = have(key);
  todo.push([s, p, key]);
  const last = tint ? 'lastTint' : 'last';
  if (f) {
    s[last] = f;
    s.key = key;
    return f;
  }
  if (tint && J.green(T) < 1) return null; // halfway, the two frames have to match
  if (!s.yaw && !s.pitch)
    for (let i = 1; i < 26; i++)
      for (const d of [1, -1]) {
        const p = pose(s, T + d * i * 0.012);
        if (tint) p.tint = { fan: 'green' };
        const q = have(keyOf(s, p));
        if (q) return (s[last] = q);
      }
  return s[last];
}
let todo = [];
function ahead(T, dir) {
  // coarse first, then the frames between: something is ready even when the reader is fast
  const out = [],
    add = (s, t, tint) => {
      const p = pose(s, t, false);
      if (tint) p.tint = { fan: 'green' };
      out.push([s, p, keyOf(s, p)]);
    },
    visit = t => {
      const i = floor(t);
      if (i < 0 || i >= sections.length) return;
      const id = sections[i].id;
      if (id === 'sheet') for (const s of stops) add(s, t);
      else {
        add(jet, t);
        if (J.green(t) > 0) add(jet, t, true);
      }
    };
  if (T < 1 && parting() < 1)
    for (let a = 4; a <= 100; a += 4) {
      const p = { ...pose(jet, 0, false), v: { open: a } };
      out.push([jet, p, keyOf(jet, p)]);
    }
  for (const hop of [16, 4, 1])
    for (let k = 1; k * hop <= 128; k++) {
      if (hop < 16 && k % 4 === 0) continue;
      visit(T + dir * k * hop * 0.012);
      if (k < 8) visit(T - dir * k * hop * 0.012);
    }
  return out.slice(0, keep() * 0.7); // never more than fits, or it would draw for ever
}
/** The others stay off the paper until the whole sheet comes into view. */
const near = (s, T) => (s === jet ? 1 : clamp((T - at.sheet) * 5));
const strong = part => {
  if (picked !== 'low turbine') return 1;
  return /^(fan|low)/.test(part) ? 1 : 1 - 0.82 * dim;
};
/** How far a frame's ink reaches: left, right, bottom. */
const spanOf = f =>
  (f.span ??= (() => {
    const { ops } = f;
    let [l, r, b] = [1e9, -1e9, -1e9];
    for (let i = 0; i < ops.length;) {
      const n = ops[i] < 2 ? 3 : 7,
        x = ops[i + n - 2],
        y = ops[i + n - 1];
      if (x < l) l = x;
      if (x > r) r = x;
      if (y > b) b = y;
      i += n;
    }
    return [l, r, b];
  })());
let made = 0;
const num = f => (f.num ??= ++made);
/** The arrow that says it turns. It goes at the first touch. */
let touched = false;
function grab(T, x, y) {
  const e = $('#grab');
  e.classList.toggle('on', !touched && T > at.you + 0.12 && T < at.you + 0.95);
  e.style.transform = `translate(${x.toFixed(1)}px,${min(y, H - 84).toFixed(1)}px) translateX(-50%)`;
}
function paint(T) {
  const settled = !again;
  todo = [];
  again = false;
  cam = look(T);
  const g = ctx,
    { x, y, z } = cam;
  const page = (s, [a, b]) => [(s.left + a * s.k - x) * z + W / 2, (s.top + b * s.k - y) * z + H / 2],
    far = T > at.sheet;
  let pen = null;
  const pics = [];
  lookedAt = [];
  for (const s of all) {
    const R = s.reach,
      [l, t] = page(s, [R[0] - 60, R[1] - 60]),
      [r, b] = page(s, [R[2] + 60, R[3] + 60]);
    if (r < 0 || b < 0 || l > W || t > canvas.height / D) continue;
    const home = s === jet;
    const u = home ? J.draw(T) * intro() : 1;
    const seen = near(s, T);
    if (u <= 0 || !seen) continue;
    const when = home ? min(T, at.learn + 0.999) : T,
      tinted = home && J.green(T) > 0;
    const full = tinted && frameFor(s, when, true),
      f = (J.green(T) >= 1 && full) || frameFor(s, when);
    if (!f) continue;
    lookedAt.push([s, f]);
    if (s.shown !== f) {
      s.shown = f;
      shows++;
    }
    if (home) {
      const [p, q, w] = spanOf(f);
      grab(T, page(s, [(p + q) / 2, 0])[0], page(s, [0, w])[1] + 22);
    }
    pics.push([s, f, full, u, seen]);
  }
  // the same picture as before is already there: a hand moves more often than a new view is ready
  const now = [
    theme,
    D,
    x,
    y,
    z,
    ...[J.green, J.line, J.names, J.away].map(f => f(T)),
    picked,
    dim,
    ...[at.learn, at.sheet, at.sheet + 0.1, at.sheet + 0.3].map(t => T > t),
    ...pics.flatMap(([s, f, full, u, seen]) => [s.name, num(f), full && num(full), u, seen, !s.yaw && !s.pitch]),
  ].join();
  painted = !(settled && !again && now === drawn);
  if (!painted) return;
  drawn = now;
  g.setTransform(D, 0, 0, D, 0, 0);
  paper(cam);
  for (const [s, f, full, u, seen] of pics) {
    const R = s.reach,
      home = s === jet;
    g.setTransform(D, 0, 0, D, 0, 0);
    if (far && !home && T > at.sheet + 0.3 && !s.yaw && !s.pitch) {
      // from high up, a small copy will do
      const q = exp(shots.at(-1)[1][2]) * s.k * sharp,
        m = 40;
      if (s.small?.of !== f) {
        const c = document.createElement('canvas');
        c.width = (R[2] - R[0] + 2 * m) * q;
        c.height = (R[3] - R[1] + 2 * m) * q;
        const h = c.getContext('2d');
        h.setTransform(q, 0, 0, q, (m - R[0]) * q, (m - R[1]) * q);
        draw(h, f);
        s.small = { of: f, c };
      }
      const [a, b] = page(s, [R[0] - m, R[1] - m]);
      g.drawImage(s.small.c, a, b, (R[2] - R[0] + 2 * m) * z * s.k, (R[3] - R[1] + 2 * m) * z * s.k);
      continue;
    }
    const [a, c] = page(s, [0, 0]),
      q = z * s.k * D;
    g.setTransform(q, 0, 0, q, a * D, c * D);
    const p = draw(g, f, {
      u,
      to: full,
      g: J.green(T),
      line: home ? J.line(T) : 1,
      seen,
      show: home && T >= at.learn && T < at.sheet + 0.3 ? strong : null,
    });
    if (p) pen = page(s, p);
    g.setTransform(D, 0, 0, D, 0, 0);
    if (home) labels(T, f, q => page(s, q));
  }
  g.setTransform(D, 0, 0, D, 0, 0);
  if (pen) nib(pen);
  if (far)
    for (const s of all) {
      const [a, b] = [(s.cx - x) * z + W / 2, (s.cy + s.n * (CELL[1] / 2 - 95) - y) * z + H / 2];
      s.pin.style.transform = `translate(${a.toFixed(1)}px,${b.toFixed(1)}px) translateX(-50%)`;
    }
}
/** The caret leaves the question and becomes the pen. */
function nib([a, b]) {
  const u = smooth(clamp((performance.now() - born - 650) / 500));
  if (u < 1) {
    const c = $('#hero .typed')?.getBoundingClientRect();
    again = true;
    if (!c) return;
    a = lerp(caret[0], a, u);
    b = lerp(caret[1], b, u);
  }
  const g = ctx;
  g.strokeStyle = colors.pen;
  g.lineWidth = 4.5;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(a, b);
  g.lineTo(a + lerp(0, 9, u), b - lerp(26, 20, u));
  g.stroke();
}
const intro = () => {
  const u = clamp((performance.now() - born - 1050) / 1900);
  if (u < 1) again = true;
  return y > 8 ? 1 : max(0.001, smooth(u));
};
let caret = [0, 0];
/** On the first screen the engine is drawn whole, then its parts slide out. */
const parting = () => (live ? smooth(clamp((performance.now() - born - 2700) / 2400)) : 1);
function labels(T, f, page) {
  const of = n => f.names.find(q => q.text === n && q.at),
    main = room(tall ? 'main' : 'main'),
    n = J.names(T),
    away = J.away(T);
  if (n > 0 && away > 0)
    names(
      NAMES.map((t, i) => {
        const q = of(t);
        if (!q) return null;
        const u = clamp(n - i),
          old = tall ? clamp((n - i - 1) * 3) : 0;
        return {
          key: t,
          text: t.replace(/\s+/, ' '),
          note: q.note,
          at: page(q.at),
          u: min(u, away),
          alpha: 1 - old,
          color: q.color,
        };
      }).filter(q => q && q.alpha > 0),
      main,
      T,
    );
  if (picked && (!tall || H > 780) && T > at.learn && T < at.sheet + 0.1) {
    const show =
      picked === 'low turbine'
        ? [
            ['5  Last turbines', 'spin'],
            ['Inner shaft', 'carries it forward'],
            ['1  Fan', 'turns'],
          ]
        : [
            [
              {
                compressor: '2  Compressor',
                combustor: '3  Combustor',
                'high turbine': '4  First turbine',
                nozzle: '6  Nozzle',
                fan: '1  Fan',
                nacelle: 'Outer pod',
                'low shaft': 'Inner shaft',
              }[picked],
            ],
          ];
    names(
      show
        .map(([t, note], i) => {
          const q = of(t);
          return (
            q && {
              key: 'a' + t,
              text: t.replace(/^\d\s+/, ''),
              note: note || q.note,
              at: page(q.at),
              u: clamp(dim * (1 + i * 0.5) - i * 0.5),
              color: q.color,
            }
          );
        })
        .filter(q => q && (!tall || show.length === 1 || q.text !== 'Inner shaft')),
      room('learn'),
      T,
    );
  }
}

// ---- a slow computer gets a coarser picture while things move, and the sharp one as soon as they stop
let gap = 16,
  soft = 0,
  before = 0 /* the gap before the last step down */,
  count = 0,
  steady = false /* coarser didn't help, so don't */,
  painted = false,
  rested = false,
  rest;
const grain = () => (soft ? max(min(sharp, 0.7), sharp * (soft > 1 ? 0.5 : 0.7)) : sharp);
function pace(t) {
  if (!steady && painted && t > 0) {
    gap = lerp(gap, min(t, 100), 0.1);
    count++;
    if (before && count > 20) {
      if (gap > before * 0.85) {
        soft--;
        steady = true;
      }
      before = 0;
    } else if (!before && count > 14 && gap > 26 && soft < 2) {
      before = gap;
      const d = grain();
      soft++;
      if (grain() === d) before = 0;
      count = 0;
    }
  }
  const d = rested ? sharp : grain();
  if (d !== D) {
    D = d;
    size();
  }
}

// ---- time
function tick(now) {
  if (dead) return;
  const dt = min(50, now - was || 16);
  pace(now - was);
  was = now;
  y += (shown - y) * (1 - exp(-dt / 55));
  if (abs(shown - y) < 0.3) y = shown;
  const T = timeAt(y);
  let moving = y !== shown;
  for (const s of all)
    if ((s.vy || s.vp) && !s.held) {
      s.yaw += s.vy * dt;
      s.pitch = clamp(s.pitch + s.vp * dt, -60, 60);
      const k = exp(-dt / 420);
      s.vy *= k;
      s.vp *= k;
      if (hypot(s.vy, s.vp) < 0.004) s.vy = s.vp = 0;
      moving = true;
    }
  if (picked && dim < 1) {
    dim = min(1, dim + dt / 650);
    moving = true;
  }
  paint(T);
  say(T);
  if (workers.some(w => !w.job)) {
    const hands = all.some(s => s.yaw || s.pitch);
    want([...todo, ...(hands && moving ? [] : ahead(T, dir))]);
  }
  if (moving) rested = false;
  if (moving || again || typing()) requestAnimationFrame(tick);
  else {
    asleep = true;
    clearTimeout(rest);
    if (D < sharp)
      rest = setTimeout(() => {
        rested = true;
        if (soft > 1) soft--; // maybe it was only busy for a moment
        wake();
      }, 120);
  }
}
let dir = 1;
const wake = () => {
  if (asleep && !dead && y < end) {
    asleep = false;
    was = performance.now();
    requestAnimationFrame(tick);
  }
};
addEventListener(
  'scroll',
  () => {
    const n = scrollY,
      d = n - shown;
    if (d) dir = sign(d);
    shown = n;
    if (n > end + H) {
      y = n;
      return;
    }
    if (abs(n - y) > 6 * H) y = n - sign(d) * H; // a jump to a link doesn't replay the whole story
    for (const s of all)
      if ((s.yaw || s.pitch) && !s.held) {
        s.yaw = turnOf(s.yaw + 180) - 180;
        const k = exp(-abs(d) / (0.45 * H));
        s.yaw *= k;
        s.pitch *= k;
        s.vy *= k;
        s.vp *= k;
        if (hypot(s.yaw, s.pitch) < 0.4) s.yaw = s.pitch = s.vy = s.vp = 0;
      }
    wake();
  },
  { passive: true },
);

// ---- words that pass over the paper
const typers = [];
const typing = () => performance.now() - born < 5300;
function type(el) {
  const t = el.textContent;
  el.innerHTML =
    '<span class="sr"></span><span aria-hidden="true" class="typed"></span><span aria-hidden="true" style="visibility:hidden"></span>';
  const [a, b, c] = el.children;
  a.textContent = t;
  c.textContent = t;
  let n = -1;
  return u => {
    const k = round(clamp(u) * t.length);
    b.classList.toggle('idle', u >= 1.15 || (el.id === 'line' && performance.now() - born > 700));
    if (k !== n) {
      n = k;
      b.textContent = t.slice(0, k);
      c.textContent = t.slice(k);
    }
  };
}
function say(T) {
  const i = floor(T),
    u = T - i,
    age = performance.now() - born;
  typers[0](age / 560);
  if (age < 700) {
    const r = $('#hero .typed').getBoundingClientRect(),
      last = [...$('#hero .typed').getClientRects()].at(-1) || r;
    caret = [last.right, last.bottom - 6];
  }
  for (const s of sections)
    if (s.say) {
      const late = { learn: 0.1, sheet: 0.26 }[s.id] || 0 /* the camera is still clearing the space */,
        o = s.i === i ? clamp(min((u - late) / 0.08, s.id === 'sheet' ? 1 : (1 - u) / 0.09)) : 0,
        v = o.toFixed(2);
      if (s.o !== v) {
        s.o = v;
        s.say.style.opacity = v;
        s.say.style.visibility = o > 0 ? '' : 'hidden';
      }
      if (s.type && abs(s.i - T) < 2) s.type((T - s.i - 0.02) / 0.3);
      if (s.chat && abs(s.i - T) < 2) s.chat((u - 0.1) / 0.72);
    }
  const far = clamp((T - at.sheet - 0.28) * 8);
  if (far !== say.far) {
    say.far = far;
    const p = $('.pins');
    p.style.opacity = far;
    p.style.visibility = far > 0.02 ? '' : 'hidden';
  }
}

/** A chat answer arrives word by word, and the window rolls to keep up. u: how much has arrived. */
const chats = [];
function chat(el) {
  const log = el.querySelector('.log'),
    roll = el.querySelector('.roll'),
    words = [],
    walk = document.createTreeWalker(el.querySelector('.bot'), NodeFilter.SHOW_TEXT),
    texts = [];
  while (walk.nextNode()) texts.push(walk.currentNode);
  for (const t of texts) {
    const bits = document.createDocumentFragment();
    for (const w of t.data.split(/(?<=\s)/)) {
      const e = document.createElement('span');
      e.className = 'w';
      e.textContent = w;
      bits.append(e);
      words.push(e);
    }
    t.replaceWith(bits);
  }
  let n = 0;
  return u => {
    const k = round(clamp(u) * words.length);
    if (k === n) return;
    for (let i = min(n, k); i < max(n, k); i++) words[i].style.visibility = i < k ? 'visible' : '';
    n = k;
    const last = words[k - 1],
      low = last ? last.getBoundingClientRect().bottom - roll.getBoundingClientRect().top : 0;
    roll.style.transform = `translateY(${min(0, log.clientHeight - 34 - low)}px)`;
  };
}
const board = $('.teach'),
  reading = () => {
    const b = board.getBoundingClientRect();
    for (const [el, go] of chats) {
      const r = el.getBoundingClientRect();
      go((innerHeight * 0.78 - r.top) / (innerHeight * 0.62));
    }
  };

// ---- hands
const last = [];
let hand = null;
/** Topmost patch of color under a point. */
function partAt(px, py) {
  for (const [s, f] of lookedAt) {
    const q = cam.z * s.k,
      X = (px - W / 2) / q + (cam.x - s.left) / s.k,
      Y = (py - H / 2) / q + (cam.y - s.top) / s.k;
    for (let i = f.items.length - 1; i >= 0; i--)
      if (f.items[i][0] === 0) {
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.beginPath();
        trace(ctx, f.ops, f.items[i][3], f.items[i][4]);
        if (ctx.isPointInPath(X, Y)) return [s, f.items[i][5]];
      }
  }
  return null;
}
/** On the sheet: the drawing under the pointer, by its box, so that a click between two blades counts too. */
const drawingAt = (px, py) => {
  const top = canvas.getBoundingClientRect().top, // at the end of the sheet the paper slides away with the page
    [x, y] = [(px - W / 2) / cam.z + cam.x, (py - top - H / 2) / cam.z + cam.y],
    off = s => {
      const R = s.reach;
      return max(s.left + R[0] * s.k - x, x - s.left - R[2] * s.k, s.top + R[1] * s.k - y, y - s.top - R[3] * s.k);
    };
  return lookedAt
    .map(([s]) => s)
    .filter(s => s.pin && off(s) < 60)
    .sort((a, b) => hypot(a.cx - x, a.cy - y) - hypot(b.cx - x, b.cy - y))[0];
};
const under = px =>
  lookedAt
    .map(([s]) => s)
    .sort((a, b) => abs((a.cx - cam.x) * cam.z + W / 2 - px) - abs((b.cx - cam.x) * cam.z + W / 2 - px))[0];
canvas.onpointerdown = e => {
  if (hand || e.button || timeAt(y) > at.sheet + 0.2) return;
  const s = under(e.clientX);
  if (gone(s)) return;
  hand = { s, id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 };
  s.held = true;
  s.vy = s.vp = 0;
  last.length = 0;
  canvas.setPointerCapture(e.pointerId);
  canvas.classList.add('held');
};
canvas.onpointermove = e => {
  if (!hand) canvas.classList.toggle('opens', timeAt(y) > at.sheet && !!drawingAt(e.clientX, e.clientY));
  if (!hand || e.pointerId !== hand.id) return;
  const k = 260 / min(W, 900),
    dx = e.clientX - hand.x,
    dy = e.clientY - hand.y;
  hand.x = e.clientX;
  hand.y = e.clientY;
  hand.far += hypot(dx, dy);
  if (hand.far < 4) return;
  touched = true;
  rested = false;
  const s = hand.s;
  s.yaw += dx * k;
  s.pitch = clamp(s.pitch + dy * k * 0.6, -60, 60);
  last.push([e.timeStamp, dx * k, dy * k * 0.6]);
  while (last.length && e.timeStamp - last[0][0] > 90) last.shift();
  wake();
};
canvas.onpointerup = canvas.onpointercancel = e => {
  if (!hand || e.pointerId !== hand.id) return;
  const { s, far } = hand;
  hand = null;
  s.held = false;
  canvas.classList.remove('held');
  if (far < 6 && e.type === 'pointerup') {
    const p = partAt(e.clientX, e.clientY),
      T = timeAt(y);
    if (p && p[0] === jet && T > at.learn && T < at.sheet) answer(p[1]);
  } else if (last.length > 1 && e.timeStamp - last.at(-1)[0] < 60) {
    const t = max(16, last.at(-1)[0] - last[0][0]);
    s.vy = clamp(last.reduce((a, p) => a + p[1], 0) / t, -1.6, 1.6);
    s.vp = clamp(last.reduce((a, p) => a + p[2], 0) / t, -0.6, 0.6);
  }
  wake();
};
let drag = 0; // how far the last press moved: a drag isn't a click
canvas.addEventListener('pointerdown', () => (drag = 0));
canvas.addEventListener('pointermove', e => e.buttons && (drag += hypot(e.movementX, e.movementY)));
canvas.onclick = e => {
  const s = drag < 6 && timeAt(y) > at.sheet && drawingAt(e.clientX, e.clientY);
  if (s) location.href = s.pin.href;
};
canvas.onkeydown = e => {
  const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (!d || e.metaKey || e.ctrlKey || e.altKey) return;
  e.preventDefault();
  const s = under(W * 0.6);
  if (gone(s)) return;
  s.vy = clamp(s.vy + d * 0.034, -0.3, 0.3);
  wake();
};

// ---- the question. Every wrong answer says what that part really does
const SAID = {
  compressor: 'Not that one. The compressor squeezes the air, and something else has to turn it.',
  combustor: 'Not quite. The fire makes the hot gas, but nothing in there turns.',
  'high turbine': 'Close. This turbine turns the compressor. Look at the ones behind it.',
  'low turbine':
    'Yes. Hot gas spins the last turbines, and they turn the fan through a shaft that runs down the middle.',
  nozzle: 'No. The nozzle holds still. It only speeds up the gas on its way out.',
  fan: 'That is the fan. What is on the other end of its shaft?',
  nacelle: 'That is the outer pod. It holds still and guides the air.',
  'core case': 'That is the casing. It holds still.',
  'high shaft': 'That shaft joins the first turbine to the compressor. The fan has its own.',
  'low shaft': 'That is the right shaft. What spins it?',
};
function answer(part) {
  if (!SAID[part]) return;
  picked = part;
  dim = live ? 0 : 1;
  $('.answer').textContent = SAID[part];
  for (const b of document.querySelectorAll('.picks button')) b.setAttribute('aria-pressed', b.dataset.part === part);
  if (live) wake();
}
for (const b of document.querySelectorAll('.picks button')) b.onclick = () => answer(b.dataset.part);
for (const b of document.querySelectorAll('[data-copy]'))
  b.onclick = async () => {
    const s = b.firstElementChild;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      s.textContent = 'Copied';
    } catch {
      const r = document.createRange();
      r.selectNodeContents(b.previousElementSibling);
      getSelection().removeAllRanges();
      getSelection().addRange(r);
      s.textContent = 'Selected';
    }
    setTimeout(() => {
      s.textContent = 'Copy';
    }, 1800);
  };

// ---- on a phone: the share sheet if there is one. Without it the link opens an email
const send = $('.send'),
  here = /^http/.test(location.protocol) ? location.origin + location.pathname : $('meta[property="og:url"]').content;
send.href = send.href.replace(/body=.*/, 'body=' + encodeURIComponent(here));
if (navigator.share)
  send.onclick = async e => {
    e.preventDefault();
    try {
      await navigator.share({ title: document.title, url: here });
    } catch (x) {
      if (x.name !== 'AbortError') location.href = send.href;
    }
  };

// ---- the lesson. On a big enough screen the picture of it becomes the real thing, just before it is needed
let moved = 0;
/** Swap a picture for the real page when it comes near and the page stands still. */
const putLive = (at, src, title) =>
  at &&
  new IntersectionObserver(
    (E, o) => {
      if (!E.some(e => e.isIntersecting)) return;
      o.disconnect();
      const f = document.createElement('iframe');
      f.src = src;
      f.title = title;
      // its first drawing can take a slow computer seconds, so not while the page is moving
      (function swap() {
        if (performance.now() - moved < 200) setTimeout(swap, 100);
        else at.replaceWith(f);
      })();
    },
    { rootMargin: '900px' },
  ).observe(at);
if (window.WebAssembly && innerWidth >= 820 && !matchMedia('(pointer: coarse)').matches) {
  // its picture is 0.8 MB and would only be thrown away
  for (const e of document.querySelectorAll('.window a :is(source, img)'))
    e[e.localName === 'img' ? 'src' : 'srcset'] = "data:image/svg+xml,%3Csvg%20xmlns='http://www.w3.org/2000/svg'/%3E";
  putLive($('.window a'), $('.window a')?.href, 'A lesson about gradient descent');
}
if (window.WebAssembly) putLive($('.turner a'), 'demos/heart-live.html', 'A heart to turn'); // on phones too: up and down still scrolls the page

addEventListener(
  'scroll',
  () => {
    moved = performance.now();
    reading();
  },
  { passive: true },
);
reading();

// ---- start
const live = document.documentElement.classList.contains('live'),
  dark = matchMedia('(prefers-color-scheme: dark)');
const ink = () => {
  theme = dark.matches ? 'dark' : 'light';
  const c = getComputedStyle(document.documentElement);
  colors = Object.fromEntries(
    ['paper', 'rule', 'ink', 'soft', 'pen'].map(k => [k, c.getPropertyValue('--' + k).trim()]),
  );
  for (const s of all) s.last = s.lastTint = s.small = null;
};
if (live && !ctx) document.documentElement.className = '';
else if (live) {
  ink();
  for (const s of all) s.pin = $(`.pins a[data-name="${s.name}"]`);
  layout();
  script();
  shots = camera();
  typers.push(type($('#line')));
  for (const s of sections) {
    const el = s.say?.querySelector('[data-type]');
    if (el) s.type = type(el);
    const c = s.say?.querySelector('.chat');
    if (c) s.chat = chat(c);
  }
  for (const el of document.querySelectorAll('.teach .chat')) chats.push([el, chat(el)]);
  born = performance.now();
  y = shown = scrollY;
  if (y > 8) born -= 5000;
  let size = [innerWidth, innerHeight];
  const fit = () => {
    if (dead) return;
    const T = timeAt(y),
      old = sections;
    if (innerWidth === size[0] && abs(innerHeight - size[1]) < 130 && tall) return;
    size = [innerWidth, innerHeight];
    layout();
    for (const [i, s] of sections.entries()) {
      s.type = old[i].type;
      s.chat = old[i].chat;
    }
    y = shown = scrollY;
    script();
    shots = camera();
    wake();
  };
  addEventListener('resize', fit);
  dark.addEventListener('change', () => {
    ink();
    wake();
  });
  wake();
  document.fonts.ready.then(() => {
    drawn = '';
    wake();
  });
  canvas.addEventListener('contextrestored', () => {
    drawn = '';
    wake();
  });
  document.addEventListener('visibilitychange', wake);
  window.ENGINE.then(() => {
    hire(clamp((navigator.hardwareConcurrency || 4) >> 1, 1, 4));
    wake();
  }).catch(plain);
}
/** The drawing on screen now, finished, as a see-through picture for readers without scripts. */
function still(words, name) {
  const was = [ctx, W, tall],
    c = document.createElement('canvas'),
    k = 1.4,
    T = timeAt(y),
    s = name ? all.find(s => s.name === name) : jet,
    f = (s === jet && J.green(T) >= 1 && s.lastTint) || s.last,
    box = s === jet && J.open(T) < 1 ? REACH.shut : s.reach,
    [a, b, r, d] = box,
    z = min(940 / (r - a), (words ? 520 : 610) / (d - b)),
    ox = 500 - ((a + r) / 2) * z,
    oy = (words ? 285 : 320) - ((b + d) / 2) * z;
  c.width = 1000 * k;
  c.height = 640 * k;
  ctx = c.getContext('2d');
  W = 1300;
  tall = false;
  ctx.setTransform(k * z, 0, 0, k * z, k * ox, k * oy);
  draw(ctx, f, {
    to: J.green(T) > 0 && s === jet ? frameFor(s, T, true) : null,
    g: J.green(T),
    line: s === jet ? J.line(T) : 1,
  });
  ctx.setTransform(k, 0, 0, k, 0, 0);
  if (words)
    names(
      NAMES.map(t => {
        const q = f.names.find(q => q.text === t);
        return {
          key: 'still' + t,
          text: t.replace(/\s+/, ' '),
          note: q.note,
          at: [ox + q.at[0] * z, oy + q.at[1] * z],
          u: 1,
          color: q.color,
        };
      }),
      [10, 0, 980, 556],
    );
  const out = c.toDataURL('image/webp', 0.78);
  [ctx, W, tall] = was;
  return out;
}
/** For the build and its check. */
window.site = {
  still,
  chat: u => chats[0][1](u),
  part: (x, y) => partAt(x, y)?.[1],
  ready: () => D === sharp && todo.length > 0 && todo.every(([, , k]) => frames.has(k)),
  at: id => {
    const s = sections[at[id]];
    return [s.top, s.h];
  },
  opens: (x, y) => drawingAt(x, y)?.name,
  stats: () => ({ ms, shows, kept: frames.size, workers: workers.length, grain: D / sharp }),
  T: () => timeAt(y),
  hand: () => [jet.yaw, jet.pitch],
};
