// The real engine, asked for one view of one drawing. Gives back pen strokes instead of a picture, so the page can draw them one at a time.
import { THEMES } from '../../engine/kit.mjs';
import { sketch, valuesOf } from '../../engine/live.mjs';
import { drawing } from '../../engine/paint.mjs';
import { alone } from './alone.mjs';
const PAPER = { light: '#fffaf0', dark: '#191b20' };
for (const t in PAPER) THEMES[t].bg = PAPER[t];

const num = (s, k) => +(s.match(new RegExp(` ${k}="([^"]+)"`))?.[1] ?? 0),
  word = (s, k) => s.match(new RegExp(` ${k}="([^"]+)"`))?.[1];
/** Elements to pen strokes: [kind, color, width, from, to, part, length, x, dash, alpha]. kind: 0 a wash of color, 1 hatching, 2 a line. from and to index ops: 0 x y moves, 1 x y draws, 2 and six numbers curves. */
function strokes(els, theme) {
  const items = [],
    words = [],
    ops = [];
  for (const e of els) {
    const part = (e.groupIds?.[0] || '').replace(/-\d+$/, '');
    if (e.type === 'text') {
      words.push({ text: e.text, x: e.x, y: e.y, size: e.fontSize, color: e.strokeColor, align: e._align || 'left' });
      continue;
    }
    for (const [, at] of drawing([e], theme).matchAll(/<path( [^>]*?)\/>/g)) {
      const fill = word(at, 'fill'),
        wash = fill !== 'none',
        color = wash ? fill : word(at, 'stroke'),
        from = ops.length;
      if (!/^#/.test(color)) continue;
      let x = 0,
        y = 0,
        sx = 0,
        sy = 0,
        len = 0,
        lo = 1e9,
        hi = -1e9;
      const to = (a, b) => {
        len += Math.hypot(a - x, b - y);
        x = a;
        y = b;
        lo = Math.min(lo, a);
        hi = Math.max(hi, a);
      };
      for (const [, c, n] of word(at, 'd').matchAll(/([MLCQZ])([^MLCQZ]*)/g)) {
        const p = n
          .trim()
          .split(/[\s,]+/)
          .map(Number);
        if (c === 'M') {
          [x, y] = [sx, sy] = p;
          ops.push(0, x, y);
          for (let i = 2; i + 1 < p.length; i += 2) {
            to(p[i], p[i + 1]);
            ops.push(1, x, y);
          }
        } else if (c === 'L')
          for (let i = 0; i + 1 < p.length; i += 2) {
            to(p[i], p[i + 1]);
            ops.push(1, x, y);
          }
        else if (c === 'C')
          for (let i = 0; i + 5 < p.length; i += 6) {
            ops.push(2, ...p.slice(i, i + 6));
            to(p[i + 4], p[i + 5]);
          }
        else if (c === 'Z') {
          ops.push(1, sx, sy);
          x = sx;
          y = sy;
        }
      }
      items.push([
        wash ? 0 : e.fillStyle !== 'solid' && e.closed ? 1 : 2,
        color,
        num(at, 'stroke-width'),
        from,
        ops.length,
        part,
        len,
        (lo + hi) / 2,
        word(at, 'stroke-dasharray')?.split(' ').map(Number) || null,
        e.opacity ? e.opacity / 100 : 1,
      ]);
    }
  }
  return { items, words, ops: Float32Array.from(ops) };
}
/** pose: yaw and pitch from the file's own view, v slider values, cut, tint { part: color }. */
export function artist(mod, keep) {
  let was, kept;
  const held = { keep: structuredClone(keep), low: {} };
  return (theme, pose, fast) => {
    const v = { ...valuesOf(mod.vars), ...pose.v },
      key = theme + JSON.stringify(v);
    if (key !== was) {
      was = key;
      kept = [];
    }
    const d = sketch(alone(mod, pose), theme, v, {
        ...held,
        yaw: pose.yaw || 0,
        pitch: pose.pitch || 0,
        zoom: 1,
        fast,
        kept,
      }),
      s = d.scene,
      out = strokes(d.els, theme);
    out.names = s.names.map(l => {
      let a,
        own = l.part || (typeof l.target === 'string' && l.target);
      if (typeof l.target === 'string') a = s.spot(s.byName[own]);
      else {
        a = s.p(...l.target);
        if (own && s.behind(a, l.target)) a = s.spot(s.byName[own]);
      }
      return { text: l.text, note: l.note, part: own, color: d.col(l.color, 0) || d.c.ink, at: a && a.slice(0, 2) };
    });
    return out;
  };
}
