// Fire, force and motion, drawn only the way a hand could: ink lines, flat marker color, pencil hatching. No glows, blurs, gradients or see-through light.
// Everything is a pure function of time, so a frame always comes out the same. Effects are redrawn 12 times a second, like hand-drawn animation; the camera still moves at 30.
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)),
  lerp = (a, b, u) => a + (b - a) * u,
  ease = u => {
    u = clamp(u);
    return u * u * (3 - 2 * u);
  },
  pop = u => 1 - (1 - clamp(u)) ** 3;
const hash = n => {
  const v = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};
export const rnd = (i, s = 0) => hash(i * 1.37 + s * 57.31);
export const noise = (x, s = 0) => {
  const i = Math.floor(x),
    f = x - i,
    u = f * f * (3 - 2 * f);
  return lerp(rnd(i, s), rnd(i + 1, s), u) * 2 - 1;
};
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, u) => {
  const p = hex(a),
    q = hex(b);
  return (
    '#' +
    p
      .map((v, i) =>
        Math.round(lerp(v, q[i], clamp(u)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
};
export const INK = '#1e1e1e',
  CREAM = '#fff8e8';
const on = (t, n = 12) => Math.floor(t * n + 0.001) / n;
/** See-through ink. On the stroke or fill itself: `opacity` would make the renderer draw each line on a page of its own, which is slow. */
const see = (what, a) => (a > 0.99 ? '' : ` ${what}-opacity="${a.toFixed(3)}"`);
const f = n => n.toFixed(1),
  path = P => 'M' + P.map(p => f(p[0]) + ' ' + f(p[1])).join('L');
/** A camera for the effects: turns a 3D point into [x, y, depth, size there]. persp: how strong the perspective is, 0 for none. */
export const camera = ({ at = [270, 440], scale = 80, yaw = 30, pitch = 25, persp = 0 }) => {
  const r = Math.PI / 180,
    cy = Math.cos(yaw * r),
    sy = Math.sin(yaw * r),
    cp = Math.cos(pitch * r),
    sp = Math.sin(pitch * r);
  return ([x, y, z]) => {
    const X = x * cy - y * sy,
      Y = x * sy + y * cy,
      D = Y * cp - z * sp,
      k = persp ? persp / (persp + D) : 1;
    return [at[0] + X * scale * k, at[1] - (z * cp + Y * sp) * scale * k, D, k * scale];
  };
};
const ICO = (() => {
  const t = (1 + Math.sqrt(5)) / 2,
    V = [
      [-1, t, 0],
      [1, t, 0],
      [-1, -t, 0],
      [1, -t, 0],
      [0, -1, t],
      [0, 1, t],
      [0, -1, -t],
      [0, 1, -t],
      [t, 0, -1],
      [t, 0, 1],
      [-t, 0, -1],
      [-t, 0, 1],
    ].map(v => {
      const l = Math.hypot(...v);
      return v.map(q => q / l);
    });
  let F = [
    [0, 11, 5],
    [0, 5, 1],
    [0, 1, 7],
    [0, 7, 10],
    [0, 10, 11],
    [1, 5, 9],
    [5, 11, 4],
    [11, 10, 2],
    [10, 7, 6],
    [7, 1, 8],
    [3, 9, 4],
    [3, 4, 2],
    [3, 2, 6],
    [3, 6, 8],
    [3, 8, 9],
    [4, 9, 5],
    [2, 4, 11],
    [6, 2, 10],
    [8, 6, 7],
    [9, 8, 1],
  ].map(q => q.map(i => V[i]));
  const split = F =>
    F.flatMap(([a, b, c]) => {
      const m = (p, q) => {
          const v = p.map((x, i) => x + q[i]),
            l = Math.hypot(...v);
          return v.map(x => x / l);
        },
        x = m(a, b),
        y = m(b, c),
        z = m(c, a);
      return [
        [a, x, z],
        [b, y, x],
        [c, z, y],
        [x, y, z],
      ];
    });
  const a = split(F),
    b = split(a);
  return [F, a, b, split(b)];
})();
const CRATERS = [
  [0.5, 0.4, 0.77, 0.42],
  [-0.6, -0.3, 0.74, 0.34],
  [0.1, -0.8, 0.59, 0.3],
  [-0.3, 0.85, -0.4, 0.4],
  [0.85, -0.35, -0.38, 0.36],
  [-0.8, 0.3, -0.5, 0.42],
  [0.2, 0.1, -0.97, 0.45],
];
const LAND = [
  [
    [-165, 65],
    [-125, 70],
    [-85, 70],
    [-60, 52],
    [-80, 28],
    [-97, 20],
    [-85, 10],
    [-105, 20],
    [-122, 38],
    [-130, 55],
  ],
  [
    [-80, 8],
    [-50, 0],
    [-36, -8],
    [-48, -26],
    [-66, -50],
    [-74, -45],
    [-70, -18],
  ],
  [
    [-16, 14],
    [-6, 35],
    [12, 36],
    [32, 30],
    [50, 11],
    [40, -14],
    [30, -32],
    [18, -34],
    [10, 0],
    [-8, 5],
  ],
  [
    [-8, 38],
    [0, 50],
    [10, 58],
    [28, 70],
    [70, 74],
    [140, 72],
    [178, 66],
    [140, 48],
    [121, 30],
    [105, 10],
    [95, 20],
    [78, 8],
    [68, 24],
    [50, 28],
    [36, 36],
    [22, 38],
  ],
  [
    [114, -22],
    [130, -12],
    [143, -12],
    [153, -28],
    [140, -38],
    [116, -34],
  ],
];

/** Two sheets to draw on: `back` is under the drawing, `front` is over it. */
export class FX {
  constructor(t = 0) {
    this.back = '';
    this.front = '';
    this.n = 0;
    this.on = 'front';
    this.shake = 0;
    this.redraw = Math.floor(t * 6) % 3; /* which of three drawings of the same line we are on */
  }
  put(s) {
    this[this.on] += s;
    return this;
  }
  under(fn) {
    const was = this.on;
    this.on = 'back';
    fn(this);
    this.on = was;
    return this;
  }
  group(o, fn) {
    const was = this[this.on];
    this[this.on] = '';
    fn(this);
    const s = this[this.on];
    this[this.on] = was + (s && `<g ${o}>${s}</g>`);
    /* the renderer stops on an empty clipped group */ return this;
  }
  fade(a, fn) {
    return a <= 0.01 ? this : a >= 0.99 ? (fn(this), this) : this.group(`opacity="${a.toFixed(3)}"`, fn);
  }
  /** Draws only inside this shape. */
  inside(P, fn) {
    const id = 'c' + this.n++;
    this.put(`<clipPath id="${id}"><path d="${path(P)}Z"/></clipPath>`);
    return this.group(`clip-path="url(#${id})"`, fn);
  }
  poly(P, fill, o = '') {
    return this.put(`<path d="${path(P)}Z" fill="${fill}" ${o}/>`);
  }
  line(P, color, width = 2, a = 1) {
    return this.put(
      `<path d="${path(P)}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${see('stroke', a)}/>`,
    );
  }
  dot(x, y, r, color, a = 1) {
    return this.put(`<circle cx="${f(x)}" cy="${f(y)}" r="${r.toFixed(2)}" fill="${color}"${see('fill', a)}/>`);
  }
  /** A pen line, gone over twice and never quite straight. seed keeps its wobble; it also shivers a little, as redrawn lines do. close: join the ends. */
  pen(P, color = INK, width = 2, seed = 1, a = 1, loose = 1, close = false) {
    if (close) P = [...P, P[0], P[1]];
    let D = '';
    for (const k of [0, 1]) {
      const Q = [];
      P.forEach((p, i) => {
        const j = i * 1.7 + k * 40,
          e = (i === 0 || i === P.length - 1 ? 0.6 : 1) * loose,
          live = this.redraw * 31;
        Q.push([
          p[0] + (noise(j, seed) * 1.3 + noise(j + live, seed + 3) * 0.45) * e,
          p[1] + (noise(j + 9, seed) * 1.3 + noise(j + live, seed + 4) * 0.45) * e,
        ]);
        const n = P[i + 1];
        if (n) {
          const l = Math.hypot(n[0] - p[0], n[1] - p[1]);
          if (l > 26) {
            const o = noise(i * 3 + k * 17, seed + 5) * Math.min(4, l * 0.02) * loose;
            Q.push([(p[0] + n[0]) / 2 - ((n[1] - p[1]) / l) * o, (p[1] + n[1]) / 2 + ((n[0] - p[0]) / l) * o]);
          }
        }
      });
      D += `M${f(Q[0][0])} ${f(Q[0][1])}`;
      for (let i = 1; i < Q.length - 1; i++)
        D += `Q${f(Q[i][0])} ${f(Q[i][1])} ${f((Q[i][0] + Q[i + 1][0]) / 2)} ${f((Q[i][1] + Q[i + 1][1]) / 2)}`;
      D += `L${f(Q.at(-1)[0])} ${f(Q.at(-1)[1])}`;
    }
    return this.put(
      `<path d="${D}" fill="none" stroke="${color}" stroke-width="${(width * 0.8).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"${see('stroke', a)}/>`,
    );
  }
  /** Pen hatching across a circle. from, to: which part of it, -1 one side, 1 the other. */
  hatch(x, y, r, color, { gap = 6, turn = -45, from = -1, to = 1, width = 1.4, a = 1, seed = 1 } = {}) {
    const q = (turn * Math.PI) / 180,
      d = [Math.cos(q), Math.sin(q)];
    let D = '';
    for (let o = from * r + gap / 2, i = 0; o < to * r; o += gap, i++) {
      const h = Math.sqrt(Math.max(0, r * r - o * o)),
        c = [x - d[1] * o, y + d[0] * o],
        s = h * (0.95 - 0.1 * rnd(i, seed)),
        e = h * (0.95 - 0.1 * rnd(i, seed + 1)),
        b = noise(i * 1.3, seed) * 1.2;
      if (h > 2)
        D += `M${f(c[0] - d[0] * s)} ${f(c[1] - d[1] * s)}Q${f(c[0] + d[1] * b)} ${f(c[1] - d[0] * b)} ${f(c[0] + d[0] * e)} ${f(c[1] + d[1] * e)}`;
    }
    return this.put(
      `<path d="${D}" fill="none" stroke="${color}" stroke-width="${width.toFixed(2)}" stroke-linecap="round"${see('stroke', a)}/>`,
    );
  }
  /** A ball: flat color, hatching on the shaded side, a bare spot for the shine, a loose pen outline. */
  ball(x, y, r, color, seed = 1, { ink = INK } = {}) {
    this.dot(x, y, r, color).hatch(x, y, r, mix(color, INK, 0.62), {
      gap: Math.max(2.4, r * 0.1),
      from: 0.12,
      width: clamp(r * 0.035, 0.8, 2),
      turn: -42,
      seed,
    });
    if (r > 30)
      this.hatch(x, y, r, mix(color, INK, 0.62), {
        gap: r * 0.1,
        from: 0.55,
        width: clamp(r * 0.035, 0.8, 2),
        turn: 28,
        seed: seed + 2,
      });
    this.line(
      [
        [x - r * 0.55, y - r * 0.3],
        [x - r * 0.38, y - r * 0.55],
        [x - r * 0.16, y - r * 0.66],
      ],
      '#ffffff',
      Math.max(1.4, r * 0.11),
      0.9,
    );
    return this.pen(circle(x, y, r), ink, clamp(r * 0.07, 1.4, 3), seed, 1, clamp(r / 30, 0.35, 1.2), true);
  }
  /** Shine, the way a pencil shows it: a ring of short strokes, long and short by turns. */
  shine(x, y, r, color, t = 0, { n = 16, long = 0.4, width = 2.2, a = 1 } = {}) {
    const w = on(t, 6);
    for (let i = 0; i < n; i++) {
      const q = ((i + 0.25 * noise(i, 3)) / n) * 6.2832 + (Math.round(w * 6) % 2) * 0.06,
        l = r * long * (i % 2 ? 0.55 : 1) * (0.85 + 0.3 * rnd(i, Math.round(w * 6) % 3));
      this.line(
        [
          [x + Math.cos(q) * r, y + Math.sin(q) * r],
          [x + Math.cos(q) * (r + l), y + Math.sin(q) * (r + l)],
        ],
        color,
        width,
        a,
      );
    }
    return this;
  }
  /** A brush mark: a wide flat stroke with a pen line down the middle. */
  marker(P, color, width = 6, seed = 1, a = 1) {
    return this.line(P, mix(color, CREAM, 0.35), width, a * 0.75).pen(
      P,
      mix(color, INK, 0.25),
      Math.max(1.2, width * 0.24),
      seed,
      a,
      0.7,
    );
  }
  /** A handwritten word at any angle, centered on (x, y). turn: degrees. side: start, middle or end. d.note is better for plain labels. */
  word(x, y, t, size = 24, { turn = 0, side = 'middle', color = INK } = {}) {
    return this.put(
      `<text transform="translate(${f(x)} ${f(y)}) rotate(${turn.toFixed(1)})" y="${f(size * 0.32)}" font-size="${f(size)}" text-anchor="${side}" fill="${color}" stroke="${color}" stroke-width="${(size * 0.042).toFixed(2)}" stroke-linejoin="round">${t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`,
    );
  }
  /** A little star made of two pen strokes. */
  spark(x, y, r, color = CREAM, w = 1.5) {
    return this.line(
      [
        [x - r, y],
        [x + r, y],
      ],
      color,
      w,
    ).line(
      [
        [x, y - r],
        [x, y + r],
      ],
      color,
      w,
    );
  }
  /** A lump of rock, faceted and lit. heat 0..1 makes the side facing `into` (an angle in degrees) glow. */
  rock(
    x,
    y,
    r,
    t,
    {
      seed = 1,
      detail = 1,
      color = '#8f8798',
      light = [-0.5, -0.7, 0.5],
      heat = 0,
      into = 0,
      ink = INK,
      spin = 1,
    } = {},
  ) {
    const a = t * spin + seed,
      b = t * spin * 0.7 + seed * 2,
      ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b),
      q = (into * Math.PI) / 180,
      hot = [Math.cos(q), Math.sin(q), 0.25],
      L = Math.hypot(...light),
      F = [];
    const dent = v =>
      detail < 2
        ? 0
        : CRATERS.reduce((s, [x, y, z, w]) => {
            const e = Math.hypot(v[0] - x, v[1] - y, v[2] - z) / w;
            return s + (e < 1 ? -0.16 * (1 - e * e) : e < 1.35 ? 0.05 * (1 - Math.abs(e - 1.15) / 0.2) : 0);
          }, 0);
    const bump = v =>
        1 +
        0.2 * Math.sin(v[0] * 3.1 + seed * 4) * Math.cos(v[1] * 2.7 + seed) +
        0.1 * Math.sin(v[2] * 5 + v[0] * 4 + seed * 9) +
        0.035 * Math.sin(v[1] * 13 + v[0] * 9 + seed) +
        dent(v),
      turn = ([X, Y, Z]) => {
        const x1 = X * ca - Z * sa,
          z1 = X * sa + Z * ca;
        return [x1, Y * cb - z1 * sb, Y * sb + z1 * cb];
      };
    ICO[detail].forEach((face, i) => {
      const P = face.map(v => {
          const k = bump(v);
          return turn(v.map(c => c * k));
        }),
        u = P[1].map((c, i) => c - P[0][i]),
        w = P[2].map((c, i) => c - P[0][i]);
      let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      const l = Math.hypot(...n),
        c = [0, 1, 2].map(i => (P[0][i] + P[1][i] + P[2][i]) / 3);
      n = n.map(v => v / l);
      if (n[0] * c[0] + n[1] * c[1] + n[2] * c[2] < 0) n = n.map(v => -v);
      if (n[2] > 0) F.push([c[2], P, n, 1 + 0.16 * (rnd(i, seed) - 0.5) + 1.6 * dent(face[0])]);
    });
    F.sort((p, q) => p[0] - q[0]);
    const HOT = ['#fff3b0', '#ffc53d', '#ff7a1f', '#d9381e'],
      shades = [mix(color, '#ffffff', 0.42), color, mix(color, INK, 0.3)];
    let s = '',
      edge = '',
      marks = '';
    for (const [, P, n, tone] of F) {
      const lit = Math.max(0, (n[0] * light[0] + n[1] * light[1] + n[2] * light[2]) / L) * tone,
        h = heat * clamp((n[0] * hot[0] + n[1] * hot[1] + n[2] * hot[2]) * 1.15 + 0.25 * heat) * tone,
        c = h > 0.2 ? HOT[h > 0.82 ? 0 : h > 0.6 ? 1 : h > 0.4 ? 2 : 3] : shades[lit > 0.72 ? 0 : lit > 0.3 ? 1 : 2],
        D = path(P.map(p => [x + p[0] * r, y + p[1] * r])) + 'Z';
      edge += D;
      s += `<path d="${D}" fill="${c}" stroke="${c}" stroke-width=".8"/>`;
      if (r > 20 && lit < 0.36 && h < 0.45) {
        const m = [0, 1].map(i => ((P[0][i] + P[1][i] + P[2][i]) / 3) * r),
          l = r * [0.4, 0.3, 0.13, 0.085][detail];
        marks += `M${f(x + m[0] - l)} ${f(y + m[1] + l)}L${f(x + m[0] + l)} ${f(y + m[1] - l)}`;
      }
    }
    return this.put(
      `<path d="${edge}" fill="${ink}" stroke="${ink}" stroke-width="${clamp(r / 9, 1.6, 5.5).toFixed(1)}" stroke-linejoin="round"/>${s}<path d="${marks}" stroke="${ink}" stroke-width="${clamp(r * 0.018, 0.8, 1.5).toFixed(1)}" stroke-linecap="round" fill="none" stroke-opacity=".8"/>`,
    );
  }
  /** Fire streaming away from (x, y) toward `to` degrees: flat flame shapes inside each other, red to cream, whose tongues peel off and run back; pencil strokes along the flow; loose licks and curls of smoke. */
  fire(x, y, to, long, wide, t, a = 1, seed = 3) {
    t = on(t);
    const q = (to * Math.PI) / 180,
      d = [Math.cos(q), Math.sin(q)],
      s = [-d[1], d[0]],
      bend = u => noise(u * 1.8 - t * 2.4, seed) * wide * 0.9 * u * u,
      at = (u, v) => [x + d[0] * u * long + s[0] * (v + bend(u)), y + d[1] * u * long + s[1] * (v + bend(u))],
      P2 = p => f(p[0]) + ' ' + f(p[1]);
    for (let i = 0; i < 5; i++) {
      const u = (rnd(i, seed + 20) + t * 0.5) % 1,
        c = at(0.82 + u * 0.55, noise(i * 5, seed) * wide * 1.5),
        r = wide * (0.16 + 0.26 * u);
      this.pen(
        Array.from({ length: 13 }, (_, k) => {
          const w = (k / 12) * 8 + i,
            m = r * (1 - k / 15);
          return [c[0] + Math.cos(w) * m, c[1] + Math.sin(w) * m];
        }),
        '#6b6470',
        2,
        seed + i,
        a * (1 - u) * 0.8,
      );
    }
    const flame = (L, W, color, k, n, ink) => {
      const body = u => W * (1 + 0.22 * Math.sin(u * 7 - t * 9 + k)) * Math.max(0, 1 - u) ** 0.72,
        side = g => {
          const ph = (t * (1.5 + 0.25 * k) + rnd(k, seed + (g > 0 ? 1 : 2))) % 1,
            S = [];
          for (let i = 0; i < n; i++) {
            const b = ((i + ph) / n) * 0.86,
              e = b + 0.26 + 0.12 * rnd(i + Math.floor(t * 1.5), seed + k + g),
              notch = b + 0.13;
            if (e > 0.97) break;
            S.push([
              at(b * L, g * body(b) * 1.12),
              at(b * L + 0.12 * L, g * body(b) * 1.32),
              at(e * L, g * (body(b) * 1.02 + W * 0.16)),
              at(notch * L + 0.06 * L, g * body(b) * 0.92),
              at(notch * L, g * body(notch) * 0.84),
            ]);
          }
          return S;
        };
      let D = `M${P2(at((-W / long) * 1.12, 0))}C${P2(at((-W / long) * 1.12, W * 0.75))} ${P2(at((-W / long) * 0.5, W * 1.08))} ${P2(at(0.02, W * 1.05))}`;
      const up = side(1),
        lo = side(-1);
      for (const [p, c1, tip, c2, no] of up) D += `L${P2(p)}Q${P2(c1)} ${P2(tip)}Q${P2(c2)} ${P2(no)}`;
      const tip = at(L * (1 + 0.06 * noise(t * 9, seed + k)), 0);
      D += `Q${P2(at(L * 0.86, W * 0.3))} ${P2(tip)}Q${P2(at(L * 0.86, -W * 0.3))} ${P2(lo.length ? lo.at(-1)[4] : at(L * 0.6, -W * 0.4))}`;
      for (const [p, c1, t2, c2, no] of lo.reverse()) D += `L${P2(no)}Q${P2(c2)} ${P2(t2)}Q${P2(c1)} ${P2(p)}`;
      D += `L${P2(at(0.02, -W * 1.05))}C${P2(at((-W / long) * 0.5, -W * 1.08))} ${P2(at((-W / long) * 1.12, -W * 0.75))} ${P2(at((-W / long) * 1.12, 0))}Z`;
      this.put(
        `<path d="${D}" fill="${color}" ${ink ? `stroke="${INK}" stroke-width="${clamp(wide * 0.075, 1.8, 3.6).toFixed(1)}" stroke-linejoin="round"` : ''}/>`,
      );
    };
    const strokes = (L, W, color, n, k) => {
      let D = '';
      for (let i = 0; i < n; i++) {
        const v = (((i + 0.5) / n) * 2 - 1) * W,
          u = 0.06 + 0.5 * rnd(i, seed + k) + ((t * 1.3 + rnd(i, seed + k + 1)) % 1) * 0.22,
          e = Math.min(L, u + 0.1 + 0.16 * rnd(i, seed + k + 2));
        if (u > L * 0.8) continue;
        const z = w => at(w, v * (1 - w / L) ** 0.6 + v * 0.1),
          m = z((u + e) / 2);
        D += `M${P2(z(u))}Q${P2(m)} ${P2(z(e))}`;
      }
      this.put(
        `<path d="${D}" fill="none" stroke="${color}" stroke-width="${clamp(wide * 0.05, 1.2, 3).toFixed(1)}" stroke-linecap="round"/>`,
      );
    };
    return this.fade(a, () => {
      flame(1, wide * 1.35, '#e03e1c', 1, 5, true);
      strokes(0.95, wide * 1.12, '#9c2412', 15, 40);
      flame(0.76, wide * 1.02, '#ff8a1f', 2, 4);
      strokes(0.72, wide * 0.84, '#d9541a', 11, 50);
      flame(0.53, wide * 0.74, '#ffc933', 3, 3);
      strokes(0.46, wide * 0.54, '#f08c00', 6, 60);
      flame(0.3, wide * 0.46, '#fff6cf', 4, 2);
      for (let i = 0; i < 7; i++) {
        const u = (rnd(i, seed + 4) + t * (0.8 + 0.5 * rnd(i, seed + 5))) % 1,
          c = [0.45 + 0.75 * u, (i % 2 ? 1 : -1) * wide * (0.95 + 0.6 * u + 0.3 * rnd(i, seed + 6))],
          r = wide * 0.2 * (1 - u) + 1.5,
          l = (r * 3.2) / long;
        this.put(
          `<path d="M${P2(at(c[0] - l * 0.4, c[1]))}Q${P2(at(c[0], c[1] + r * 1.4))} ${P2(at(c[0] + l, c[1]))}Q${P2(at(c[0], c[1] - r * 1.4))} ${P2(at(c[0] - l * 0.4, c[1]))}Z" fill="${i % 3 ? '#ff8a1f' : '#ffc933'}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>`,
        );
      }
      this.sparks(x, y, to, t, { n: 16, far: long * 1.2, wide: 34 });
    });
  }
  /** Bits thrown off: short pen dashes that slow down and drop. once: a single throw, u = t from 0 to 1. */
  sparks(
    x,
    y,
    to,
    t,
    { n = 24, far = 220, wide = 60, a = 1, seed = 8, colors = ['#f08c00', INK, '#e03e1c'], once = false } = {},
  ) {
    if (!once) t = on(t);
    for (let i = 0; i < n; i++) {
      const u = once
        ? clamp(t * (0.7 + 0.6 * rnd(i, seed + 3)))
        : (rnd(i, seed) + t * (0.7 + 1.1 * rnd(i, seed + 1))) % 1;
      if (u >= 1) continue;
      const q = ((to + (rnd(i, seed + 2) - 0.5) * 2 * wide) * Math.PI) / 180,
        R = far * (0.35 + 0.65 * rnd(i, seed + 4)),
        p = pop(u) * R,
        o = pop(Math.max(0, u - 0.07)) * R,
        y2 = 40 * u * u;
      this.line(
        [
          [x + Math.cos(q) * o, y + Math.sin(q) * o + y2],
          [x + Math.cos(q) * p, y + Math.sin(q) * p + y2],
        ],
        colors[i % 3],
        1.2 + 2.2 * (1 - u),
        a,
      );
    }
    return this;
  }
  /** One moment of force, comic style: a jagged flash in ink, strokes shooting out, a broken ring. u runs 0 to 1. */
  burst(x, y, u, size = 240) {
    if (u <= 0 || u >= 1) return this;
    this.shake = Math.max(this.shake, 11 * (1 - u) ** 2);
    const w = on(u * 0.8) / 0.8,
      jag = (R, k, n = 13) =>
        Array.from({ length: n * 2 }, (_, i) => {
          const q = (i / n) * Math.PI + k,
            r = R * (i % 2 ? 0.52 + 0.1 * rnd(i, k) : 0.85 + 0.4 * rnd(i, k + 7));
          return [x + Math.cos(q) * r, y + Math.sin(q) * r];
        });
    if (u < 0.42) {
      const R = size * (0.34 + 0.5 * pop(u * 3)) * (1 - ease((u - 0.26) / 0.16));
      if (R > 6)
        this.poly(
          jag(R, Math.floor(w * 10)),
          '#ffc933',
          `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`,
        ).poly(jag(R * 0.62, Math.floor(w * 10) + 3), CREAM);
    }
    for (let i = 0; i < 22; i++) {
      const q = (i / 22) * 6.2832 + 0.1 * noise(i, 5),
        r = size * (0.45 + 1 * pop(u)),
        l = size * 0.42 * (1 - u) * (i % 2 ? 0.5 : 1);
      this.line(
        [
          [x + Math.cos(q) * r, y + Math.sin(q) * r],
          [x + Math.cos(q) * (r + l), y + Math.sin(q) * (r + l)],
        ],
        i % 3 ? INK : '#f08c00',
        1 + 3 * (1 - u),
      );
    }
    return this.sparks(x, y, 0, u, { n: 26, far: size * 1.2, wide: 180, once: true });
  }
  /** Speed lines rushing out from (x, y), as in a comic. */
  rush(x, y, t, a = 1, { n = 44, color = CREAM, from = 100 } = {}) {
    if (a < 0.02) return this;
    t = on(t, 15);
    for (let i = 0; i < n; i++) {
      const q = rnd(i, 31) * 6.2832,
        u = (rnd(i, 32) + t * (1 + rnd(i, 33))) % 1,
        r = from + 560 * u * u,
        l = 26 + 170 * u * u,
        w = 0.8 + 2.6 * u,
        c = Math.cos(q),
        s = Math.sin(q);
      this.poly(
        [
          [x + c * r, y + s * r],
          [x + c * (r + l) - s * w, y + s * (r + l) + c * w],
          [x + c * (r + l) + s * w, y + s * (r + l) - c * w],
        ],
        color,
        see('fill', a * clamp(u * 3)),
      );
    }
    return this;
  }
  /** A shooting star: one tapered brush stroke with a drawn star at its head. u: how far along from p to q; past 1 it dries up. */
  streak(p, q, u, { long = 0.4, width = 5, color = '#ffc933', ink = false } = {}) {
    if (u <= 0 || u >= 1.5) return this;
    const h = Math.min(u, 1),
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l],
      g = Math.max(0, h - long) + (u > 1 ? (u - 1) * 2 * long : 0),
      H = [lerp(p[0], q[0], h), lerp(p[1], q[1], h)],
      T = [lerp(p[0], q[0], g), lerp(p[1], q[1], g)],
      tail = (w, c, o = '') =>
        this.poly(
          [
            T,
            [H[0] - d[1] * w, H[1] + d[0] * w],
            [H[0] + d[0] * w * 1.6, H[1] + d[1] * w * 1.6],
            [H[0] + d[1] * w, H[1] - d[0] * w],
          ],
          c,
          o,
        );
    tail(width, color, ink ? `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"` : '');
    tail(width * 0.45, CREAM);
    if (u < 1.2) {
      const R = width * 2.3 * (1 + 0.15 * noise(on(u, 20) * 30, 2)),
        S = Array.from({ length: 8 }, (_, i) => {
          const w = (i / 8) * 6.2832 + 0.4,
            r = i % 2 ? R * 0.34 : R;
          return [H[0] + Math.cos(w) * r, H[1] + Math.sin(w) * r];
        });
      this.poly(S, CREAM, ink ? `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"` : '');
    }
    return this;
  }
  /** Earth in flat paint and pen: sea, land, grid, hatched night side. spin in degrees. lean: tips the north to the right, in degrees. sun: the direction the light comes from on the page (0 right, 180 left); its far half is then the night. */
  globe(x, y, r, spin, { lean = 0, sun = null } = {}) {
    const R = Math.PI / 180,
      P = (lo, la) => {
        const a = (lo + spin) * R,
          b = la * R,
          X = Math.cos(b) * Math.sin(a),
          Y = Math.sin(b),
          Z = Math.cos(b) * Math.cos(a),
          c = Math.cos(0.35),
          s = Math.sin(0.35);
        return [X, Y * c - Z * s, Y * s + Z * c];
      },
      cl = Math.cos(lean * R),
      sl = Math.sin(lean * R),
      page = p => [x + (p[0] * cl + p[1] * sl) * r, y - (p[1] * cl - p[0] * sl) * r],
      K = clamp(r / 90, 0.4, 1.2);
    this.dot(x, y, r, '#4a9fe0');
    const arc = g => {
      let run = [];
      for (let i = 0; i <= 40; i++) {
        const q = P(...g(i / 40));
        if (q[2] > 0) run.push(page(q));
        else {
          if (run.length > 1) this.line(run, '#1f5f9c', 1.2 * K, 0.55);
          run = [];
        }
      }
      if (run.length > 1) this.line(run, '#1f5f9c', 1.2 * K, 0.55);
    };
    for (let i = 0; i < 12; i++) arc(u => [i * 30, -90 + 180 * u]);
    for (const l of [-60, -30, 0, 30, 60]) arc(u => [360 * u, l]);
    for (const L of LAND) {
      const Q = [];
      L.forEach((p, i) => {
        const n = L[(i + 1) % L.length];
        for (let k = 0; k < 5; k++)
          Q.push(
            P(lerp(p[0], n[0], k / 5) + noise(i * 5 + k, 4) * 2.5, lerp(p[1], n[1], k / 5) + noise(i * 5 + k, 9) * 2.5),
          );
      });
      if (!Q.some(q => q[2] > 0)) continue;
      this.poly(
        Q.map(q => {
          if (q[2] >= 0) return page(q);
          const l = Math.hypot(q[0], q[1]) || 1;
          return page([q[0] / l, q[1] / l]);
        }),
        '#7cc06c',
      );
      let run = [];
      for (const q of [...Q, Q[0], null]) {
        if (q && q[2] >= 0) run.push(page(q));
        else {
          if (run.length > 2) this.pen(run, INK, 2.1 * K, 3, 1, 0.6 * K);
          run = [];
        }
      }
    }
    const h = { gap: 5.4 * K, width: 1.4 * K, turn: -46 };
    if (sun !== null)
      return this.hatch(x, y, r, '#14304f', { ...h, turn: sun + 90, from: 0.02 })
        .hatch(x, y, r, '#14304f', { ...h, turn: sun + 40, from: 0.3, seed: 4 })
        .pen(circle(x, y, r), INK, 3.2 * K, 2, 1, K, true);
    return this.hatch(x, y, r, '#14304f', { ...h, from: 0.22 })
      .hatch(x, y, r, '#14304f', { ...h, from: 0.58, turn: 24, seed: 4 })
      .line(
        [
          [x - r * 0.74, y - r * 0.28],
          [x - r * 0.6, y - r * 0.52],
          [x - r * 0.4, y - r * 0.69],
        ],
        CREAM,
        5 * K,
      )
      .pen(circle(x, y, r), INK, 3.2 * K, 2, 1, K, true);
  }
}
/** Points around a circle. */
export const circle = (x, y, r, n = 24) =>
  Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * r, y + Math.sin((i / n) * 6.2832) * r]);
