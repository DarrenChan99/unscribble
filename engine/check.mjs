// Layout checks. Pure: elements in, problems out.
import { measure, wrap } from './kit.mjs';
export const RULES = { gap: 16, showWidth: 900, minText: 13, maxColors: 8 };
const box0 = e =>
  e.points
    ? (() => {
        const x = e.points.map(p => e.x + p[0]),
          y = e.points.map(p => e.y + p[1]);
        return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)];
      })()
    : [e.x, e.y, e.x + e.width, e.y + e.height];
const memo = f => {
  const m = new WeakMap();
  return e => {
    let v = m.get(e);
    if (!v) m.set(e, (v = f(e)));
    return v;
  };
};
const box = memo(box0);
const hit = (a, b, p = 0) => a[0] < b[2] + p && b[0] < a[2] + p && a[1] < b[3] + p && b[1] < a[3] + p;
const inside = (a, b) => a[0] >= b[0] - 1 && a[1] >= b[1] - 1 && a[2] <= b[2] + 1 && a[3] <= b[3] + 1;
const cross = (p, q, r, s) => {
  const o = (a, b, c) => Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
  return o(p, q, r) !== o(p, q, s) && o(r, s, p) !== o(r, s, q);
};
const pts = memo(e => e.points.map(p => [e.x + p[0], e.y + p[1]])),
  segs = memo(e =>
    pts(e)
      .slice(1)
      .map((p, i) => [pts(e)[i], p]),
  );
/** Tilted words: test in the frame where they lie flat. */
const flat = (t, [p, q]) => {
  if (!t.angle) return [p, q];
  const X = t.x + t.width / 2,
    Y = t.y + t.height / 2,
    c = Math.cos(-t.angle),
    s = Math.sin(-t.angle);
  return [p, q].map(([x, y]) => [X + (x - X) * c - (y - Y) * s, Y + (x - X) * s + (y - Y) * c]);
};
const corners = t => {
  const [a, b, c, d] = box(t),
    P = [
      [a, b],
      [c, b],
      [c, d],
      [a, d],
    ];
  return t.angle ? P.map(p => flat({ ...t, angle: -t.angle }, [p, p])[0]) : P;
};
const wordsHit = (a, b) => {
  if (!a.angle && !b.angle) return hit(box(a), box(b));
  const one = (p, q) => {
    const C = corners(p);
    return C.some((c, i) => segHits(flat(q, [c, C[(i + 1) % 4]]), box(q)));
  };
  return one(a, b) || one(b, a);
};
const segHits = ([p, q], b) =>
  [p, q].some(v => v[0] > b[0] && v[0] < b[2] && v[1] > b[1] && v[1] < b[3]) ||
  [
    [
      [b[0], b[1]],
      [b[2], b[1]],
    ],
    [
      [b[2], b[1]],
      [b[2], b[3]],
    ],
    [
      [b[2], b[3]],
      [b[0], b[3]],
    ],
    [
      [b[0], b[3]],
      [b[0], b[1]],
    ],
  ].some(s => cross(p, q, ...s));
const within = ([x, y], P) =>
  P.reduce((c, [a, b], i) => {
    const [m, n] = P[(i + 1) % P.length];
    return b > y !== n > y && x < ((m - a) * (y - b)) / (n - b) + a ? !c : c;
  }, false);
