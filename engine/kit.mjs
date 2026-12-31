// The drawing kit. A drawing file is `export default d => { ... }`; every method adds real Excalidraw shapes.
// Canvas: x right, y down, in pixels. Later calls draw on top.
import { rig } from './parts.mjs';
import { LOGOS } from './logos.mjs';
import { Scene3, linkOutline, roundRect, spokes } from './scene.mjs';
import { icon } from './props.mjs';
import { options } from './names.mjs';
export { linkOutline, roundRect, spokes };
export const THEMES = {
  light: {
    bg: '#ffffff',
    ink: '#1e1e1e',
    soft: '#f1f3f5',
    accent: '#6741d9',
    accentSoft: '#d0bfff',
    mute: '#5c636a',
    bad: '#c92a2a',
    good: '#2b7a3d',
  },
  dark: {
    bg: '#191919',
    ink: '#e9e9e7',
    soft: '#2a2a2a',
    accent: '#b9a7ff',
    accentSoft: '#3a3358',
    mute: '#a5a5a0',
    bad: '#ff8f85',
    good: '#7fd69a',
  },
};
/** Excalidraw's own colors: [line, fill]. Lines are its darker shades, so words in them stay readable. */
const named = o =>
  new Proxy(o, {
    get(t, k) {
      if (typeof k === 'string' && !(k in t) && k !== 'toJSON' && k !== 'then')
        throw Error(`There is no color called \"${k}\". There is: ${Object.keys(t).join(', ')}.`);
      return t[k];
    },
  });
const logoKey = n =>
  String(n)
    .toLowerCase()
    .replace(/\.(?=js\b)|[\s_-]|\.(com|dev|io|sh)$/g, '');
/** What a word looks like. The first that fits wins. */
const MEANS = Object.entries({
  person: 'you|user|customer|person|people|admin|visitor|client|team|human|developer',
  lock: 'auth|login|log in|sign.?in|password|permission|security|firewall|encrypt\\w*',
  key: 'api keys?|keys?|token|secrets?',
  phone: 'mobile|phone|ios|android',
  database: 'database|db|sql|storage|store|cache|warehouse|table|vector|memory|bucket',
  envelope: 'e?-?mails?|inbox|message|notification|newsletter',
  clock: 'cron|schedule\\w*|timer|time|clock|deadline|wait',
  warning: 'errors?|alert|warning|fail\\w*|incident',
  check: 'tests?|checks?|review|approve\\w*|validate|valid|done',
  chip: 'cpu|gpu|chip|model|llm|ai|inference|embedding\\w*',
  globe: 'internet|dns|domain|network|cdn',
  browser: 'browser|front.?end|website|page|ui|dashboard|site|app',
  gear: 'workers?|jobs?|queue|build|process\\w*|pipeline|service|engine|run|deploy\\w*',
  server: 'servers?|back.?end|api|host|rack|router|switch|load balancer|proxy|gateway|machine|computer|node',
  cloud: 'cloud|s3|cluster',
  page: 'files?|docs?|documents?|code|logs?|report|config|prompt|text|pdf|invoice|receipt',
  book: 'read|guide|manual|knowledge|library|wiki|docs',
  bulb: 'idea|plan|think\\w*|answer',
  certificate: 'certificate|license|contract',
}).map(([k, r]) => [k, new RegExp(`\\b(${r})s?\\b`, 'i')]);
export const PEN = named({
  blue: ['#1864ab', '#a5d8ff'],
  yellow: ['#a35200', '#ffec99'],
  green: ['#2b7a3d', '#b2f2bb'],
  red: ['#c92a2a', '#ffc9c9'],
  violet: ['#6741d9', '#d0bfff'],
  gray: ['#5c636a', '#ced4da'],
});
// ---- a light fill to its twin for a dark page. Not the same color dimmed: dim yellow is brown, dim red is mud.
// In OKLCH, where equal steps look equal, the hue stays, the color gets strong, and yellow is kept brighter than the rest.
const lin = v => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
  unlin = v => Math.round(255 * Math.max(0, Math.min(1, v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)));
