// Kit elements to SVG, partly drawn: pen 0 is blank paper, 1 is finished. Same line maths and sizes as Excalidraw, so a frame matches its still.
import rough from 'roughjs';
import { THEMES, PEN, PEN_DARK, tex, lerp } from './stage.mjs';
import { mix, arc, measure } from './kit.mjs';
import { linkPoints } from './links.mjs';
const gen = rough.generator(),
  f = n => +n.toFixed(2),
  clamp = u => Math.max(0, Math.min(1, u)),
  esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const path = d =>
  d.sets
    .filter(s => s.type === 'path')
    .map(s => gen.opsToPath(s, 1))
    .join(' ');
const seen = new Map(),
  once = (key, make) => {
    let v = seen.get(key);
    if (v === undefined) {
      if (seen.size > 6000) seen.clear();
      seen.set(key, (v = make()));
    }
    return v;
  };
let ctx = null;
const wide = (s, size) => {
  if (typeof document === 'undefined') return measure(s, size);
  ctx ??= document.createElement('canvas').getContext('2d');
  ctx.font = `${size}px Excalifont`;
  return ctx.measureText(s).width;
};

const corner = e => Math.min(32, Math.min(e.width, e.height) * 0.25);
/** The shape as a ring of points: for hatching, solid fills and bending one shape into another. */
export function ring(e) {
  if (e.points) return e.points;
  const { x, y, width: w, height: h } = e;
  if (e.type === 'ellipse') return arc(x + w / 2, y + h / 2, w / 2, h / 2, 0, 360, 48).slice(0, -1);
  if (e.type === 'diamond')
    return [
      [x + w / 2, y],
      [x + w, y + h / 2],
      [x + w / 2, y + h],
      [x, y + h / 2],
    ];
  const r = e.roundness ? corner(e) : 0;
  if (!r)
    return [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ];
  return [
    [x + w - r, y + r, -90],
    [x + w - r, y + h - r, 0],
    [x + r, y + h - r, 90],
    [x + r, y + r, 180],
  ].flatMap(([a, b, q]) => arc(a, b, r, r, q, q + 90, 6));
}
/** Hatching pinned to the page, one seed per line: when a shape changes size, the lines it keeps don't jump. */
function hatch(P, sw, deg = -41) {
  const a = (deg * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    gap = Math.max(sw * 4, 4),
    Q = P.map(([x, y]) => [x * c + y * s, y * c - x * s]),
    ys = Q.map(q => q[1]),
    out = [];
  for (let k = Math.ceil(Math.min(...ys) / gap); k * gap < Math.max(...ys); k++) {
    const y = k * gap,
      xs = [];
    Q.forEach((p, i) => {
      const q = Q[(i + 1) % Q.length];
      if (p[1] > y !== q[1] > y) xs.push(p[0] + ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]));
    });
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2)
      if (xs[i + 1] - xs[i] > 2) {
        const at = x => [x * c - y * s, x * s + y * c];
        out.push(
          path(
            gen.line(...at(xs[i]), ...at(xs[i + 1]), {
              seed: Math.abs(k) * 7 + i + 1,
              roughness: 1,
              preserveVertices: true,
            }),
          ),
        );
      }
  }
  return out;
}
let mask = 0;
const stroke = (d, color, sw, u, dash) => {
  if (u <= 0.002 || !d) return '';
  const at = `fill="none" stroke-linecap="round" stroke-linejoin="round"`,
    line = `<path d="${d}" ${at} stroke="${color}" stroke-width="${sw}"`;
  if (dash) {
    if (u >= 1) return `${line} stroke-dasharray="${dash}"/>`;
    const id = 'm' + mask++;
    return `<mask id="${id}" maskUnits="userSpaceOnUse" x="-2000" y="-2000" width="6000" height="6000"><path d="${d}" ${at} stroke="#fff" stroke-width="${sw + 6}" pathLength="1" stroke-dasharray="${f(u)} 2"/></mask><g mask="url(#${id})">${line} stroke-dasharray="${dash}"/></g>`;
  }
  return u >= 1 ? line + '/>' : `${line} pathLength="1" stroke-dasharray="${u.toFixed(4)} 2"/>`;
};
function words(text, x, y, size, color, align, bg, u) {
  // y is the top of the first line
  const L = text.split('\n'),
    n = L.reduce((s, l) => s + l.length, 0) || 1;
  let at = 0;
  return L.map((l, i) => {
    const a = clamp((u - at / n) / (l.length / n || 1));
    at += l.length;
    if (a <= 0) return '';
    const base = y + i * size * 1.25 + size * 0.881,
      W = wide(l, size),
      X = align === 'center' ? x - W / 2 : align === 'right' ? x - W : x,
      id = 'w' + mask++,
      e = X - 6 + (W + 24) * a,
      top = base - size * 1.1,
      bot = base + size * 0.5;
    const t = `<text x="${f(X)}" y="${f(base)}" font-size="${size}" fill="${color}"${bg ? ` stroke="${bg}" stroke-width="5" stroke-linejoin="round" paint-order="stroke"` : ''} xml:space="preserve">${esc(l)}</text>`;
    return a >= 1
      ? t
      : `<clipPath id="${id}"><path d="M${f(X - 9)} ${f(top)}L${f(e)} ${f(top)}L${f(e - 10)} ${f(bot)}L${f(X - 9)} ${f(bot)}Z"/></clipPath><g clip-path="url(#${id})">${t}</g>`;
  }).join('');
}
const glyph = (g, x, y, size, color, pen, u) => {
  // LaTeX writes on the way Manim does it: the outline first, then the ink
  const [d, gx, gy, s, cls] = g,
    col = cls && cls in pen ? pen[cls][0] : color,
    k = s * size,
    a = clamp(u * 1.6),
    ink = clamp(u * 2 - 1);
  return `<path d="${d}" transform="translate(${f(x + gx * size)} ${f(y + gy * size)}) scale(${k.toFixed(5)} ${(-k).toFixed(5)})" fill="${col}"${u >= 1 ? '' : ` fill-opacity="${f(ink)}" stroke="${col}" stroke-width="${f(1.1 / k)}" stroke-opacity="${f(1 - ink)}" pathLength="1" stroke-dasharray="${f(a)} 2"`}/>`;
};
const mathBox = e => {
  const m = tex(e.tex);
  return { m, x: e.center ? e.x - (m.w * e.size) / 2 : e.x, y: e.y };
};