/** A diamond's corners are empty, so test its real outline. */
const touches = (b, s) => {
  if (!hit(b, box(s))) return false;
  if (s.type !== 'diamond') return true;
  const X = s.x + s.width / 2,
    Y = s.y + s.height / 2,
    P = [
      [X, s.y],
      [s.x + s.width, Y],
      [X, s.y + s.height],
      [s.x, Y],
    ];
  return within([b[0], b[1]], P) || P.some((p, i) => segHits([p, P[(i + 1) % 4]], b));
};
const solid = c => /^#[0-9a-f]{6}$/i.test(c || '');
/** Hatching covers about a third of the paper. */
const blend = (a, b) =>
  '#' +
  [1, 3, 5]
    .map(i =>
      Math.round(parseInt(a.slice(i, i + 2), 16) * 0.35 + parseInt(b.slice(i, i + 2), 16) * 0.65)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
/** Where it is on the page: automatic ids mean nothing to the person fixing it. */
const near = e => {
  const b = box(e);
  return `${e.id}, from ${Math.round(b[0])},${Math.round(b[1])} to ${Math.round(b[2])},${Math.round(b[3])}`;
};
const lum = h => {
  const c = [1, 3, 5]
    .map(i => parseInt(h.slice(i, i + 2), 16) / 255)
    .map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
export const contrast = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** els: finished Excalidraw elements. spec: what the kit was asked for, by id. */
export function check(els, spec = {}, meta = {}) {
  const out = [],
    bad = (rule, msg) => out.push({ rule, msg }),
    R = { ...RULES, ...meta.rules },
    m = e => spec[e.id] || {},
    by = Object.fromEntries(els.map(e => [e.id, e]));
  const art = e => !!m(e).art,
    zone = e => !!m(e).zone,
    name = e => (e.type === 'text' ? `"${e.text.replace(/\n/g, ' ').slice(0, 40)}"` : e.id);
  const texts = els.filter(e => e.type === 'text'),
    arrows = els.filter(e => e.type === 'arrow'),
    shapes = els.filter(e => ['rectangle', 'ellipse', 'diamond', 'image'].includes(e.type) && !art(e)),
    drawn = els.filter(art);
  const W = Math.max(...els.map(e => box(e)[2])) - Math.min(...els.map(e => box(e)[0]));
  // ---- where a thing could go instead: the shortest straight move that clears everything
  const moved = (e, x, y) => ({ ...e, x: e.x + x, y: e.y + y }),
    WAY = [
      ['down', 0, 1],
      ['up', 0, -1],
      ['right', 1, 0],
      ['left', -1, 0],
    ];
  const go = (e, clash, step = 6, far = 240) => {
    for (let r = step; r <= far; r += step)
      for (const [say, x, y] of WAY) if (!clash(moved(e, x * r, y * r))) return `${say} ${r}px`;
    return null;
  };
  const wordsClash = (t, own) => q =>
    texts.some(o => o.id !== t.id && wordsHit(q, o)) ||
    shapes.some(s => !zone(s) && s.id !== t.containerId && touches(box(q), s) && !m(t).on?.includes(s.id)) ||
    ((!m(t).overArt || own) &&
      [...drawn, ...arrows].some(
        e => e.points && hit(box(q), box(e), q.angle ? q.width : 0) && segs(e).some(g => segHits(flat(q, g), box(q))),
      ));
  const move = t => {
    const w = go(t, wordsClash(t));
    return w ? ` Move ${name(t)} ${w}.` : ` Shorten ${name(t)}, or give it more room.`;
  };
  if (!meta.message) bad('no-message', "Say the one thing a reader should learn: d.setup({ message: '...' }).");
  for (const w of new Set(meta.warn || [])) bad('3d-hidden', w);
  for (const w of new Set(meta.slips || [])) bad('unknown-option', w);
  for (const t of texts) {
    const c = by[t.containerId],
      b = box(t),
      shown = t.fontSize * Math.min(1, R.showWidth / W);
    if (shown < R.minText)
      bad(
        'text-too-small',
        `${name(t)} shows at ${shown.toFixed(1)}px when the drawing is ${R.showWidth}px wide. Set its size to ${Math.ceil((t.fontSize * R.minText) / shown)}, or draw it narrower.`,
      );
    let bg = c && c.type !== 'arrow' && solid(c.backgroundColor) ? c.backgroundColor : meta.bg || '#ffffff';
    if (!c) {
      const mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
      for (const e of els.slice(0, els.indexOf(t)))
        if (solid(e.backgroundColor) && (e.points ? within(mid, pts(e)) : e.type !== 'text' && inside(b, box(e))))
          bg = e.fillStyle === 'hachure' ? blend(e.backgroundColor, bg) : e.backgroundColor;
    }
    if (solid(t.strokeColor) && contrast(t.strokeColor, bg) < 4.5)
      bad(
        'contrast',
        `${name(t)} is ${contrast(t.strokeColor, bg).toFixed(1)}:1 on ${bg}. It needs 4.5:1. Use a color by name: ink, mute, blue, red, green, yellow or violet.`,
      );
    for (const o of texts)
      if (o.id > t.id && wordsHit(t, o))
        bad('text-overlap', `${name(t)} and ${name(o)} overlap.${move(m(t).overArt ? o : t)}`);
    for (const s of shapes)
      if (!zone(s) && s.id !== t.containerId && touches(b, s) && !m(t).on?.includes(s.id))
        bad('text-overlap', `${name(t)} runs into ${s.id}.${move(t)}`);
    if (!m(t).overArt) {
      const q = drawn.find(
        e => e.points && hit(b, box(e), t.angle ? t.width : 0) && segs(e).some(g => segHits(flat(t, g), b)),
      );
      if (q) bad('text-on-line', `${name(t)} has a drawn line through it (${near(q)}).${move(t)}`);
    }
  }
  for (const s of els.filter(e => m(e).type === 'math')) {
    const b = box(s),
      q = els.find(e => e.points && !m(s).overArt && segs(e).some(g => segHits(g, b)));
    if (q) bad('text-on-line', `The equation ${m(s).tex.slice(0, 40)} has a line through it (${near(q)}).`);
  }
  const roomFor = q => {
    const { text, fontSize: z = 20 } = q.label,
      slant = q.type === 'diamond' ? 2 : q.type === 'ellipse' ? 1.45 : 1,
      w = Math.max(
        q.width,
        Math.ceil((((measure(text, z) / (measure(text, z) > 220 ? 2 : 1)) * 1.08 + 24) * slant) / 10) * 10,
      ),
      h = Math.max(
        q.height,
        Math.ceil(((wrap(text, w / slant - 16, z).split('\n').length * z * 1.25 + 14) * slant) / 10) * 10,
      );
    return `Make it ${w} wide and ${h} high, or cut words.`;
  };
  for (const s of shapes) {
    const q = m(s);
    if (q.height && q.label && (s.height > q.height + 1 || s.width > q.width + 1))
      bad('box-grew', `${s.id} was stretched from ${q.width}x${q.height} to fit its words. ${roomFor(q)}`);
  }
  {
    // nearly lined up reads as a mistake; far apart reads as a choice, so only small misses count
    const mid = e => {
        const b = box(e);
        return [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
      },
      near2 = (d, most) => Math.abs(d) > 1.5 && Math.abs(d) <= most,
      way = (x, y) =>
        [
          near2(x, 99) && `${x > 0 ? 'left' : 'right'} ${+Math.abs(x).toFixed(1)}px`,
          near2(y, 99) && `${y > 0 ? 'up' : 'down'} ${+Math.abs(y).toFixed(1)}px`,
        ]
          .filter(Boolean)
          .join(' and ');
    const frames = shapes.filter(s => s.type !== 'image' && !zone(s) && !s.angle),
      eq = e => m(e).type === 'math';
    for (const s of frames) {
      const b = box(s),
        c = mid(s),
        held = els.filter(
          e =>
            e !== s &&
            !e.points &&
            mid(e)[0] > b[0] &&
            mid(e)[0] < b[2] &&
            mid(e)[1] > b[1] &&
            mid(e)[1] < b[3] &&
            box(e)[2] - box(e)[0] < b[2] - b[0],
        ),
        art2 = drawn.some(e => hit(box(e), b)),
        one = held.length === 1 && !art2;
      if (!art2)
        for (const e of held)
          if (((e.type === 'text' && e.containerId !== s.id) || eq(e)) && !e.angle) {
            const [x, y] = mid(e).map((v, i) => v - c[i]),
              X = near2(x, one ? Math.max(6, s.width * 0.12) : 6) ? x : 0,
              Y = one && near2(y, Math.max(6, s.height * 0.15)) ? y : 0;
            if (X || Y)
              bad(
                'off-center',
                `${eq(e) ? `The equation ${m(e).tex.slice(0, 40)}` : name(e)} is not quite in the middle of ${s.id}. Move it ${way(X, Y)}${eq(e) && one ? `, or use d.math('${s.id}', tex), which centers it` : ''}.`,
              );
          }
    }
    const linked = (a, b) =>
        arrows.some(r => {
          const q = [r.startBinding?.elementId, r.endBinding?.elementId];
          return q.includes(a.id) && q.includes(b.id);
        }),
      alike = (a, b) => a.type === b.type && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;
    frames.forEach((a, i) =>
      frames.slice(i + 1).forEach(b => {
        if (!linked(a, b) && !alike(a, b)) return;
        const A = box(a),
          B = box(b);
        for (const [k, say, far] of [
          [1, 'row', A[2] <= B[0] || B[2] <= A[0]],
          [0, 'column', A[3] <= B[1] || B[3] <= A[1]],
        ]) {
          const d = mid(b)[k] - mid(a)[k];
          if (far && near2(d, 8) && Math.abs(A[k] - B[k]) > 1.5 && Math.abs(A[k + 2] - B[k + 2]) > 1.5)
            bad(
              'misaligned',
              `${a.id} and ${b.id} look like one ${say} but are ${+Math.abs(d).toFixed(1)}px out of line. Move ${b.id} ${k ? way(0, d) : way(d, 0)}.`,
            );
        }
      }),
    );
    for (const [k, say] of [
      [0, 'row'],
      [1, 'column'],
    ])
      for (const a of frames) {
        const line = frames
          .filter(b => alike(a, b) && Math.abs(mid(a)[1 - k] - mid(b)[1 - k]) <= 1.5)
          .sort((p, q) => mid(p)[k] - mid(q)[k]);
        if (
          line.length < 3 ||
          line[0] !== a ||
          line
            .slice(1)
            .some((b, i) =>
              frames.some(
                s =>
                  !line.includes(s) &&
                  hit(
                    box(s),
                    k
                      ? [box(b)[0], box(line[i])[3], box(b)[2], box(b)[1]]
                      : [box(line[i])[2], box(b)[1], box(b)[0], box(b)[3]],
                  ),
              ),
            )
        )
          continue;
        const gaps = line.slice(1).map((b, i) => box(b)[k] - box(line[i])[k + 2]),
          d = Math.max(...gaps) - Math.min(...gaps);
        if (Math.min(...gaps) > 0 && near2(d, 8))
          bad(
            'misaligned',
            `The gaps in the ${say} ${line
              .map(b => b.id)
              .slice(0, 6)
              .join(
                ', ',
              )} are uneven by ${+d.toFixed(1)}px (${gaps.map(g => Math.round(g)).join(', ')}). Make them equal.`,
          );
      }
  }
  const maths =
    els.some(e => m(e).type === 'math' && shapes.some(s => m(e).on?.includes(s.id))) ||
    /\b(PIDF?|transfer function|state[- ]space|set ?point|feed ?forward|control loop|(cascade|closed[- ]loop|open[- ]loop) control)\b/i.test(
      [meta.message, ...texts.map(t => t.text)].join(' '),
    );
  if (!maths) {
    // three boxes or more that hold only words: the reader should see the things, not just read their names. Control and math diagrams speak in symbols, so they are left alone
    const boxes = shapes.filter(
        s =>
          !zone(s) &&
          /^(rectangle|ellipse)$/.test(s.type) &&
          m(s).type &&
          ((m(s).label?.text ?? m(s).label ?? '').length > 2 || texts.some(t => m(t).on?.includes(s.id))),
      ),
      pics = els.filter(
        e =>
          m(e).type === 'math' ||
          e.type === 'image' ||
          (e.points && m(e).closed && solid(e.backgroundColor)) ||
          (/^(rectangle|ellipse)$/.test(e.type) && m(e).art && !m(e).label),
      );
    const bare = boxes.filter(s => {
      const [x0, y0, x1, y1] = box(s);
      return !pics.some(p => {
        const b = box(p),
          x = (b[0] + b[2]) / 2,
          y = (b[1] + b[3]) / 2;
        return x > x0 - 60 && x < x1 + 60 && y > y0 - 60 && y < y1 + 60;
      });
    });
    if (
      boxes.length > 2 &&
      bare.length * 2 > boxes.length &&
      !els.some(e => e.groupIds?.some(g => g.startsWith('scene-')))
    )
      bad(
        'words-only',
        `${bare.length} of ${boxes.length} boxes hold only words. Show each thing: d.card(id, x, y, w, h, name, note) finds a logo or icon by itself, or put d.icon(...), a small drawing or an equation in the box. Bare: ${bare
          .slice(0, 5)
          .map(s => s.id)
          .join(', ')}. Only when words really are the point: d.setup({ skip: ['words-only'] }).`,
      );
  }
  const apart = c => {
    const w = go(c, q => shapes.some(s => s.id !== c.id && !zone(s) && hit(box(q), box(s), R.gap)), 4, 400);
    return w ? ` Move ${c.id} ${w}.` : '';
  };
  shapes.forEach((a, i) =>
    shapes.slice(i + 1).forEach(c => {
      const [p, q] = [box(a), box(c)];
      if (m(a).on?.includes(c.id) || m(c).on?.includes(a.id)) return;
      if (zone(a) || zone(c)) {
        if (hit(p, q) && !inside(p, q) && !inside(q, p))
          bad(
            'zone-edge',
            `${a.id} and ${c.id} cross at the edge.${
              zone(a) !== zone(c)
                ? (([z, s]) => {
                    const Z = box(z),
                      S = box(s),
                      x = Math.min(Z[0], S[0] - 20),
                      y = Math.min(Z[1], S[1] - 40);
                    return ` To hold it, make ${z.id} x ${Math.round(x)}, y ${Math.round(y)}, width ${Math.round(Math.max(Z[2], S[2] + 20) - x)}, height ${Math.round(Math.max(Z[3], S[3] + 20) - y)}.`;
                  })(zone(a) ? [a, c] : [c, a])
                : ' Put one fully inside or outside.'
            }`,
          );
      } else if (hit(p, q)) bad('shape-overlap', `${a.id} and ${c.id} overlap.${apart(c)}`);
      else if (hit(p, q, R.gap) && !(a.width === c.width && a.height === c.height && !hit(p, q, 7)))
        bad('too-close', `${a.id} and ${c.id} are under ${R.gap}px apart.${apart(c)}`);
    }),
  );
  const around = (a, s) => {
    const b = box(s),
      [p, q] = [pts(a)[0], pts(a).at(-1)],
      flatish = Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1]),
      mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
      at = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2],
      v = flatish ? [mid[0], at[1] < mid[1] ? b[1] - 30 : b[3] + 30] : [at[0] < mid[0] ? b[0] - 30 : b[2] + 30, mid[1]];
    return `Lead it around: via: [[${v.map(Math.round)}]].`;
  };
  for (const a of arrows) {
    const q = m(a),
      ends = [a.startBinding?.elementId, a.endBinding?.elementId];
    if (!q.free && ends.some(x => !by[x]))
      bad(
        'loose-arrow',
        `${a.id} is not attached at both ends. Use d.arrow('id a', 'id b') with ids of shapes, or d.freeArrow(points).`,
      );
    if (!q.free)
      for (const s of shapes)
        if (!zone(s) && !ends.includes(s.id) && !q.over?.includes(s.id) && segs(a).some(g => segHits(g, box(s))))
          bad('arrow-through', `${a.id} (${ends.join(' to ')}) passes through ${s.id}. ${around(a, s)}`);
    for (const t of texts)
      if (
        t.containerId !== a.id &&
        !(by[t.containerId] && by[t.containerId].type !== 'arrow') &&
        !ends.includes(t.containerId) &&
        !q.over?.includes(t.id) &&
        segs(a).some(g => segHits(flat(t, g), box(t)))
      )
        bad('arrow-through', `${near(a)}, passes through ${name(t)}.${move(t)}`);
    const tips = x => [pts(x)[0], pts(x).at(-1)],
      meet = (x, y) => tips(x).some(p => tips(y).some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 2)); // rays that start at one point don't cross
    const from = x => x.startBinding?.elementId,
      to = x => x.endBinding?.elementId;
    for (const b of arrows)
      if (
        b.id > a.id &&
        !meet(a, b) &&
        !(from(a) && from(a) === from(b)) &&
        !(to(a) && to(a) === to(b)) &&
        !q.over?.includes(b.id) &&
        !m(b).over?.includes(a.id) &&
        segs(a).some(g => segs(b).some(h => cross(...g, ...h)))
      )
        bad(
          'arrows-cross',
          `${near(a)}, and ${near(b)}, cross. Start or end one on another side: sides: ['bottom', 'top'].`,
        );
  }
  const colors = new Set(
    els
      .filter(e => !art(e))
      .flatMap(e => [e.strokeColor, e.backgroundColor])
      .filter(solid)
      .map(c => c.toLowerCase())
      .filter(c => c !== '#111111'),
  ); // #111111 is the kit's ink for words on a bright fill
  if (colors.size > R.maxColors)
    bad(
      'too-many-colors',
      `${colors.size} colors outside the drawn parts, limit ${R.maxColors}. Use the same few names again instead of new ones: ${[...colors].join(' ')}`,
    );
  return out.filter(p => !(meta.skip || []).includes(p.rule));
}
