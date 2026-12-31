// The page for a still drawing that the reader can turn. It runs the drawing file again for every view, so what you see is always really drawn.
import { drawing } from './paint.mjs';
import { TEX, tex } from './stage.mjs';
import { artist, valuesOf } from './live.mjs';
import { opened } from './edits.mjs';
import { measure } from './kit.mjs';
import { stack } from './stack.mjs';
export function start(mod, theme0, { watching, set } = {}) {
  let { fn, vars } = opened(mod);
  const $ = s => document.querySelector(s),
    svg = $('body > svg'),
    root = document.documentElement,
    calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  TEX.table = window.MATH;
  let theme = theme0 || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'),
    v = { ...valuesOf(vars), ...set },
    yaw = 0,
    pitch = 0,
    zoom = 1,
    touched = calm,
    due = 0,
    rest = 0,
    box,
    deep,
    full = 0,
    pinch = 0,
    same = window.SAME, // worked out when the page was made: it takes three drawings
    draw = artist(fn, vars, same),
    fresh = null;
  const fingers = new Map();
  let shown,
    picked = null,
    phone = 0,
    said = '',
    piled = null;
  const small = () => innerWidth <= 640 || innerHeight <= 480; // phone: how many drawing units one pixel holds, or 0 on a larger screen
  const paint = fast => {
    const t = performance.now(),
      d = draw(theme, v, { phone, yaw, pitch, zoom, fast: fast && full > 14 });
    window.view.warn = d.meta.warn;
    if (phone) {
      d.els = d.els.filter(e => !e.page);
      words(d);
    } // 60 frames a second first. Full quality while turning only where it fits in one frame
    deep = d.live.keep.length > 0;
    shown = d;
    if (fresh) for (const e of d.els) if (fresh.has(e.id)) e.pen = 0;
    svg.innerHTML = ink(d.els, true);
    if (!box && piled) {
      box = piled.box;
      svg.setAttribute('aria-label', d.meta.message);
      svg.setAttribute('viewBox', box.join(' '));
      svg.style.aspectRatio = box[2] / box[3];
    }
    if (!box) {
      const b = svg.getBBox(),
        p = d.meta.pad || 24,
        K = d.live.keep.filter(k => k.cols),
        x0 = Math.min(b.x, ...K.map(k => k.cols[0] - k.wl)),
        x1 = Math.max(b.x + b.width, ...K.map(k => k.cols[2] + k.wr));
      /* the label columns trade places behind, so both need the wider one's room */ box = [
        x0 - p,
        b.y - p,
        x1 - x0 + 2 * p,
        b.height + 2 * p,
      ];
      svg.setAttribute('viewBox', box.join(' '));
      svg.style.aspectRatio = phone ? box[2] / box[3] : '';
      svg.setAttribute('aria-label', d.meta.message);
    }
    document.body.style.background = d.c.bg;
    root.dataset.theme = theme;
    root.dataset.ready = 1;
    if (!fast || full <= 14) {
      const ms = performance.now() - t;
      full = full ? Math.min(ms, full * 0.7 + ms * 0.3) : ms; /* the first drawings are slow while the code warms up */
    }
  };
  /** The elements as SVG. On a phone, things that stood side by side are moved one under the other. */
  const ink = (els, marked) => {
    const pic = E => drawing(E, theme) + (marked && picked ? outline(E) : '');
    if (!piled) return pic(els);
    const by = Object.fromEntries(els.map(e => [e.id, e])),
      G = piled.blocks.map(() => []);
    for (const e of els) G[(e.pile = piled.of(e, by))].push(e);
    return piled.blocks
      .map((b, i) => `<g transform="translate(${b.x} ${b.y}) scale(${b.k})">${pic(G[i])}</g>`)
      .join('');
  };
  // ---- on a phone: the title and the notes are ordinary text under the picture, and the picture gets the whole width
  const words = d => {
    const W = d.words || {},
      key = theme + JSON.stringify(W);
    if (key === said) return;
    said = key;
    const to = $('#words'),
      put = (tag, text, color) => {
        const e = document.createElement(tag);
        e.textContent = text;
        if (color) e.style.color = d.col(color, 0) || '';
        return to.appendChild(e);
      };
    to.textContent = '';
    for (const t of W.titles || []) put('h1', t.replace(/\n/g, ' '));
    if (W.labels?.length) {
      const ul = to.appendChild(document.createElement('ul'));
      for (const l of W.labels) {
        const li = ul.appendChild(document.createElement('li')),
          b = document.createElement('b'),
          i = document.createElement('i'),
          c = l.color && d.col(l.color, 0);
        i.textContent = l.n;
        b.textContent = l.text.replace(/\s+/g, ' ');
        if (c) i.style.color = b.style.color = c;
        li.append(i, b, ...(l.note ? [' ' + l.note.replace(/\s*\n\s*/g, ' ')] : []));
      }
    }
    for (const n of W.notes || []) {
      if (n.head) put('h2', n.head, n.color);
      if (n.tex) {
        const z = 21,
          m = tex(n.tex),
          s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        s.setAttribute('viewBox', `0 0 ${m.w * z} ${m.h * z}`);
        s.style.width = m.w * z + 'px';
        s.innerHTML = drawing(
          [{ id: 'm', type: 'math', x: 0, y: 0, tex: n.tex, size: z, color: d.c.ink, center: false }],
          theme,
        );
        to.append(s);
      }
      if (n.text) put('p', n.text.replace(/\n/g, ' '), n.head ? null : n.color);
    }
  };
  const fitPage = () => {
    const was = phone;
    phone = 0;
    piled = null;
    root.classList.toggle('phone', small());
    if (small()) {
      draw = artist(fn, vars, same);
      box = null;
      paint(false);
      phone = box[2] / Math.min(innerWidth, innerHeight * 1.3);
    }
    if (!phone) {
      $('#words').textContent = said = '';
    }
    if (phone || was) {
      draw = artist(fn, vars, same);
      box = null;
      full = 0;
    }
    if (phone && innerWidth < innerHeight) {
      const at = q => {
          const d = draw(theme, { ...v, ...q }, { phone, yaw: 0, pitch: 0, zoom: 1 });
          return { els: d.els.filter(e => !e.page), keep: d.live.keep };
        },
        home = at({});
      piled = stack(
        [home, ...Object.entries(vars || {}).flatMap(([k, o]) => [o.min, o.max].map(n => at({ [k]: n })))],
        home.keep,
        innerWidth,
        phone,
      );
    }
    root.classList.toggle('piled', !!piled);
    svg.style.touchAction = deep === false ? 'auto' : phone ? 'pan-y pinch-zoom' : '';
  };
  visualViewport?.addEventListener('resize', () => {
    if (phone && deep) svg.style.touchAction = visualViewport.scale > 1.01 ? 'auto' : 'pan-y pinch-zoom';
  }); // zoomed in, a finger moves the page and not the model
  // ---- click a part to learn its name, and copy a short reference to give to an AI
  const own = e => (e.groupIds?.length ? e.groupIds[0].replace(/-\d+$/, '') : e.id),
    within = ([x, y], P) => {
      let c = false;
      for (let i = 0, j = P.length - 1; i < P.length; j = i++)
        if (P[i][1] > y !== P[j][1] > y && x < ((P[j][0] - P[i][0]) * (y - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0])
          c = !c;
      return c;
    };
  const spotOf = e => {
    const n = e.text.split('\n').length,
      w = measure(e.text, e.fontSize),
      x = e._align === 'right' ? e.x - w : e.x - (e._align === 'center' ? w / 2 : 0);
    return [x - 4, e.y - 2, x + w + 4, e.y + n * e.fontSize * 1.25 + 2];
  };
  const outline = E => {
    const A = theme === 'dark' ? '#b9a7ff' : '#6741d9',
      at = `fill="${A}" fill-opacity=".16" stroke="${A}" stroke-width="2.5" stroke-dasharray="7 5" pointer-events="none"`;
    return E.map(e =>
      e.type === 'text'
        ? picked.includes(e.text) &&
          (([a, b, c, f]) => `<rect x="${a}" y="${b}" width="${c - a}" height="${f - b}" ${at}/>`)(spotOf(e))
        : !picked.includes(own(e))
          ? ''
          : e.closed && e.fillStyle === 'solid'
            ? `<path d="M${e.points.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}Z" ${at}/>`
            : !e.points && !e.art && e.width
              ? `<rect x="${e.x}" y="${e.y}" width="${e.width}" height="${e.height}" ${at}/>`
              : '',
    ).join('');
  };
  const pick = e => {
    const m = svg.getScreenCTM().inverse(),
      spot = [m.a * e.clientX + m.e, m.d * e.clientY + m.f],
      P = piled?.blocks.map(b => [(spot[0] - b.x) / b.k, (spot[1] - b.y) / b.k]);
    let p = spot;
    const inBox = ([a, b, c, f]) => p[0] >= a && p[0] <= c && p[1] >= b && p[1] <= f,
      W = window.WHERE;
    const hit = shown.els.findLast(
        q => (
          P && (p = P[q.pile]),
          q.type === 'text'
            ? inBox(spotOf(q))
            : q.closed
              ? q.fillStyle === 'solid' && within(p, q.points)
              : q.width && !q.points && !q.art && inBox([q.x, q.y, q.x + q.width, q.y + q.height])
        ),
      ),
      name = hit && (hit.type === 'text' ? hit.text : own(hit));
    let at = W?.at[name] || W?.at[name?.replace(/\n/g, ' ')];
    if (hit?.of && at?.[1] !== hit.of && W?.at[hit.of]) at = [W.at[hit.of][0], hit.of]; // two labels can say the same words
    picked = name && at ? [name, at[1]] : null;
    const box = $('#pick');
    box.hidden = !picked;
    if (picked) {
      const who = hit.type === 'text' && at[1] ? at[1] : name;
      box.children[0].textContent = who.replace(/\n/g, ' ');
      box.children[1].textContent = `${W.file}:${at[0]}`;
      box.children[2].textContent = 'Copy for your AI';
      touch();
    }
    paint(false);
  };
  $('#pick button').onclick = async e => {
    const b = e.currentTarget,
      t = `${$('#pick b').textContent}, ${$('#pick span').textContent}`;
    try {
      await navigator.clipboard.writeText(t);
    } catch {
      const a = document.createElement('textarea');
      a.value = t;
      document.body.append(a);
      a.select();
      document.execCommand('copy');
      a.remove();
    }
    b.textContent = 'Copied';
  };
  // ---- a new version of the drawing: keep the view, and sketch in only what is new
  const faces = s => {
    const by = {};
    for (const f of s.faces) {
      let h = by[f.part.name] ?? 7;
      for (const l of f.loops) for (const q of l) for (const v of q) h = (Math.imul(h, 31) + Math.round(v * 100)) | 0;
      by[f.part.name] = h;
    }
    for (const p of s.parts) by[p.name] = `${by[p.name]}|${p.fill}|${p.stroke}`;
    return by;
  };
  const looks = d => {
    const F = (d.spaces || []).map(faces),
      key = new Map();
    for (const e of d.els) {
      const g = e.groupIds?.[0]?.replace(/-\d+$/, ''),
        part = F.find(f => g in f)?.[g],
        { id, seed, groupIds, pen, ...r } = e;
      key.set(
        e.id,
        g === 'shadow'
          ? 'shadow'
          : part
            ? `part|${g}|${part}`
            : d.marks?.[e.id] || (e.type === 'text' ? `text|${e.text}|${e.strokeColor}` : JSON.stringify(r)),
      );
    }
    return key;
  };
  const sketchIn = was => {
    const full = draw(theme, v, { phone, yaw, pitch, zoom, track: true }),
      now = looks(full),
      order = [];
    for (const [id, k] of now)
      if (!was.has(k)) {
        let g = order.find(q => q.k === k);
        if (!g) order.push((g = { k, ids: [] }));
        g.ids.push(id);
      }
    if (!order.length || calm) return paint(false);
    const T = Math.min(2200, 500 + order.length * 160),
      at = {};
    order.forEach((g, i) =>
      g.ids.forEach(id => {
        at[id] = (i / order.length) * 0.65;
      }),
    );
    fresh = new Set(Object.keys(at));
    paint(false);
    fresh = null;
    const d = shown,
      t0 = performance.now(),
      bare = d.els.map(e => at[e.id]);
    (function step() {
      if (shown !== d) return;
      const u = (performance.now() - t0) / T;
      d.els.forEach((e, i) => {
        if (bare[i] !== undefined) e.pen = Math.max(0, Math.min(1, (u - bare[i]) / 0.35));
      });
      svg.innerHTML = ink(d.els);
      if (u < 1) requestAnimationFrame(step);
      else paint(false);
    })();
  };
  const swap = M => {
    const old = opened(mod),
      was = new Set(looks(draw(theme, v, { phone, yaw, pitch, zoom, track: true })).values()),
      next = opened(M),
      start = valuesOf(old.vars),
      to = valuesOf(next.vars);
    touched = true;
    TEX.table = window.MATH;
    const go = artist(next.fn, next.vars),
      keep = Object.fromEntries(Object.keys(to).map(k => [k, k in v && start[k] === to[k] ? v[k] : to[k]]));
    go(theme, keep, { phone, yaw, pitch, zoom }); // throws here if it can't be drawn, before anything has changed
    mod = M;
    ({ fn, vars } = next);
    draw = go;
    same = null;
    v = keep;
    box = null;
    full = 0;
    fitPage();
    if (picked && !window.WHERE?.at[picked[0]]) {
      picked = null;
      $('#pick').hidden = true;
    }
    knobs();
    sketchIn(was);
    svg.style.cursor = deep ? '' : 'default';
  };
  const ask = () => {
      due ||= requestAnimationFrame(() => {
        due = 0;
        paint(true);
        clearTimeout(rest);
        rest = setTimeout(() => paint(false), 140);
      });
    },
    touch = () => {
      touched = true;
      $('#hint')?.classList.add('gone');
    };
  const turn = (a, b, z = 1) => {
    if (!deep) return;
    touch();
    yaw += a;
    pitch = Math.max(-60, Math.min(80, pitch + b));
    zoom = Math.max(0.5, Math.min(4, zoom * z));
    ask();
  };
  // one look to each side, at full quality, to show that it turns. Then it rests, for the battery's sake
  document.fonts.ready.then(() => {
    fitPage();
    let wide = innerWidth;
    addEventListener('resize', () => {
      if (innerWidth < 200 || (innerWidth === wide && small() === !!phone)) return;
      wide = innerWidth;
      fitPage();
      paint(false);
    });
    if (watching) {
      touched = true;
      return sketchIn(new Set());
    }
    paint(false);
    if (!deep) {
      $('#hint').remove();
      svg.style.cursor = 'default';
      svg.style.touchAction = 'auto'; /* nothing to turn, so two fingers zoom the page */
    } else {
      setTimeout(() => {
        paint(false);
        if (!touched && full < 90)
          (function sway(now, from = (sway.from ??= now)) {
            if (touched) return;
            const s = Math.max(0, now - from) / 3200,
              on = s < 1 && full < 60;
            yaw = on ? 14 * Math.sin(s * 2 * Math.PI) : 0;
            paint(false);
            if (on) requestAnimationFrame(sway);
          })(performance.now());
      });
    }
  });
  {
    let from = null;
    svg.onpointerdown = e => {
      from = fingers.size ? null : [e.clientX, e.clientY];
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      svg.setPointerCapture(e.pointerId);
      pinch = 0;
    };
    svg.onpointermove = e => {
      const a = fingers.get(e.pointerId);
      if (!a) return;
      if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) return;
      const k = 260 / Math.min(innerWidth, 900);
      fingers.set(e.pointerId, [e.clientX, e.clientY]);
      if (fingers.size > 1) {
        const [p, q] = [...fingers.values()],
          w = Math.hypot(p[0] - q[0], p[1] - q[1]);
        if (pinch) turn(0, 0, w / pinch);
        pinch = w;
      } else turn((e.clientX - a[0]) * k, (e.clientY - a[1]) * k * 0.6);
    };
    svg.onpointerup = svg.onpointercancel = e => {
      fingers.delete(e.pointerId);
      pinch = 0;
      if (e.type === 'pointerup' && from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) < 5) pick(e);
      from = null;
    };
    svg.addEventListener(
      'wheel',
      e => {
        if (!e.ctrlKey && !e.metaKey) return;
        e.preventDefault();
        turn(0, 0, Math.exp(-e.deltaY * 0.004));
      },
      { passive: false },
    );
    svg.ondblclick = () => {
      yaw = pitch = 0;
      zoom = 1;
      touch();
      ask();
    };
    svg.onkeydown = e => {
      const m = {
        ArrowLeft: [-8, 0],
        ArrowRight: [8, 0],
        ArrowUp: [0, -6],
        ArrowDown: [0, 6],
        '+': [0, 0, 1.15],
        '=': [0, 0, 1.15],
        '-': [0, 0, 1 / 1.15],
      }[e.key];
      if (m) {
        e.preventDefault();
        turn(...m);
      } else if (e.key === '0') svg.ondblclick();
      else if (e.key === 'Escape' && picked) {
        picked = null;
        $('#pick').hidden = true;
        paint(false);
      }
    };
  }
  const dials = [],
    knobs = () => {
      dials.length = 0;
      $('#play').textContent = '';
      for (const [k, o] of Object.entries(vars || {})) {
        const l = document.createElement('label'),
          i = document.createElement('input'),
          out = document.createElement('output'),
          say = () => {
            out.textContent = o.show ? o.show(v[k]) : `${+v[k].toFixed(2)}${o.unit || ''}`;
          };
        Object.assign(i, {
          type: 'range',
          name: k,
          min: o.min,
          max: o.max,
          step: o.step || 10 ** Math.floor(Math.log10((o.max - o.min) / 200)),
        });
        /* a round step, so the slider can stand where the drawing starts */ i.value = v[k];
        i.oninput = () => {
          v = { ...v, [k]: +i.value };
          touch();
          say();
          ask();
        };
        dials.push(() => {
          i.value = v[k];
          say();
        });
        say();
        l.append(o.label || k, i, out);
        $('#play').append(l);
      }
    };
  knobs();
  $('#theme').onclick = () => {
    theme = theme === 'dark' ? 'light' : 'dark';
    paint(false);
  };
  window.view = {
    set: (a, b, q, z = 1, fast) => {
      touched = true;
      [yaw, pitch, zoom] = [a, b, z];
      v = { ...v, ...q };
      dials.forEach(f => f());
      paint(fast);
    },
    paint,
    swap,
  };
  return window.view;
}