const oklch = c => {
  const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(c.slice(i, i + 2), 16))),
    l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b),
    A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), Math.atan2(B, A)];
};
const fromOklch = ([L, C, h]) => {
  const A = C * Math.cos(h),
    B = C * Math.sin(h),
    l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3,
    m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3,
    s = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return (
    '#' +
    [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
      .map(v => unlin(v).toString(16).padStart(2, '0'))
      .join('')
  );
};
export const night = c => {
  const [, C, h] = oklch(c),
    near = at => Math.max(0, Math.cos(h - at)) ** 3,
    warm = near(1.6),
    red = near(0.33),
    leaf = near(2.6);
  return C < 0.02
    ? fromOklch([0.44, C, h])
    : fromOklch([
        0.5 + 0.25 * warm + 0.028 * red - 0.035 * leaf,
        0.1 + 0.035 * warm + 0.045 * red,
        h - 0.24 * warm + 0.1 * red,
      ]);
}; // yellow also leans to gold: straight yellow goes green in the dark
/** The same colors for a dark page: bright lines, and the light fills through `night`. */
export const PEN_DARK = named(
  Object.fromEntries(
    Object.entries({
      blue: '#7cc8ff',
      yellow: '#f5c84c',
      green: '#5fd39a',
      red: '#ff8a7a',
      violet: '#b9a7ff',
      gray: '#a5a5a0',
    }).map(([k, line]) => [k, [line, night(PEN[k][1])]]),
  ),
);
export const FONT = { hand: 5, normal: 6, code: 8 };
/** Excalifont widths, space to ~, in 1/100 em. Lets the kit wrap words and place labels before a browser is open. */
const WIDTHS =
  '40 31 37 78 72 93 72 22 44 40 52 55 26 41 27 56 66 43 70 61 58 62 64 56 64 63 26 30 55 55 55 47 83 68 76 63 78 71 66 78 57 54 57 61 54 77 63 77 70 77 74 62 86 73 59 79 63 56 83 47 59 50 51 67 60 58 55 50 60 54 50 55 57 24 33 53 22 66 53 60 54 54 41 54 55 55 52 69 59 53 57 50 30 54 67'
    .split(' ')
    .map(Number);
export const measure = (text, size = 20) =>
  Math.max(
    ...String(text)
      .split('\n')
      .map(l => ([...l].reduce((s, ch) => s + (WIDTHS[ch.charCodeAt(0) - 32] ?? 60), 0) * size) / 100),
  );
/** Break text into lines no wider than width. */
export const wrap = (text, width, size = 20) =>
  String(text)
    .split('\n')
    .map(l => {
      const out = [''];
      for (const w of l.split(' ')) {
        const t = out.at(-1) ? out.at(-1) + ' ' + w : w;
        if (measure(t, size) > width && out.at(-1)) out.push(w);
        else out[out.length - 1] = t;
      }
      return out.join('\n');
    })
    .join('\n');
const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export const mix = (a, b, t) =>
  '#' +
  hex(a)
    .map((v, i) =>
      Math.round(v + (hex(b)[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
export const lerp = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
/** Repeatable random numbers, so a redraw doesn't change the picture. */
export const rng =
  (s = 1) =>
  () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
/** Points of a circle or arc. Angles in degrees, y down, so 90 is the bottom. */
export const arc = (cx, cy, rx, ry = rx, a0 = 0, a1 = 360, n = 32) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
/** Map (u,v) in 0..1 onto a slanted face given as [topLeft, topRight, bottomRight, bottomLeft]. For bricks, windows and signs in perspective. */
export const onQuad =
  ([a, b, c, e]) =>
  (u, v) =>
    lerp(lerp(a, b, u), lerp(e, c, u), v);
/** Gear outline around 0,0 with involute teeth, 20 degree pressure angle. Pitch radius is module * teeth / 2, so gears of one module mesh. ring: true gives the hole of a ring gear, whose teeth point inward. */
export const gearOutline = (teeth, module, { ring } = {}) => {
  const r = (module * teeth) / 2,
    rb = r * Math.cos((20 * Math.PI) / 180),
    inv = q => {
      const a = Math.acos(Math.min(1, rb / q));
      return Math.tan(a) - a;
    },
    lo = r - module * (ring ? 1 : 1.25),
    hi = r + module * (ring ? 1.25 : 1),
    at0 = Math.max(rb, lo),
    half = q => Math.max(0.12 / teeth, (Math.PI / 2 / teeth) * (ring ? 1.03 : 0.97) + inv(r) - inv(q)); // a little room between teeth, as real ones have
  const up = [
    [lo, half(at0)],
    [r, half(r)],
    [hi, half(hi)],
  ];
  return Array.from({ length: teeth }, (_, i) =>
    [...up.map(([q, h]) => [q, -h]), ...[...up].reverse()].map(([q, h]) => {
      const a = (i / teeth) * 2 * Math.PI + h;
      return [q * Math.cos(a), q * Math.sin(a)];
    }),
  ).flat();
};
/** The disc of a cycloidal drive: pins on a circle of radius R, pinR thick, moved off center by e. It has one lobe fewer than there are pins. */
export const cycloidOutline = (pins, R, pinR, e, n = pins * 12) => {
  const N = pins;
  if (e * N >= R)
    throw Error(
      `cycloid: e must be under R / pins, here ${(R / N).toFixed(2)}. Try e = ${((R / N) * 0.6).toFixed(2)}.`,
    );
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * 2 * Math.PI,
      k = Math.atan2(Math.sin((1 - N) * t), R / (e * N) - Math.cos((1 - N) * t));
    return [
      R * Math.cos(t) - pinR * Math.cos(t + k) - e * Math.cos(N * t),
      -R * Math.sin(t) + pinR * Math.sin(t + k) + e * Math.sin(N * t),
    ];
  });
};
export const circle = (r, n = 36, cx = 0, cy = 0) => arc(cx, cy, r, r, 0, 360, n).slice(0, -1);
export const rect = (x, y, w, h) => [
  [x, y],
  [x + w, y],
  [x + w, y + h],
  [x, y + h],
];
const area = p =>
  p.reduce((s, [x, y], i) => {
    const [a, b] = p[(i + 1) % p.length];
    return s + x * b - a * y;
  }, 0) / 2;
function clipPoly(p, [x0, y0, x1, y1]) {
  for (const [ax, lim, s] of [
    [0, x0, 1],
    [0, x1, -1],
    [1, y0, 1],
    [1, y1, -1],
  ]) {
    const out = [],
      ok = q => (q[ax] - lim) * s >= 0;
    p.forEach((q, i) => {
      const r = p[(i + 1) % p.length],
        a = ok(q),
        b = ok(r);
      if (a) out.push(q);
      if (a !== b) out.push(lerp(q, r, (lim - q[ax]) / (r[ax] - q[ax])));
    });
    if (!(p = out).length) return p;
  }
  return p;
}

/** Color names people reach for, and the nearest one here. */
const NEAR = {
  orange: 'yellow',
  gold: 'yellow',
  brown: 'yellow',
  amber: 'yellow',
  purple: 'violet',
  indigo: 'violet',
  magenta: 'violet',
  pink: 'red',
  crimson: 'red',
  grey: 'gray',
  silver: 'gray',
  lightgray: 'gray',
  lightgrey: 'gray',
  darkgray: 'gray',
  steel: 'gray',
  metal: 'gray',
  black: 'ink',
  white: 'bg',
  cyan: 'blue',
  teal: 'blue',
  navy: 'blue',
  lightblue: 'blue',
  darkblue: 'blue',
  skyblue: 'blue',
  lime: 'green',
  olive: 'green',
  lightgreen: 'green',
  darkgreen: 'green',
};
/** The same name always gets the same wobble, so a redraw only changes what you changed. */
const seedOf = id => {
  let h = 7;
  for (const ch of id) h = (Math.imul(h, 31) + ch.charCodeAt(0)) | 0;
  return (h & 0x7ffffffe) + 1;
};

export class Kit {
  constructor(theme) {
    this.only = theme;
    this.els = [];
    this.by = {};
    this.n = 0;
    this.groups = [];
    this.meta = { look: 'sketch', theme: 'light', rules: {}, pad: 24 };
    this.c = THEMES.light;
    this.pen = PEN;
  }
  /** Outlines and small helpers, for a drawing file that can be anywhere: const { linkOutline, circle } = d.h. */
  get h() {
    return { linkOutline, roundRect, spokes, circle, rect, arc, gearOutline, cycloidOutline, measure, wrap, lerp, mix };
  }
  /** message (required), theme 'light'|'dark', bg, rules, pad, clip [x0,y0,x1,y1] cuts filled shapes at a picture's edge. */
  setup(o) {
    const own = o.theme || 'light';
    Object.assign(this.meta, o);
    if (this.only && this.only !== own) {
      this.meta.theme = this.only;
      this.twin = this.only === 'dark';
      const { bg, colors, ...rest } = o;
      o = rest;
    } // redrawn for the other page: its own page colors don't apply
    this.c = { ...THEMES[this.meta.theme], ...(o.colors || {}) };
    if (o.bg) this.c.bg = o.bg;
    this.pen = this.meta.theme === 'dark' ? PEN_DARK : PEN;
    return this.c;
  }
  /** 'blue' or 'ink' to a color of this theme. i: 0 line, 1 fill. */
  col(v, i = 0) {
    if (typeof v !== 'string') return v;
    if (v in this.pen) return this.pen[v][i];
    if (v in this.c) return this.c[v];
    if (/^[a-z]+$/i.test(v) && !['transparent', 'none'].includes(v)) {
      const to = NEAR[v.toLowerCase()];
      if (!to)
        throw Error(
          `There is no color called "${v}". There is: ${Object.keys(this.pen).join(', ')}, ink, mute, bg, or a hex color such as #1864ab.`,
        );
      (this.meta.tips ??= []).push(
        `There is no color called ${v}: ${to} was used. There is ${Object.keys(this.pen).join(', ')}, ink, mute, bg, or a hex color.`,
      );
      return this.col(to, i);
    }
    if (i && this.twin && /^#[0-9a-f]{6}$/i.test(v)) {
      const [L, C] = oklch(v);
      if (L > 0.78 && C > 0.02) return night(v);
    }
    /* a pale color of the drawing's own */ return v;
  }
  add(e) {
    const seen =
        this.log && ['text', 'math'].includes(e.type) && this.note('words', e.text ?? e.tex, { color: e.strokeColor }),
      q = this.edits && this.ed(e.id, e.text, e.tex);
    if (q) {
      if (seen) seen.now = q.text ?? q.tex;
      const { text, tex, color, size, dx = 0, dy = 0, hide } = q;
      e = {
        ...e,
        x: e.x + dx,
        y: e.y + dy,
        ...(e.points && (dx || dy) ? { points: e.points.map(([x, y]) => [x + dx, y + dy]) } : {}),
        ...(text != null && e.type === 'text' ? { text: String(text) } : {}),
        ...(tex && e.type === 'math' ? { tex } : {}),
        ...(color ? (e.type === 'math' ? { color } : { strokeColor: color }) : {}),
        ...(size ? (e.type === 'math' ? { size } : e.type === 'text' ? { fontSize: size } : {}) : {}),
        ...(hide ? { hide } : {}),
      };
    }
    if (e.type === 'line' || e.type === 'arrow') {
      const { color, width, dash, ...r } = e;
      e = {
        ...r,
        ...(color ? { strokeColor: color } : {}),
        ...(width ? { strokeWidth: width } : {}),
        ...(dash ? { strokeStyle: 'dashed' } : {}),
      };
    } // the short names work for every line
    for (const [k, i] of [
      ['strokeColor', 0],
      ['backgroundColor', 1],
      ['color', 0],
    ])
      if (k in e) e[k] = this.col(e[k], i);
    e.id ??= `${e.type}${++this.n}`;
    if (this.by[e.id]) throw Error(`Two elements are called "${e.id}"`);
    const el = {
      strokeColor: this.c.ink,
      strokeWidth: 2,
      roughness: 1,
      fillStyle: 'solid',
      seed: this.live && e.points ? 7 : seedOf(e.id),
      ...e,
      /* a turning drawing gains and loses strokes: one seed for all keeps the wobble still */ ...(this.groups.length
        ? { groupIds: [...this.groups].reverse() }
        : {}),
    };
    if (this.mark) (this.marks ??= {})[el.id] = this.mark;
    this.els.push(el);
    this.by[el.id] = el;
    return el.id;
  }
  /** The edits saved for any of these names. */
  ed(...names) {
    let r = null;
    for (const n of names)
      if (n != null && this.edits && Object.hasOwn(this.edits, n) && !['view', 'sliders'].includes(n)) {
        (this.used ??= new Set()).add(n);
        r = { ...r, ...this.edits[n] };
      }
    return r;
  }
  /** Draw without looking for edits or naming things: the caller has done that. */
  quiet(fn) {
    const { edits, log } = this;
    this.edits = this.log = null;
    try {
      return fn();
    } finally {
      Object.assign(this, { edits, log });
    }
  }
  /** For `parts` and the page: what is called what, and on which line of the drawing file. */
  note(kind, name, o) {
    if (Error.stackTraceLimit < 40) Error.stackTraceLimit = 40;
    /* a helper inside joints is more than 10 calls deep */ const at = Error()
      .stack.split('\n')
      .find(l => l.includes(this.file));
    const r = {
      kind,
      name,
      line: +at?.slice(at.indexOf(this.file) + this.file.length).match(/:(\d+)/)?.[1] || 0,
      ...o,
    };
    this.log.push(r);
    return r;
  }
  /** What is left after the hidden things, and the arrows tied to them, are gone. */
  shown() {
    return this.edits ? this.els.filter(e => !e.hide && !this.by[e.from]?.hide && !this.by[e.to]?.hide) : this.els;
  }
  /** Ink for words on a fill: this page's own, or black where that would be hard to read. */
  onFill(f) {
    if (this.meta.theme !== 'dark' || !/^#[0-9a-f]{6}$/i.test(f)) return this.c.ink;
    const lum = c => {
      const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(c.slice(i, i + 2), 16)));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05;
    };
    return lum(this.c.ink) / lum(f) >= Math.min(4.5, lum(f) / lum('#111111')) ? this.c.ink : '#111111';
  }
  /** The ink that reads at a point: words may lie on a filled shape. */
  inkAt(x, y) {
    if (this.meta.theme !== 'dark') return this.c.ink;
    const e = this.els.findLast(e => {
      if (e.fillStyle !== 'solid' || !/^#[0-9a-f]{6}$/i.test(e.backgroundColor || '') || e.opacity < 60) return false;
      const P = e.points || [
          [e.x, e.y],
          [e.x + e.width, e.y + e.height],
        ],
        X = P.map(p => p[0]),
        Y = P.map(p => p[1]);
      return x >= Math.min(...X) && x <= Math.max(...X) && y >= Math.min(...Y) && y <= Math.max(...Y);
    });
    return e ? this.onFill(e.backgroundColor) : this.c.ink;
  }
  /** Everything drawn inside fn moves as one in Excalidraw. */
  group(name, fn) {
    this.groups.push(`${name}-${++this.n}`);
    try {
      return fn();
    } finally {
      this.groups.pop();
    }
  }

  // ---- 2D shapes. text fits inside; the checker says so if it doesn't.
  shape(type, id, x, y, w, h, text, { fill = this.c.soft, size = 20, color, font = 'hand', hatch, ...o } = {}) {
    if (
      ![x, y, w, h].every(Number.isFinite) ||
      (id != null && typeof id !== 'string') ||
      (text != null && typeof text === 'object')
    )
      throw Error(
        `box, ellipse and diamond take (id, x, y, width, height, words, { fill, size }). Got (${[id, x, y, w, h, text].map(q => JSON.stringify(q)).join(', ')}).`,
      );
    const q = this.ed(id, text);
    if (this.log) this.note('shape', id ?? text, { fill: q?.fill ?? q?.color ?? fill, now: q?.text ?? text });
    if (q) {
      x = (q.x ?? x) + (q.dx || 0);
      y = (q.y ?? y) + (q.dy || 0);
      w = q.w ?? w;
      h = q.h ?? h;
      text = q.text ?? text;
      fill = q.fill ?? q.color ?? fill;
      size = q.size ?? size;
      if (q.hide) o = { ...o, hide: true };
    }
    const { stroke, width, dash, ...r } = o;
    o = {
      ...r,
      ...(stroke ? { strokeColor: stroke } : {}),
      ...(width ? { strokeWidth: width } : {}),
      ...(dash ? { strokeStyle: 'dashed' } : {}),
    };
    return this.quiet(() =>
      this.add({
        type,
        id,
        x,
        y,
        width: w,
        height: h,
        backgroundColor: fill,
        ...(hatch ? { fillStyle: 'hachure' } : {}),
        ...(type === 'rectangle' ? { roundness: { type: 3 } } : {}),
        ...o,
        ...(text
          ? {
              label: {
                text,
                fontSize: size,
                fontFamily: FONT[font],
                strokeColor: this.col(color) || this.onFill(this.col(fill, 1)),
              },
            }
          : {}),
      }),
    );
  }
  box(...a) {
    return this.shape('rectangle', ...a);
  }
  ellipse(...a) {
    return this.shape('ellipse', ...a);
  }
  diamond(...a) {
    return this.shape('diamond', ...a);
  }
  /** A background area that holds other shapes. */
  zone(id, x, y, w, h, title, o = {}) {
    const r = this.box(id, x, y, w, h, '', {
      fill: 'transparent',
      strokeStyle: 'dashed',
      strokeColor: this.c.mute,
      zone: true,
      ...o,
    });
    if (title) this.text(x + 16, y + 12, title, { size: 18, color: this.c.mute, on: [id] });
    return r;
  }
  /** along: [p, q] lays the words on that line, just above it. */
  text(
    x,
    y,
    text,
    { size = 20, color = this.inkAt(x, y + size / 2), font = 'hand', align = 'left', along, wrap: room, ...o } = {},
  ) {
    if (room) text = wrap(text, room, size);
    if (along) {
      let [p, q] = along;
      if (q[0] < p[0]) [p, q] = [q, p];
      const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1,
        n = [(q[1] - p[1]) / L, -(q[0] - p[0]) / L],
        h = size * 1.25 * String(text).split('\n').length,
        k = h / 2 + 4;
      [x, y, align, o.angle] = [
        (p[0] + q[0]) / 2 + n[0] * k,
        (p[1] + q[1]) / 2 + n[1] * k - h / 2,
        'center',
        Math.atan2(q[1] - p[1], q[0] - p[0]),
      ];
    }
    return this.add({
      type: 'text',
      x,
      y,
      text,
      fontSize: size,
      strokeColor: color,
      fontFamily: FONT[font],
      textAlign: align,
      _align: align,
      ...o,
    });
  }
  title(text, x = 40, y = 20, o = {}) {
    if (this.live?.phone) (this.words ??= { titles: [], labels: [], notes: [] }).titles.push(text);
    const e = this.text(x, y, text, { size: 32, ...o });
    if (this.live?.phone) this.by[e?.id ?? e].page = true;
    return e;
  }
  /** Real math from LaTeX. x is the center unless center:false. */
  /** An equation at x, y (y is its top). d.math('box id', tex) puts it exactly in the middle of that shape. */
  math(x, y, tex, o = {}) {
    if (typeof x === 'string') {
      const s = this.by[x],
        q = tex || {},
        size = q.size ?? 24;
      if (!s) throw Error(`d.math: no shape called "${x}". Draw the shape first.`);
      return this.math(s.x + s.width / 2, s.y + s.height / 2 - (this.texSize?.(y, size).h ?? size * 1.2) / 2, y, {
        on: [x],
        ...q,
      });
    }
    const { size = 24, color = this.c.ink, center = true, ...r } = o;
    return this.add({ type: 'math', x, y, tex, size, color, center, ...r });
  }
  /** Open line through points. smooth:true curves it. */
  line(pts, { smooth, ...o } = {}) {
    return this.add({
      type: 'line',
      points: pts,
      art: true,
      backgroundColor: 'transparent',
      ...(smooth ? { roundness: { type: 2 } } : {}),
      ...o,
    });
  }
  /** Filled freeform shape. stroke:null means no outline. */
  poly(pts, { fill = this.c.soft, stroke = this.c.ink, width = 2, smooth, ...o } = {}) {
    fill = this.col(fill, 1);
    stroke = this.col(stroke);
    if (this.meta.clip) pts = clipPoly(pts, this.meta.clip);
    if (pts.length < 3) return null;
    if (o.hatch ?? false) {
      delete o.hatch;
      this.poly(pts, { fill: this.c.bg, stroke: null, smooth });
      o.fillStyle = 'hachure';
    } // the plain copy underneath hides what is behind; hatching alone is see-through
    return this.add({
      type: 'line',
      points: [...pts, pts[0]],
      art: true,
      closed: true,
      backgroundColor: fill,
      strokeColor: stroke || (fill === 'transparent' ? this.c.bg : fill),
      strokeWidth: stroke ? width : o.fillStyle === 'hachure' ? 1.5 : 1,
      roughness: stroke ? 1 : 0,
      ...(smooth ? { roundness: { type: 2 } } : {}),
      ...o,
    });
  }
  circle(cx, cy, r, o = {}) {
    if (o.hatch) this.circle(cx, cy, r, { ry: o.ry, fill: this.c.bg, stroke: null });
    return this.add({
      type: 'ellipse',
      x: cx - r,
      y: cy - (o.ry ?? r),
      width: 2 * r,
      height: 2 * (o.ry ?? r),
      art: true,
      backgroundColor: o.fill ?? this.c.soft,
      strokeColor: o.stroke === null ? this.col(o.fill, 1) : (o.stroke ?? this.c.ink),
      strokeWidth: o.width ?? 2,
      ...(o.hatch ? { fillStyle: 'hachure' } : {}),
      ...(o.opacity ? { opacity: o.opacity } : {}),
      ...(o.roughness != null ? { roughness: o.roughness } : {}),
    });
  }
  /** Soft light: a few see-through circles. Only for pictures. */
  glow(cx, cy, r, color, strength = 5) {
    for (let k = 1; k > 0.2; k -= 0.1)
      this.poly(arc(cx, cy, r * k, r * k, 0, 360, 30).slice(0, -1), {
        fill: color,
        stroke: null,
        opacity: strength,
        roughness: 0,
      });
  }

  // ---- connectors
  /** Attached arrow. sides ['right','left'], via [[x,y]], or route:'elbow' for a clean right-angle path. */
  arrow(from, to, o = {}) {
    const word = o.label?.text ?? o.label,
      name = o.id || word || `${from} to ${to}`,
      q = this.ed(name);
    if (this.log) this.note('arrow', name, { text: word });
    if (q) {
      const { text, ...r } = q;
      o = { ...o, ...r, ...(text != null ? { label: text } : {}) };
    }
    return this.quiet(() => this.add({ type: 'arrow', from, to, ...o }));
  }
  /** Unattached arrow through points: forces, motion, axes. */
  freeArrow(pts, { smooth, ...o } = {}) {
    return this.add({ type: 'arrow', points: pts, free: true, ...(smooth ? { roundness: { type: 2 } } : {}), ...o });
  }
  /** A label with a thin line to the exact point it names. The words go on the side away from the target, unless you set side. */
  callout(label, at, to, { side = to[0] > at[0] + 4 ? 'left' : 'right', size = 20, color = this.c.ink, ...o } = {}) {
    const q = this.ed(label);
    if (this.log) this.note('words', label, { color });
    if (q) {
      if (q.hide) return null;
      label = q.text ?? label;
      color = q.color ?? color;
      size = q.size ?? size;
      side = q.side ?? side;
      at = [at[0] + (q.dx || 0), at[1] + (q.dy || 0)];
    }
    const lines = label.split('\n').length,
      h = size * 1.25 * lines;
    return this.quiet(() => {
      this.text(side === 'right' ? at[0] + 8 : at[0] - 8, at[1] - h / 2, label, {
        size,
        color,
        align: side === 'right' ? 'left' : 'right',
        ...o,
      });
      this.line([at, to], { strokeWidth: 1, strokeColor: color, roughness: 0 });
      return this.circle(to[0], to[1], 3.5, { fill: color, stroke: null });
    });
  }
  /** Dimension line from p to q, pushed sideways by off pixels, with witness lines. */
  dim(p, q, label, off = 30, { color = this.c.mute, size = 18 } = {}) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L],
      at = (z, k) => [z[0] + n[0] * k, z[1] + n[1] * k],
      s = Math.sign(off);
    for (const z of [p, q])
      this.line([at(z, 4 * s), at(z, off + 6 * s)], { strokeWidth: 1, strokeColor: color, roughness: 0 });
    this.freeArrow([at(p, off), at(q, off)], {
      startArrowhead: 'arrow',
      strokeWidth: 1,
      strokeColor: color,
      roughness: 0,
    });
    if (!label) return;
    const m = at(lerp(p, q, 0.5), off + 18 * s);
    return this.text(m[0], m[1] - size * 0.62, label, {
      size,
      color,
      align: Math.abs(n[0]) > 0.7 ? (n[0] * s > 0 ? 'left' : 'right') : 'center',
    });
  }

  /** A small picture of a thing: key, lock, server, page... Centered on x, y. */
  /** The picture a name asks for: the product's logo, or the icon of what it is. */
  pictureOf(name) {
    const w = String(name),
      key = logoKey(w);
    if (LOGOS[key]) return { logo: key };
    for (const [icon, r] of MEANS) if (r.test(w)) return { icon };
    const part = w
      .split(/[^\w.]+/)
      .map(logoKey)
      .find(k => LOGOS[k] && k.length > 3);
    return part ? { logo: part } : {};
  }
  /** A product's own logo, centered on x, y. */
  logo(name, x, y, size = 40, { color } = {}) {
    const key = logoKey(name),
      L = LOGOS[key];
    if (!L)
      throw Error(
        `There is no logo for "${name}". Use d.icon(...) or a card without one. There is: ${Object.keys(LOGOS).join(', ')}.`,
      );
    const v = c => '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'.indexOf(c),
      num = (s, i) => (v(s[i]) * 64 + v(s[i + 1])) / 4000 - 0.5;
    return this.group(`${key} logo`, () => {
      for (const [c, s] of L)
        this.poly(
          Array.from({ length: s.length / 4 }, (_, i) => [x + num(s, i * 4) * size, y + num(s, i * 4 + 2) * size]),
          { fill: color || c || this.c.ink, stroke: 'none', strokeColor: 'transparent', roughness: 0 },
        );
    });
  }
  /** A service or a part of a system: a box with its logo or icon, its name, and what it does. Arrows attach to it by id. */
  card(id, x, y, w, h, name, note, { logo, icon, fill = this.c.bg, size = 22, ...o } = {}) {
    if (logo === undefined && icon === undefined) ({ logo, icon } = this.pictureOf(name)); // none on purpose: icon: null
    const s = Math.min(44, h - 24),
      left = logo || icon ? x + s + 28 : x + 16,
      room = x + w - left - 10,
      rows = note ? wrap(note, room, 18).split('\n').length : 0,
      all = size * 1.25 + rows * 22.5,
      top = y + (h - all) / 2;
    const plain = fill === this.c.bg,
      dark = this.meta.theme === 'dark',
      pen = !plain && fill in this.pen && this.pen[fill],
      soft = dark ? this.c.soft : plain ? fill : mix(this.c.bg, pen ? pen[1] : fill, 0.5); // a dark tint turns muddy, so on a dark page the color goes in the outline
    this.box(id, x, y, w, h, '', { fill: soft, ...(dark ? { strokeColor: pen ? pen[0] : this.c.mute } : {}), ...o });
    if (logo) this.logo(logo, x + 16 + s / 2, y + h / 2, s);
    else if (icon) this.icon(icon, x + 16 + s / 2, y + h / 2, s * 1.15);
    this.text(left, top, name, { size, on: [id] });
    if (note)
      this.text(left, top + size * 1.25, note, {
        size: 18,
        color: plain || dark ? this.c.mute : this.c.ink,
        wrap: room,
        on: [id],
      });
  }
  icon(name, x, y, size, o) {
    const q = this.ed(name);
    if (this.log) this.note('icon', name, { fill: q?.color ?? o?.fill ?? 'yellow' });
    if (q) {
      if (q.hide) return null;
      x += q.dx || 0;
      y += q.dy || 0;
      o = { ...o, ...(q.fill || q.color ? { fill: q.fill || q.color } : {}) };
    }
    return icon(this, name, x, y, size, o);
  }
  /** Who sends what, when. who: ['Browser', { name, fill }]. steps, top to bottom: [from, to, words, { color, dash, icon }], { phase, note, color } a new stage, { at, text, color } something one of them does. */
  sequence(who, steps, { x = 40, y = 110, w = 1020, step = 52, size = 20 } = {}) {
    who = who.map(q => (typeof q === 'string' ? { name: q } : q));
    const pics = who.some(q => q.icon) ? 96 : 0;
    if (pics) y += pics;
    const phases = steps.some(s => s.phase),
      bw = Math.max(130, ...who.map(q => measure(q.name, size) + 44)),
      left = x + (phases ? 230 : 0) + bw / 2,
      right = x + w - bw / 2,
      at = who.map((_, i) => left + ((right - left) * i) / Math.max(1, who.length - 1));
    const find = n => {
        const i = who.findIndex(q => q.name === n || q.id === n);
        if (i < 0)
          throw Error(`sequence: nobody is called "${n}". There is ${who.map(q => q.id || q.name).join(', ')}.`);
        return i;
      },
      room = (right - left) / Math.max(1, who.length - 1),
      ids = who.map(
        (q, i) =>
          (q.icon && (this.icon(q.icon, at[i], y - 44, 84, { fill: q.fill || 'gray' }), 0)) ||
          this.box(q.id || `who-${i}`, at[i] - bw / 2, y, bw, 52, q.name, { fill: q.fill, size }),
      );
    const lines = who.map((_, i) =>
      this.line(
        [
          [at[i], y + 58],
          [at[i], y + 59],
        ],
        { strokeWidth: 1, strokeColor: this.c.mute, roughness: 0 },
      ),
    );
    let Y = y + 74,
      under = 0;
    for (const s of steps) {
      if (s.phase) {
        Y = Math.max(Y + 14, under + 14);
        if (Y > y + 100)
          this.line(
            [
              [x, Y],
              [x + w, Y],
            ],
            { strokeWidth: 1, strokeColor: this.c.mute, strokeStyle: 'dashed', roughness: 0, z: 1 },
          );
        const note = s.note ? wrap(s.note, 200, 18) : '';
        this.text(x, Y + 12, s.phase, { size: 22, color: s.color });
        if (note) this.text(x, Y + 42, note, { size: 18, color: this.c.mute });
        under = Y + 42 + (note ? note.split('\n').length * 22.5 : 0);
        Y += 6;
        continue;
      }
      if (!Array.isArray(s)) {
        const i = find(s.at),
          end = i === who.length - 1 && who.length > 1,
          t = wrap(s.text, room - 30, 18),
          n = t.split('\n').length;
        this.text(at[i] + (end ? -14 : 14), Y + 10, t, {
          size: 18,
          color: s.color || this.c.mute,
          align: end ? 'right' : 'left',
        });
        Y += n * 22.5 + 12;
        continue;
      }
      const [a, b, words, { color, dash, note, icon: pic } = {}] = s,
        i = find(a),
        j = find(b),
        k = Math.sign(j - i),
        t = wrap(words, room * Math.max(1, Math.abs(j - i)) - 24, size),
        h = t.split('\n').length * size * 1.25;
      if (!k) {
        this.text(at[i] + 52, Y + 16, t, { size, color });
        this.freeArrow(
          [
            [at[i] + 4, Y + 14],
            [at[i] + 40, Y + 14],
            [at[i] + 40, Y + 42],
            [at[i] + 4, Y + 42],
          ],
          { strokeColor: color, roughness: 0.5 },
        );
        Y += Math.max(step, h + 20);
        continue;
      }
      Y += Math.max(pic ? 62 : step, h + 18);
      const mid = (at[i] + at[j]) / 2,
        over = lines.filter((_, q) => q > Math.min(i, j) && q < Math.max(i, j));
      this.text(mid, Y - h - 5, t, { size, color, align: 'center', ...(over.length ? { overArt: true } : {}) });
      if (pic) this.icon(pic, mid - measure(t, size) / 2 - 28, Y - 28, 36, { fill: color || 'yellow' });
      this.freeArrow(
        [
          [at[i] + 4 * k, Y],
          [at[j] - 4 * k, Y],
        ],
        { strokeColor: color, strokeStyle: dash ? 'dashed' : undefined, roughness: 0.5 },
      );
      if (note) {
        const m = wrap(note, room - 24, 18);
        this.text(mid, Y + 5, m, { size: 18, color: this.c.mute, align: 'center' });
        Y += m.split('\n').length * 22.5;
      }
    }
    Y = Math.max(Y + 26, under + 8);
    lines.forEach((l, i) => {
      const e = this.by[l] || l;
      if (e.points)
        e.points = [
          [at[i], y + 58],
          [at[i], Y],
        ];
    });
    return { x: at, bottom: Y, ids };
  }

  // ---- 3D
  /** x right, y away from you, z up. See scene.mjs. Returns the camera: s.p(x,y,z) is a page point. */
  /** A machine from a list of ready-made parts, one per line. See parts.mjs. */
  machine(text) {
    rig(this, text);
  }
  scene3(o, fn) {
    if (typeof o === 'function') [o, fn] = [{}, o];
    o = options('scene3', o, this.meta) || {};
    const L = this.live,
      i = (this.scenes = (this.scenes ?? -1) + 1),
      old = L?.kept?.[i],
      flush = s => {
        const n = this.els.length;
        s.flush();
        if (L?.phone) for (const e of this.els.slice(n)) e.in = i; /* what belongs to this 3D picture */
      },
      q = this.edits?.[i ? `view${i + 1}` : 'view'];
    if (q) {
      const { flip, ...r } = q;
      o = { ...o, ...r };
      if (flip) o = { ...o, flip, yaw: (o.yaw ?? 35) + 180 };
    }
    if (this.log)
      this.note('view', i ? `view${i + 1}` : 'view', {
        yaw: o?.yaw ?? 35,
        pitch: o?.pitch ?? 25,
        cut: o?.cut,
        flip: o?.flip,
      });
    if (old) {
      (this.spaces ??= []).push(old);
      if (old.legend) (this.words ??= { titles: [], labels: [], notes: [] }).labels.push(...old.legend);
      old.view(this, o);
      flush(old);
      return old;
    }
    const s = new Scene3(this, o);
    (this.spaces ??= []).push(s);
    fn(s);
    if (L?.kept) L.kept[i] = s;
    flush(s);
    return s;
  }

  // ---- words under a picture
  /** Lowest point drawn so far. */
  bottom() {
    const L = this.live;
    if (L && !L.probe && L.low.y) return L.low.y;
    const y = Math.max(
      0,
      ...this.els.map(e =>
        e.points && !e.from
          ? Math.max(...e.points.map(p => p[1]))
          : e.type === 'text'
            ? e.y + e.text.split('\n').length * e.fontSize * 1.25
            : e.type === 'math'
              ? e.y + (this.texSize?.(e.tex, e.size).h ?? e.size * 2)
              : (e.y || 0) + (e.height || 0),
      ),
    );
    return L && !L.probe ? (L.low.y = Math.max(y, ...L.keep.map(k => k.low || 0))) : y;
  } // a drawing being turned keeps its notes still
  /** A row of short explanations. items: { head, text, tex, color } or plain strings. n: true numbers them. Wrapped to fit. */
  notes(items, { x = 40, y = this.bottom() + 36, w = 1020, gap = 36, size = 18, n = false } = {}) {
    let T = items.map(t => (typeof t === 'string' ? { text: t } : t));
    T = T.map(t => {
      const name = t.head || t.text;
      const q = this.ed(name);
      if (this.log) this.note('note', name, { color: q?.color ?? t.color, now: q?.head });
      return { ...t, ...q };
    }).filter(t => !t.hide);
    if (!T.length) return;
    items = T;
    const cw = (w - gap * (items.length - 1)) / items.length,
      from = this.els.length;
    if (this.live?.phone) (this.words ??= { titles: [], labels: [], notes: [] }).notes.push(...T);
    let head = 0;
    const H = T.map(t => (t.head ? wrap(t.head, cw - (n ? 40 : 0), 20) : ''));
    head = Math.max(...H.map(h => (h ? h.split('\n').length * 25 + 6 : 0)));
    this.quiet(() =>
      T.forEach((t, i) => {
        this.mark = `note|${t.head}|${t.text}|${t.tex}`;
        const X = x + i * (cw + gap),
          col = t.color || 'ink',
          off = n && t.head ? 40 : 0;
        if (n && t.head) {
          this.circle(X + 15, y + 13, 14, { fill: this.c.bg, stroke: col });
          this.text(X + 15, y + 1, String(i + 1), { size: 19, color: col, align: 'center', overArt: true });
        }
        if (t.head) this.text(X + off, y, H[i], { size: 20, color: col });
        let yy = y + head;
        if (t.tex) {
          this.math(X, yy + 4, t.tex, { size: 21, center: false });
          yy += (this.texSize?.(t.tex, 21).h ?? 40) + 14;
        }
        if (t.text) this.text(X, yy, wrap(t.text, cw, size), { size, color: t.head ? this.c.ink : col });
      }),
    );
    this.mark = null;
    if (this.live?.phone) for (const e of this.els.slice(from)) e.page = true; // shown as ordinary text under the picture
  }
}