/** The color right behind the middle of some words: of the last filled shape under them, or null for the bare page. */
function behind(e, before) {
  const x =
      e._align === 'center'
        ? e.x
        : e.x + (e._align === 'right' ? -0.5 : 0.5) * Math.max(...e.text.split('\n').map(l => wide(l, e.fontSize))),
    y = e.y + e.text.split('\n').length * e.fontSize * 0.625;
  return (
    before.findLast(s => {
      if (s.fillStyle !== 'solid' || !/^#[0-9a-f]{6}$/i.test(s.backgroundColor || '') || (s.opacity ?? 100) < 60)
        return false;
      if (!s.points) return x > s.x && x < s.x + s.width && y > s.y && y < s.y + s.height;
      let hit = false;
      for (let i = 0, j = s.points.length - 1; i < s.points.length; j = i++) {
        const [a, b] = s.points[i],
          [c, d] = s.points[j];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) hit = !hit;
      }
      return hit;
    })?.backgroundColor ?? null
  );
}
/** Each element as jobs with a weight, so a group is drawn one stroke after another. */
function jobs(e, by, pal, before = []) {
  const { c, pen } = pal,
    sw = e.strokeWidth,
    J = [],
    op = (e.opacity ?? 100) / 100,
    add = (w, draw, under) => J.push({ w, under, draw: u => (op < 1 ? `<g opacity="${op}">${draw(u)}</g>` : draw(u)) });
  if (e.type === 'text') {
    const back = behind(e, before) ?? c.bg,
      say = u =>
        /* an outline in the color behind keeps words clear of lines that cross them, and is not seen itself */ words(
          e.text,
          e.x,
          e.y,
          e.fontSize,
          e.strokeColor,
          e._align,
          e.plain || e.strokeColor === '#111111' ? '' : back,
          u,
        );
    if (!e.angle) {
      add(e.text.length * 9, say);
      return J;
    } // turned about its middle, as Excalidraw does
    const L = e.text.split('\n'),
      w = Math.max(...L.map(l => wide(l, e.fontSize))),
      x = e._align === 'center' ? e.x : e._align === 'right' ? e.x - w / 2 : e.x + w / 2;
    add(
      e.text.length * 9,
      u =>
        `<g transform="rotate(${f((e.angle * 180) / Math.PI)} ${f(x)} ${f(e.y + L.length * e.fontSize * 0.625)})">${say(u)}</g>`,
    );
    return J;
  }
  if (e.type === 'math') {
    const { m, x, y } = mathBox(e),
      n = m.g.length;
    add(40 + n * 14, u =>
      m.g.map((g, i) => glyph(g, x, y, e.size, e.color, pen, clamp((u * (1 + 0.5) - (i / n) * 0.5) / 1))).join(''),
    );
    return J;
  }
  if (e.from) e = { ...e, points: linkPoints(e, by) };
  const dash = e.strokeStyle === 'dashed' ? `8 ${8 + sw}` : e.strokeStyle === 'dotted' ? `1.5 ${6 + sw}` : '',
    o = {
      seed: e.seed,
      roughness: e.roughness,
      strokeWidth: sw,
      preserveVertices: e.roughness < 2,
      disableMultiStroke: !!dash,
    };
  const { strokeColor, backgroundColor, ...shape } = e,
    key = JSON.stringify(shape),
    solidFill = backgroundColor && backgroundColor !== 'transparent';
  const bare = e.points && strokeColor === backgroundColor && !e.roughness; // a fill with no outline
  const d = once('s' + key, () => {
    if (e.points) return path(e.roundness ? gen.curve(e.points, o) : gen.linearPath(e.points, o));
    if (e.type === 'ellipse')
      return path(gen.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width, e.height, { ...o, curveFitting: 1 }));
    if (e.type === 'diamond' || !e.roundness) return path(gen.polygon(ring(e), o));
    const { x, y, width: w, height: h } = e,
      r = corner(e);
    return path(
      gen.path(
        `M${x + r} ${y}L${x + w - r} ${y}Q${x + w} ${y} ${x + w} ${y + r}L${x + w} ${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}L${x + r} ${y + h}Q${x} ${y + h} ${x} ${y + h - r}L${x} ${y + r}Q${x} ${y} ${x + r} ${y}`,
        o,
      ),
    );
  });
  const len = e.points
    ? e.points.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - e.points[i][0], p[1] - e.points[i][1]), 0)
    : 2 * (e.width + e.height);
  if (!bare && strokeColor && strokeColor !== 'transparent')
    add(30 + Math.min(len, 500) * 0.4, u => stroke(d, strokeColor, sw, u, dash));
  if (solidFill && (!e.points || e.closed)) {
    const P = e.points ? e.points.slice(0, -1) : ring(e);
    if (e.fillStyle !== 'solid') {
      const H = once('h' + key, () =>
        e.fillStyle === 'cross-hatch' ? [...hatch(P, sw), ...hatch(P, sw, 49)] : hatch(P, sw),
      );
      add(
        90,
        u => {
          const q = u * H.length,
            n = Math.floor(q);
          return (
            stroke(H.slice(0, n).join(' '), backgroundColor, sw / 2, 1) +
            (n < H.length ? stroke(H[n], backgroundColor, sw / 2, q - n) : '')
          );
        },
        true,
      );
    } else
      add(
        20,
        u =>
          `<path d="M${P.map(p => p.map(f).join(' ')).join('L')}Z" fill="${backgroundColor}"${u < 1 ? ` opacity="${f(u)}"` : ''}/>`,
        true,
      );
  }
  if (e.type === 'arrow')
    for (const [head, at] of [
      [e.startArrowhead, 0],
      [e.endArrowhead === undefined ? 'arrow' : e.endArrowhead, 1],
    ]) {
      if (!head) continue;
      const P = at ? e.points : [...e.points].reverse(),
        [x, y] = P.at(-1),
        [a, b] = P.at(-2),
        L = Math.hypot(x - a, y - b) || 1,
        s = Math.min(head === 'bar' ? 15 : 22, L / 2),
        ux = ((x - a) / L) * s,
        uy = ((y - b) / L) * s,
        turn = q => {
          const r = (q * Math.PI) / 180;
          return [x - ux * Math.cos(r) + uy * Math.sin(r), y - ux * Math.sin(r) - uy * Math.cos(r)];
        };
      const lines =
        head === 'bar'
          ? [
              [
                [x - uy, y + ux],
                [x + uy, y - ux],
              ],
            ]
          : [
              [turn(22), [x, y]],
              [turn(-22), [x, y]],
            ];
      add(26, u =>
        stroke(
          lines.map(([p, q]) => path(gen.line(...p, ...q, { ...o, strokeWidth: sw }))).join(' '),
          strokeColor,
          sw,
          u,
        ),
      );
    }
  if (e.label) {
    const l = typeof e.label === 'string' ? { text: e.label } : e.label,
      size = l.fontSize || 18,
      n = l.text.split('\n').length,
      [mx, my] = e.points ? lerp(e.points[0], e.points.at(-1), 0.5) : [e.x + e.width / 2, e.y + e.height / 2];
    add(l.text.length * 9, u =>
      words(
        l.text,
        mx,
        my - n * size * 0.625,
        size,
        l.strokeColor || strokeColor,
        'center',
        e.points || !solidFill || e.fillStyle === 'hachure' ? c.bg : '',
        u,
      ),
    );
  }
  return J;
}
function run(els, u, pal) {
  const by = Object.fromEntries(els.map(e => [e.id, e])),
    all = els.map((e, i) => {
      const J = jobs(e, by, pal, els.slice(0, i));
      if (e.pen !== undefined)
        J.forEach(j => {
          j.pen = e.pen;
        });
      return J;
    }),
    total = all.flat().reduce((s, j) => s + j.w, 0) || 1;
  let at = 0;
  // the outline is penned first, but the fill lies under it
  return all
    .map(J =>
      J.map(j => {
        const s = (at / total) * 0.75;
        at += j.w;
        return [
          j.under ? 0 : 1,
          j.pen !== undefined
            ? j.draw(clamp(j.under ? j.pen * 1.6 - 0.6 : j.pen * 1.3))
            : j.draw(u >= 1 ? 1 : clamp((u - s) / (0.25 + (j.w / total) * 0.75))),
        ];
      })
        .sort((a, b) => a[0] - b[0])
        .map(x => x[1])
        .join(''),
    )
    .join('');
}
const resample = (P, n) => {
  const Q = [...P, P[0]],
    L = [0];
  for (let i = 1; i < Q.length; i++) L.push(L[i - 1] + Math.hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]));
  let j = 1;
  return Array.from({ length: n }, (_, i) => {
    const s = (L.at(-1) * i) / n;
    while (L[j] < s) j++;
    return lerp(Q[j - 1], Q[j], (s - L[j - 1]) / (L[j] - L[j - 1] || 1));
  });
};
const tint = (a, b, u) => (/^#\w{6}$/.test(a) && /^#\w{6}$/.test(b) ? mix(a, b, u) : u < 0.5 ? a : b);
/** A turns into B: equal symbols travel, closed shapes bend, everything else trades places. */
function bend(A, B, u, pal) {
  const out = [],
    glyphs = E =>
      E.filter(e => e.type === 'math').flatMap(e => {
        const { m, x, y } = mathBox(e);
        return m.g.map(g => ({ g, x, y, size: e.size, color: e.color }));
      }),
    ga = glyphs(A),
    gb = glyphs(B),
    used = new Set();
  for (const b of gb) {
    let i = ga.findIndex((a, k) => !used.has(k) && a.g[0] === b.g[0] && a.g[4] === b.g[4]);
    if (i < 0) i = ga.findIndex((a, k) => !used.has(k) && a.g[0] === b.g[0]);
    if (i < 0) {
      out.push(`<g opacity="${f(clamp(u * 2 - 1))}">${glyph(b.g, b.x, b.y, b.size, b.color, pal.pen, 1)}</g>`);
      continue;
    }
    used.add(i);
    const a = ga[i],
      at = z => [z.x + z.g[1] * z.size, z.y + z.g[2] * z.size, z.g[3] * z.size],
      [x, y, s] = lerp(at(a), at(b), u),
      col = z => (z.g[4] && z.g[4] in pal.pen ? pal.pen[z.g[4]][0] : z.color);
    out.push(glyph([b.g[0], 0, 0, s, null], x, y, 1, tint(col(a), col(b), u), pal.pen, 1));
  }
  ga.forEach((a, i) => {
    if (!used.has(i))
      out.push(`<g opacity="${f(clamp(1 - u * 2))}">${glyph(a.g, a.x, a.y, a.size, a.color, pal.pen, 1)}</g>`);
  });
  const closed = E =>
      E.filter(
        e =>
          e.type !== 'math' &&
          (e.closed || (!e.points && !e.from && e.type !== 'text')) &&
          !(e.closed && e.strokeColor === e.backgroundColor),
      ),
    sa = closed(A),
    sb = closed(B),
    n = Math.min(sa.length, sb.length),
    rest = (E, S) => E.filter(e => e.type !== 'math' && !S.slice(0, n).includes(e));
  for (let i = 0; i < n; i++) {
    const a = sa[i],
      b = sb[i],
      P = resample(ring(a), 64),
      Q = resample(ring(b), 64);
    let best = [Infinity, 0];
    for (let k = 0; k < 64; k++) {
      const s = P.reduce((m, p, j) => m + Math.hypot(p[0] - Q[(j + k) % 64][0], p[1] - Q[(j + k) % 64][1]), 0);
      if (s < best[0]) best = [s, k];
    }
    const R = P.map((p, j) => lerp(p, Q[(j + best[1]) % 64], u));
    out.push(
      run(
        [
          {
            ...b,
            type: 'line',
            closed: true,
            label: null,
            roundness: null,
            points: [...R, R[0]],
            strokeColor: tint(a.strokeColor, b.strokeColor, u),
            backgroundColor: tint(a.backgroundColor, b.backgroundColor, u),
          },
        ],
        1,
        pal,
      ),
    );
    for (const [e, o] of [
      [a, 1 - u * 2],
      [b, u * 2 - 1],
    ])
      if (e.label)
        out.push(
          `<g opacity="${f(clamp(o))}">${run([{ ...e, strokeColor: 'transparent', backgroundColor: 'transparent' }], 1, pal)}</g>`,
        );
  }
  out.push(
    `<g opacity="${f(clamp(1 - u * 2))}">${run(rest(A, sa), 1, pal)}</g><g opacity="${f(clamp(u * 2 - 1))}">${run(rest(B, sb), 1, pal)}</g>`,
  );
  return out.join('');
}
/** A whole finished drawing as SVG. */
export const drawing = (els, theme) => run(els, 1, { c: THEMES[theme], pen: theme === 'dark' ? PEN_DARK : PEN });
/** One part of a frame as SVG. */
export function paint(p, theme) {
  const pal = { c: THEMES[theme], pen: theme === 'dark' ? PEN_DARK : PEN },
    [x, y] = p.pivot,
    still = !p.dx && !p.dy && !p.rot && p.scale === 1;
  return `<g opacity="${f(p.alpha)}"${still ? '' : ` transform="translate(${f(p.dx + x)} ${f(p.dy + y)}) rotate(${f(p.rot)}) scale(${p.scale.toFixed(4)}) translate(${-x} ${-y})"`}>${p.from ? bend(p.from, p.els, p.pen, pal) : run(p.els, p.pen, pal)}</g>`;
}
export { esc };
