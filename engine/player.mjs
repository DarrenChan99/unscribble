// The page: one stage, one desk under it for the line of text or the question, one bar of controls.
import rough from 'roughjs';
import { Player, tex, smooth, lerp, num } from './stage.mjs';
import { measure } from './kit.mjs';
import { paint, esc } from './paint.mjs';
import { scenesOf, number } from './lesson.mjs';
import { panel } from './ask.mjs';
const $ = (tag, props = {}, ...kids) => {
    const { cls, ...rest } = props,
      e = Object.assign(document.createElement(tag), rest);
    if (cls) e.className = cls;
    e.append(...kids.filter(k => k != null));
    return e;
  },
  NS = 'http://www.w3.org/2000/svg';
/** Text with $math$ and *marked* words. */
const rich = s =>
  esc(s)
    .split(/\$([^$]+)\$/)
    .map((t, i) =>
      i % 2
        ? inline(t.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&'))
        : t.replace(/\*([^*]+)\*/g, '<b>$1</b>'),
    )
    .join('');
const inline = src => {
  const m = tex(src),
    k = 1.12;
  return `<svg class="tex" role="img" aria-label="${esc(src)}" viewBox="0 0 ${m.w} ${m.h}" style="width:${m.w * k}em;height:${m.h * k}em;vertical-align:${(m.b - m.h) * k}em">${m.g.map(([d, x, y, s, c]) => `<path d="${d}" class="${c || ''}" transform="translate(${x} ${y}) scale(${s} ${-s})"/>`).join('')}</svg>`;
};
/** A pen outline around a page element. */
const gen = rough.generator();
let seed = 1;
function sketch(el) {
  const s = document.createElementNS(NS, 'svg'),
    n = seed++;
  s.setAttribute('class', 'edge');
  s.setAttribute('aria-hidden', 'true');
  el.prepend(s);
  new ResizeObserver(() => {
    const w = el.offsetWidth,
      h = el.offsetHeight,
      r = Math.min(14, h / 4),
      o = { seed: n, roughness: 0.9, strokeWidth: 1.6, preserveVertices: true };
    if (w)
      s.innerHTML = gen
        .toPaths(
          gen.path(
            `M${r} 2L${w - r} 2Q${w - 2} 2 ${w - 2} ${r}L${w - 2} ${h - r}Q${w - 2} ${h - 2} ${w - r} ${h - 2}L${r} ${h - 2}Q2 ${h - 2} 2 ${h - r}L2 ${r}Q2 2 ${r} 2`,
            o,
          ),
        )
        .map(p => `<path d="${p.d}"/>`)
        .join('');
  }).observe(el);
  return el;
}
const ICON = {
  play: 'M8.5 5.5L18.5 12L8.5 18.5Z',
  pause: 'M8.5 6L8.5 18M15.5 6L15.5 18',
  again: 'M5.5 12A6.5 6.5 0 1 0 8 6.9M8.6 3.2L7.8 7.2L11.8 8',
  back: 'M17.5 6.5L9.5 12L17.5 17.5ZM6.5 6.5L6.5 17.5',
  next: 'M6.5 6.5L14.5 12L6.5 17.5ZM17.5 6.5L17.5 17.5',
  full: 'M4.5 9L4.5 4.5L9 4.5M15 4.5L19.5 4.5L19.5 9M19.5 15L19.5 19.5L15 19.5M9 19.5L4.5 19.5L4.5 15',
  dark: 'M19 14A8 8 0 1 1 10 5A6.5 6.5 0 0 0 19 14Z',
  light:
    'M12 8A4 4 0 1 1 12 16A4 4 0 1 1 12 8M12 2.5L12 4.5M12 19.5L12 21.5M2.5 12L4.5 12M19.5 12L21.5 12M5.3 5.3L6.7 6.7M17.3 17.3L18.7 18.7M5.3 18.7L6.7 17.3M17.3 6.7L18.7 5.3',
};
/** How far a list of drawn things reaches: [left, top, right, bottom]. */
const reach = els => {
  const X = [],
    Y = [];
  for (const e of els) {
    if (e.points)
      for (const [x, y] of e.points) {
        X.push(x);
        Y.push(y);
      }
    else if (e.type === 'text') {
      const w = measure(e.text, e.fontSize),
        x = e.x - (e._align === 'center' ? w / 2 : e._align === 'right' ? w : 0);
      X.push(x, x + w);
      Y.push(e.y, e.y + e.fontSize * 1.25 * e.text.split('\n').length);
    } else if (e.type === 'math') {
      const m = tex(e.tex),
        w = m.w * e.size,
        x = e.x - (e.center ? w / 2 : 0);
      X.push(x, x + w);
      Y.push(e.y, e.y + m.h * e.size);
    } else {
      X.push(e.x, e.x + e.width);
      Y.push(e.y, e.y + e.height);
    }
  }
  return X.length ? [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] : null;
};
const icon = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k]}"/></svg>`;

export async function start(lesson) {
  await document.fonts.load('20px Excalifont');
  await document.fonts.ready;
  const scenes = scenesOf(lesson),
    p = new Player(scenes),
    media = q => matchMedia(`(prefers-${q})`),
    motion = media('reduced-motion: reduce'),
    sun = media('color-scheme: dark');
  let theme = window.lessonTheme || (sun.matches ? 'dark' : 'light'),
    chosen = !!window.lessonTheme,
    film = false,
    away = null,
    anim = 0;
  const first = {},
    tries = {},
    quiz = scenes.filter(s => s.def.kind === 'quiz').map(s => s.name),
    extra = () => ({
      score: quiz.map(n => first[n]),
      ...(scenes[p.where()[0]].space ? { _yaw: turned.yaw, _pitch: turned.pitch, _zoom: turned.zoom } : {}),
    }),
    still = () => motion.matches && !film;
  const turned = { yaw: 0, pitch: 0, zoom: 1 };
  let looping = 0;
  document.title = lesson.title;
  const stage = document.createElementNS(NS, 'svg'),
    world = document.createElementNS(NS, 'g'),
    knobs = document.createElementNS(NS, 'g');
  stage.id = 'stage';
  stage.setAttribute('role', 'group');
  stage.append(world, knobs);
  const btn = (id, label, key, go) => {
    const b = $('button', { id, type: 'button', title: `${label} (${key})`, onclick: go });
    b.setAttribute('aria-label', label);
    return b;
  };
  const desk = $('section', { id: 'desk' }),
    playB = btn('play', 'Play', 'Space', () => toggle()),
    backB = btn('back', 'Step back', '←', () => step(-1)),
    nextB = btn('next', 'Step forward', '→', () => step(1)),
    themeB = btn('theme', 'Light or dark', 'D', () => setTheme(theme === 'dark' ? 'light' : 'dark', true));
  const name = $('button', { id: 'name', type: 'button', title: 'Chapters and keys (C)' }),
    range = $('input', { type: 'range', min: 0, max: 1, step: 0.0005, value: 0 }),
    fill = $('div', { id: 'track' });
  range.setAttribute('aria-label', 'Place in the lesson');
  backB.innerHTML = icon('back');
  nextB.innerHTML = icon('next');
  // the bar is cut into chapters: the steps of an explainer, the scenes of a lesson. Short ones get room for a finger
  const one = scenes.filter(s => s.def.kind !== 'check').length === 1,
    plain = x => (typeof x === 'string' ? x.replace(/[*$]/g, '') : ''),
    GROUP = { check: 'Quick check', followup: 'What if', quiz: 'Quiz', practice: 'Practice' },
    segs = one
      ? scenes[0].steps
          .filter(x => x.text)
          .map((x, i, L) => ({
            a: i ? x.t0 : 0,
            title: plain(x.text),
            asks: scenes[0].asks
              .filter(
                q => !q.free && q.kind !== 'rest' && q.t >= (i ? x.t0 : 0) - 1e-6 && q.t < (L[i + 1]?.t0 ?? 1e9) - 1e-6,
              )
              .map(q => q.t),
            steps: [],
          }))
      : [];
  scenes.forEach((s, i) => {
    if (one && !i) return;
    const kind = GROUP[s.def.kind],
      a = p.starts[i];
    let g = segs.at(-1);
    if (!kind || g?.kind !== kind) segs.push((g = { a, kind, title: kind || s.def.title, asks: [], steps: [] }));
    g.asks.push(...s.asks.filter(q => q.kind !== 'rest').map(q => q.t + a));
    if (!kind) g.steps.push(...s.steps.slice(1).map(x => x.t0 + a));
  });
  if (!segs.length) segs.push({ a: 0, title: lesson.title, asks: [] });
  segs.forEach((g, i) => {
    g.b = segs[i + 1]?.a ?? p.dur;
  });
  {
    const least = p.dur / 60;
    for (const g of segs) g.w = Math.max(least, g.b - g.a);
    let x = 0;
    const all = segs.reduce((s, g) => s + g.w, 0);
    for (const g of segs) {
      g.w /= all;
      g.x = x;
      x += g.w;
    }
  }
  const segAt = (t = p.t) =>
      Math.max(
        0,
        segs.findLastIndex(g => t >= g.a - 1e-6),
      ),
    part = (g, t) => Math.max(0, Math.min(1, (t - g.a) / (g.b - g.a || 1))),
    toBar = () => {
      const g = segs[segAt()];
      return g.x + g.w * part(g, p.t);
    },
    toTime = x => {
      const g =
        segs[
          Math.max(
            0,
            segs.findLastIndex(g => x >= g.x - 1e-9),
          )
        ];
      return Math.min(p.dur, g.a + ((x - g.x) / g.w) * (g.b - g.a));
    };
  fill.append(
    ...segs.map(g => {
      const d = $('i');
      d.style.flexGrow = g.w * 1000;
      d.append(
        $('u'),
        ...g.steps.map(t => {
          const m = $('s');
          m.style.left = part(g, t) * 100 + '%';
          return m;
        }),
        ...g.asks.map(t => {
          const m = $('em');
          m.style.left = part(g, t) * 100 + '%';
          return m;
        }),
      );
      return d;
    }),
  );
  const clock = $('span', { id: 'clock' }),
    tip = $('div', { id: 'tip', hidden: true }),
    mmss = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
  let speed = 1;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 2],
    pace = n => {
      speed = SPEEDS.includes(n) ? n : 1;
      speedB.textContent = `${speed}×`;
      speedB.setAttribute('aria-label', `Speed, ${speed} times`);
      remember();
    },
    faster = (d, round) => {
      const i = SPEEDS.indexOf(speed) + d;
      pace(SPEEDS[round ? (i + SPEEDS.length) % SPEEDS.length : Math.max(0, Math.min(SPEEDS.length - 1, i))]);
    },
    speedB = $('button', {
      id: 'speed',
      type: 'button',
      title: 'Speed (< and >)',
      textContent: '1×',
      onclick: () => faster(1, true),
    });
  speedB.setAttribute('aria-label', 'Speed, 1 times');
  // ---- where you were, kept in this browser only. Another version of the lesson starts fresh
  const slot = 'lesson:' + lesson.title,
    version = `${p.dur.toFixed(2)}/${scenes.length}`;
  let saving = 0,
    fresh = false;
  const save = () => {
      saving = 0;
      if (film || !fresh) return;
      try {
        localStorage.setItem(
          slot,
          JSON.stringify({ version, t: p.t, held: p.held, done: p.done, first, tries, speed }),
        );
      } catch {}
    },
    remember = () => {
      saving ||= setTimeout(save, 300);
    };
  const recall = () => {
    let m;
    try {
      m = JSON.parse(localStorage.getItem(slot));
    } catch {}
    if (m?.version !== version || !Array.isArray(m.held) || !Array.isArray(m.done)) return false;
    pace(m.speed);
    if (!(m.t > 1 && m.t < p.dur - 0.3)) return false;
    m.held.forEach((h, i) => {
      p.held[i] = h || {};
    });
    m.done.forEach((d, i) => {
      p.done[i] = d || {};
    });
    Object.assign(first, m.first);
    Object.assign(tries, m.tries);
    p.seek(m.t);
    return true;
  };
  /** Everything as if nobody had been here: a lesson you start again asks again. */
  const reset = () => {
    p.held = scenes.map(() => ({}));
    p.done = scenes.map(() => ({}));
    for (const o of [first, tries]) for (const k in o) delete o[k];
    for (const s of scenes) for (const q of s.asks) delete q.note;
    shown = null;
    knobs.of = null;
    away = null;
    seen.hidden = true;
    p.seek(0);
  };
  const seen = $(
    'div',
    { id: 'seen', hidden: true },
    $('span', { textContent: 'Back where you were.' }),
    $('button', {
      type: 'button',
      cls: 'link',
      textContent: 'Start over',
      onclick: () => {
        reset();
        run();
      },
    }),
  );
  const fullB = btn('full', 'Full screen', 'F', () =>
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen?.()?.catch(() => {}),
  );
  fullB.innerHTML = icon('full');
  fullB.hidden = !document.fullscreenEnabled;
  /** What is on the screen, in few words, for whoever answers. */
  const context = () => {
    const [i, t] = p.where(),
      s = scenes[i],
      v = p.frame(theme, extra()).v,
      a = p.pending(),
      q = a && a.q.kind !== 'rest' ? a.q : null,
      said = s.steps
        .filter(x => x.t0 <= t + 1e-6 && x.text)
        .map(x => (typeof x.text === 'function' ? x.text({ ...v }) : x.text)),
      pick = q?.options?.[p.held[i][q.id]?.[q.id]];
    return {
      lesson: lesson.title,
      idea: lesson.keep,
      scene: s.def.title,
      said,
      ...(q
        ? {
            question: q.ask,
            options: q.options?.map(o => o.t),
            answered: a.done,
            ...(pick ? { theyPicked: pick.t } : {}),
            ...(a.done ? {} : { rightAnswerIsHidden: true }),
          }
        : {}),
      ...(q && !q.options
        ? {
            values: Object.fromEntries(
              Object.entries(v)
                .filter(([k, x]) => typeof x === 'number' && k[0] !== '_')
                .map(([k, x]) => [k, +x.toFixed(2)]),
            ),
          }
        : {}),
    };
  };
  const side = panel({
    $,
    rich,
    sketch,
    title: lesson.title,
    context,
    pause: () => {
      p.pause();
      render();
    },
    tell: (q, right, value) =>
      window.webkit?.messageHandlers?.lesson?.postMessage({
        lesson: lesson.title,
        scene: scenes[p.where()[0]].name,
        kind: 'asked',
        question: q.ask,
        answer: value,
        right,
        tries: 1,
      }),
  });
  const askB = $('button', {
    id: 'askb',
    type: 'button',
    cls: 'link',
    textContent: 'Ask',
    title: 'Ask about this (/)',
    onclick: () => side.show(),
  });
  const canAsk = !!(window.LESSON_ASK || window.webkit?.messageHandlers?.lesson);
  askB.hidden = !canAsk;
  if (lesson.explain) document.documentElement.dataset.explain = '';
  // ---- turning a 3D picture. Any time: while it plays, at a stop, or while a slider is open
  const flat = { k: 1, x: 0, y: 0 };
  /* a flat picture made bigger, and moved by */ const spin = $('button', {
      id: 'spin',
      type: 'button',
      cls: 'link',
      onclick: () => unturn(),
    }),
    solid = () => !!scenes[p.where()[0]].space,
    isTurned = () => turned.yaw || turned.pitch || turned.zoom !== 1 || flat.k !== 1;
  let spun = false,
    back = 0,
    due = 0;
  /** Flat: k times bigger around a point of the picture, then moved. The edge never comes further in than it starts. */
  const closer = (f, at, dx = 0, dy = 0) => {
    const v = p.frame(theme).view,
      k = Math.max(1, Math.min(5, flat.k * f)),
      c = [v[0] + v[2] / 2 + flat.x, v[1] + v[3] / 2 + flat.y],
      q = at || c,
      w = (v[2] / 2) * (1 - 1 / k),
      h = (v[3] / 2) * (1 - 1 / k),
      n = [q[0] - ((q[0] - c[0]) * flat.k) / k + dx, q[1] - ((q[1] - c[1]) * flat.k) / k + dy];
    flat.k = k;
    flat.x = Math.max(-w, Math.min(w, n[0] - v[0] - v[2] / 2));
    flat.y = Math.max(-h, Math.min(h, n[1] - v[1] - v[3] / 2));
    redraw();
  };
  const redraw = () => {
      due ||= requestAnimationFrame(() => {
        due = 0;
        render();
      });
    },
    turn = (a, b, z = 1) => {
      back++;
      spun = true;
      turned.yaw = (turned.yaw + a) % 360;
      const v = p.frame(theme).v,
        at = Math.max(-85, Math.min(89, v.pitch + turned.pitch + b));
      turned.pitch = at - v.pitch;
      turned.zoom = Math.max(0.4, Math.min(4, turned.zoom * z));
      redraw();
    };
  const unturn = () => {
    flat.k = 1;
    flat.x = flat.y = 0;
    const id = ++back,
      f = {
        yaw: turned.yaw > 180 ? turned.yaw - 360 : turned.yaw < -180 ? turned.yaw + 360 : turned.yaw,
        pitch: turned.pitch,
        zoom: turned.zoom,
      },
      t0 = performance.now();
    (function go(now) {
      if (id !== back) return;
      const u = still() ? 1 : smooth(Math.max(0, now - t0) / 500);
      turned.yaw = f.yaw * (1 - u);
      turned.pitch = f.pitch * (1 - u);
      turned.zoom = f.zoom + (1 - f.zoom) * u;
      render();
      if (u < 1) requestAnimationFrame(go);
    })(t0);
  };
  /** The story is about to turn the view itself, so give it back first. */
  const yieldView = () => {
    if (!isTurned()) return;
    const [i, t] = p.where(),
      end = scenes[i].stops.find(x => x > t + 0.02) ?? scenes[i].dur;
    if (
      ['$yaw', '$pitch', '$zoom'].some(k =>
        (scenes[i].tracks[k] || []).some(g => !g.ask && g.t0 >= t - 0.02 && g.t0 < end),
      )
    )
      unturn();
  };
  document.body.append(side.root);
  document.body.prepend(
    $(
      'main',
      {},
      $('div', { id: 'wall' }, stage, spin, seen),
      desk,
      $(
        'footer',
        {},
        $('div', { id: 'scrub' }, fill, range, tip),
        $('div', { id: 'bar' }, backB, playB, nextB, clock, name, speedB, askB, themeB, fullB),
      ),
    ),
  );
  // ---- chapters and keys, in one small list
  const KEYS = [
    ['Space', 'play or pause'],
    ['← →', 'step back, step forward'],
    ['1 to 9', 'choose an answer'],
    ['Enter', 'go on'],
    ['< >', 'slower, faster'],
    ['D', 'light or dark'],
    ['F', 'full screen'],
    ['+ − 0', 'zoom, and back'],
    ...(scenes.some(s => s.space) ? [['Shift ← →', 'turn the picture']] : []),
  ];
  const menu = $(
    'div',
    { id: 'menu', popover: 'auto' },
    $(
      'nav',
      {},
      ...segs.map((g, i) => {
        const b = $(
          'button',
          {
            type: 'button',
            onclick: () => {
              menu.hidePopover?.();
              away = null;
              p.seek(g.a + 0.001);
              yieldView();
              run();
            },
          },
          $('span', { textContent: g.title || `Part ${i + 1}` }),
          $('span', { textContent: mmss(g.a) }),
        );
        return b;
      }),
    ),
    $('dl', {}, ...KEYS.flatMap(([k, t]) => [$('dt', { textContent: k }), $('dd', { textContent: t })])),
  );
  menu.setAttribute('aria-label', 'Chapters and keys');
  document.body.append(menu);
  name.setAttribute('popovertarget', 'menu');
  const chapters = () => menu.togglePopover?.();
  menu.addEventListener('toggle', e => {
    if (e.newState !== 'open') return;
    const n = segAt();
    [...menu.firstChild.children].forEach((b, i) => {
      i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current');
    });
    menu.firstChild.children[n]?.focus();
  });

  /** Always in the same place. While it plays, it jumps to the next idea; at a stop, it goes on. */
  const go = sketch(
      $('button', { type: 'button', cls: 'go', onclick: () => forward() }, $('span', { textContent: 'Go on' })),
    ),
    atEnd = () => p.t >= p.dur - 1e-6;
  // the row with Go on stays put for good; only what is above it and beside it changes
  const top = $('div', { cls: 'top' }),
    extras = $('div', { cls: 'top' }),
    foot = $('div', { cls: 'foot' }, extras, go),
    line1 = $('p', { cls: 'say' });
  line1.setAttribute('role', 'status');
  desk.append(top, foot);

  // ---- drawing a moment
  const drawn = new Map();
  let shown = null;
  /** On a phone: crop to what the scene draws, put what stands on the right under the left if that makes it bigger, and never set words under 11 pixels. */
  const upright = matchMedia('(max-width: 640px) and (orientation: portrait)'),
    sideways = matchMedia('(max-height: 500px) and (min-width: 560px)'),
    fits = new Map(),
    PX = 11.3,
    room = () =>
      upright.matches
        ? [innerWidth - 8, innerHeight - 84 - 46 - (lesson.explain ? Math.min(304, innerHeight * 0.39) : 320)]
        : [stage.clientWidth, stage.clientHeight];
  const fit = i => {
    if (film || (!upright.matches && !sideways.matches)) return null;
    if (!fits.has(i)) fits.set(i, plan(scenes[i]));
    return fits.get(i);
  };
  const words = (e, min) => {
    const l = !e.points && e.label && (typeof e.label === 'string' ? { text: e.label } : e.label);
    if (l) {
      const was = l.fontSize || 18,
        to = Math.min(
          min,
          was * 1.8,
          (was * (e.width - 8)) / measure(l.text, was),
          e.height / 1.2 / l.text.split('\n').length,
        );
      return to > was ? { ...e, label: { ...l, fontSize: to } } : e;
    }
    const n = e.type === 'text' ? 'fontSize' : e.type === 'math' ? 'size' : null;
    if (!n || e[n] >= min) return e;
    const to = Math.min(min, e[n] * 1.8),
      rows = e.type === 'text' ? 1.25 * e.text.split('\n').length : tex(e.tex).h;
    return { ...e, [n]: to, y: e.y - ((to - e[n]) * rows) / 2 };
  };
  const shift = (e, x, y) =>
    e.points ? { ...e, points: e.points.map(p => [p[0] + x, p[1] + y]) } : { ...e, x: e.x + x, y: e.y + y };
  function plan(s) {
    const zooms = s.tracks['cam.w']?.some(g => g.to !== 960),
      times = [...s.stops, ...(s.space ? [] : Array.from({ length: Math.ceil(s.dur / 0.6) }, (_, n) => n * 0.6))],
      all = new Map(),
      W = [],
      [w, h] = room();
    for (const t of times)
      for (const held of [
        {},
        ...s.asks.flatMap(a => [
          ...(a.sliders || (a.slider ? [a.slider] : [])).flatMap(m =>
            [m.min, m.max].map(x => ({ [a.id]: { [m.of]: x } })),
          ),
          ...(a.demo ? [{ [a.id]: a.demo }] : []),
        ]),
      ])
        for (const q of s.frame(Math.min(t, s.dur - 0.4), held, theme).parts)
          for (const e of q.els) {
            const k = q.name + JSON.stringify([e.x, e.y, e.points?.[0], e.points?.at(-1), e.text, q.dx, q.dy]);
            if (!all.has(k)) all.set(k, [q.name === 'world' && s.space, e, q.dx, q.dy, q.name]);
          }
    const from = new Map();
    for (const [solid, e, x, y, name] of all.values()) {
      const at = x || y ? shift(e, x, y) : e;
      from.set(at, name);
      ((solid ? W : all).els ??= []).push(at);
    }
    const flat = all.els || [],
      turn = W.els ? reach(W.els) : null,
      items = flat.map(e => [e, reach([e])]).filter(q => q[1]);
    if (zooms || (!items.length && !turn)) return { min: PX / Math.min(w / 960, h / 540) };
    // places where nothing crosses, from left to right. One part comes apart only at a wide gap, a table never
    const spans = [...items.map(([e, b]) => [b[0], b[2], from.get(e)]), ...(turn ? [[turn[0], turn[2]]] : [])].sort(
        (a, b) => a[0] - b[0],
      ),
      cuts = [null];
    let [, far, last] = spans[0];
    for (const [a, b, name] of spans) {
      if (s.name !== 'summary' && a > far + (name === last ? 70 : 26) && a > 300 && a < 800) cuts.push(a - 2);
      if (b > far) {
        far = b;
        last = name;
      }
    }
    let best = null;
    for (const cut of cuts) {
      if (cut !== null && (!upright.matches || s.asks.some(q => q.handles?.some(k => k.at(s.vals(q.t, {}))[0] > cut))))
        continue;
      let min = 18,
        f;
      for (let n = 0; n < 6; n++) {
        const L = [],
          R = [];
        for (const [e, b] of items) (cut !== null && b[0] >= cut ? R : L).push(words(e, min));
        const a = reach(L),
          box = [a, turn]
            .filter(Boolean)
            .reduce(
              (p, q) =>
                p ? [Math.min(p[0], q[0]), Math.min(p[1], q[1]), Math.max(p[2], q[2]), Math.max(p[3], q[3])] : q,
              null,
            );
        if (!box) {
          f = null;
          break;
        }
        let [x0, y0, x1, y1] = box,
          dx = 0,
          dy = 0;
        if (R.length) {
          const r = reach(R),
            c = (x0 + x1) / 2;
          dx = c - (r[0] + r[2]) / 2;
          dy = y1 + 22 - r[1];
          x0 = Math.min(x0, r[0] + dx);
          x1 = Math.max(x1, r[2] + dx);
          y1 = r[3] + dy;
        }
        if (cut === null) {
          x0 = Math.max(0, x0);
          x1 = Math.min(960, x1);
          y0 = Math.max(0, y0);
          y1 = Math.min(540, y1);
          const t = reach(L.filter(e => e.type === 'text'));
          if (t) {
            x0 = Math.min(x0, t[0]);
            x1 = Math.max(x1, t[2]);
            y1 = Math.max(y1, t[3]);
          }
        }
        const wide = Math.max(x1 - x0 + 16, w / 0.8),
          v = [(x0 + x1 - wide) / 2, y0 - 8, wide, y1 - y0 + 16],
          k = Math.min(w / v[2], h / v[3]);
        f = { view: v, cut, dx, dy, k, min: PX / k };
        if (Math.abs(f.min - min) < 0.1) break;
        min = f.min;
      }
      if (f && (!best || f.k > best.k * 1.08)) best = f;
    }
    if (best) best.tall = Math.min(h, (best.view[3] * w) / best.view[2]);
    return best;
  }
  const refit = new WeakMap(),
    fitted = (els, f, solid) => {
      if (!f) return els;
      let m = refit.get(els);
      if (m?.f !== f)
        refit.set(
          els,
          (m = {
            f,
            els: els.map(e => {
              if (!solid && f.cut != null && (reach([e])?.[0] ?? 0) >= f.cut) e = shift(e, f.dx, f.dy);
              return words(e, f.min);
            }),
          }),
        );
      return m.els;
    };
  const again = () => {
    fits.clear();
    flat.k = 1;
    flat.x = flat.y = 0;
    render();
  };
  let sized = '';
  addEventListener('resize', () => {
    const now = `${innerWidth}/${Math.round(innerHeight / 40)}`;
    if (now !== sized) {
      sized = now;
      again();
    }
  });
  let high = null;
  /** Change a control only when it is different. Rebuilding one between mouse down and mouse up swallows the click. */
  const face = (b, name, label) => {
      if (b.dataset.face === name) return;
      b.dataset.face = name;
      b.innerHTML = icon(name);
      if (label) b.setAttribute('aria-label', label);
    },
    word = (e, t) => {
      if (e.textContent !== t) e.textContent = t;
    };
  function render() {
    const here = p.where()[0],
      f = fit(here),
      F = p.frame(theme, extra(), still());
    if (flat.of !== here) Object.assign(flat, { of: here, k: 1, x: 0, y: 0 });
    for (const q of F.parts) {
      const solid = q.name === 'world' && scenes[here].space;
      q.els = fitted(q.els, f, solid);
      if (q.from) q.from = fitted(q.from, f, solid);
    }
    const V = f?.view || F.view,
      tall = upright.matches && !film ? `${Math.round((f?.tall || (innerWidth - 8) * 0.5625) + 46)}px` : '';
    if (tall !== high) {
      high = tall;
      tall
        ? document.documentElement.style.setProperty('--pic', tall)
        : document.documentElement.style.removeProperty('--pic');
    }
    const view = [
      V[0] + flat.x + (V[2] / 2) * (1 - 1 / flat.k),
      V[1] + flat.y + (V[3] / 2) * (1 - 1 / flat.k),
      V[2] / flat.k,
      V[3] / flat.k,
    ]
      .map(n => n.toFixed(2))
      .join(' ');
    if (stage.getAttribute('viewBox') !== view) stage.setAttribute('viewBox', view);
    const keep = new Set();
    let prev = null;
    for (const part of F.parts) {
      // only parts that changed touch the page
      const key = p.where()[0] + part.name;
      keep.add(key);
      let d = drawn.get(key);
      if (!d) {
        d = { g: document.createElementNS(NS, 'g') };
        drawn.set(key, d);
      }
      const now =
        part.from || part.pen < 1 ? null : JSON.stringify([part.alpha, part.dx, part.dy, part.rot, part.scale, theme]);
      if (!now || now !== d.now || part.els !== d.els) {
        const html = paint(part, theme);
        if (html !== d.html) {
          d.g.innerHTML = d.html = html;
        }
        d.now = now;
        d.els = part.els;
      }
      const at = prev ? prev.nextSibling : world.firstChild;
      if (at !== d.g) world.insertBefore(d.g, at);
      prev = d.g;
    }
    for (const [k, d] of drawn)
      if (!keep.has(k)) {
        d.g.remove();
        drawn.delete(k);
      }
    const [i, t] = p.where(),
      s = scenes[i],
      ask = p.pending(),
      last = s.asks.findLast(a => a.t <= t + 1e-6 && a.kind !== 'rest'),
      line = s.steps.findLast(x => x.t0 <= t + 1e-6);
    const q = ask && ask.q.kind !== 'rest' ? ask.q : last && (!line?.text || line.t0 < last.t) ? last : null,
      text = q ? null : typeof line?.text === 'function' ? line.text({ ...F.v }) : line?.text || '',
      key = q ? `${i}/${q.id}` : text;
    if (key !== shown) {
      shown = key;
      if (q) question(q, i);
      else {
        looping++;
        desk.note = desk.pick = desk.slide = null;
        if (top.firstChild !== line1) top.replaceChildren(line1);
        line1.innerHTML = rich(text);
        extras.replaceChildren();
        foot.className = 'foot end';
        foot.hidden = film;
      }
    }
    desk.dataset.wait = ask ? (ask.done ? 'done' : 'you') : '';
    stage.setAttribute('aria-label', text || s.def.title);
    go.hidden = !!ask && !ask.done;
    word(
      go.lastChild,
      atEnd() || ((ask?.q.kind === 'rest' || ask?.q.free) && i === scenes.length - 1)
        ? 'Start again'
        : p.playing
          ? 'Skip'
          : 'Go on',
    );
    go.classList.toggle('ready', !p.playing && go.lastChild.textContent === 'Go on');
    handles(ask && !film ? ask.q : null, F.v, s);
    spin.hidden = film || (!isTurned() && (!s.space || spun));
    if (!spin.hidden) word(spin, isTurned() ? 'Reset view' : 'Drag to turn it');
    stage.classList.toggle('solid', !!s.space || flat.k > 1);
    if (!p.playing) remember();
    bar();
  }
  function bar() {
    const s = scenes[p.where()[0]];
    const n = segAt();
    face(
      playB,
      p.playing ? 'pause' : atEnd() ? 'again' : 'play',
      p.playing ? 'Pause' : atEnd() ? 'Start again' : 'Play',
    );
    word(name, s.def.title);
    word(clock, `${mmss(p.t)} / ${mmss(p.dur)}`);
    range.value = toBar();
    range.setAttribute('aria-valuetext', `${mmss(p.t)}, ${segs[n].title || s.def.title}`);
    [...fill.children].forEach((d, k) => {
      d.className = k === n ? 'now' : '';
      d.firstChild.style.width = 100 * part(segs[k], p.t) + '%';
    });
  }

  /** Going back plays the picture backward, fast. Anything else that moves the clock takes over at once. */
  let aim = null,
    rew = 0;
  const rewind = () => {
    const from = p.t,
      to = p.stops.findLast(x => x < (aim ?? from) - 1e-6) ?? 0,
      id = ++rew;
    p.pause();
    if (still()) {
      p.seek(to);
      aim = null;
      return render();
    }
    aim = to;
    const t0 = performance.now(),
      ms = Math.min(600, 200 + (from - to) * 60);
    let at = p.t;
    (function go(now) {
      if (id !== rew) return;
      if (p.playing || p.t !== at) {
        aim = null;
        return;
      }
      const u = Math.max(0, now - t0) / ms;
      p.seek(u >= 1 ? to : from + (to - from) * smooth(u));
      at = p.t;
      render();
      u < 1 ? requestAnimationFrame(go) : (aim = null);
    })(t0);
  };
  // ---- things to drag
  let grip = null,
    toWorld = null,
    moved = null;
  const flush = () => {
    const f = moved;
    moved = null;
    f?.();
  };
  function handles(q, v, s) {
    const list = q?.handles || [];
    if (knobs.of !== q || knobs.theme !== theme) {
      knobs.of = q;
      knobs.theme = theme;
      grip = moved = null;
      knobs.replaceChildren(
        ...list.map((h, n) => {
          const g = document.createElementNS(NS, 'g');
          g.setAttribute('class', `knob ${h.color || 'violet'}`);
          g.setAttribute('tabindex', '0');
          g.setAttribute('role', 'slider');
          g.setAttribute('aria-label', h.label);
          g.innerHTML = '<circle r="36" class="hit"/><circle r="15" class="halo"/><circle r="8" class="dot"/>';
          const put = (x, y) => {
            hold(h.set(x, y, p.frame(theme, extra()).v));
          };
          g.onpointerdown = e => {
            e.preventDefault();
            g.focus({ preventScroll: true });
            g.setPointerCapture(e.pointerId);
            grip = n;
            toWorld = stage.getScreenCTM().inverse();
          };
          g.onpointermove = e => {
            if (grip !== n) return;
            const c = new DOMPoint(e.clientX, e.clientY).matrixTransform(toWorld);
            if (!moved) requestAnimationFrame(flush);
            moved = () => put(c.x, c.y);
          };
          g.onpointerup = g.onpointercancel = () => {
            if (grip === n) {
              flush();
              grip = null;
              judge(true);
            }
          };
          g.onkeydown = e => {
            const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
            if (!d) return;
            e.preventDefault();
            e.stopPropagation();
            const [x, y] = h.at(p.frame(theme, extra()).v),
              st = h.step || 24;
            put(x + d[0] * st, y + d[1] * st);
            judge(true);
          };
          return g;
        }),
      );
      if (list.length && !p.done[p.where()[0]][q.id] && document.activeElement === document.body)
        knobs.firstChild.focus({ preventScroll: true });
    }
    if (!list.length) return;
    const big = Math.max(1, 0.7 / (stage.getScreenCTM()?.a || 1));
    list.forEach((h, n) => {
      const [x, y] = h.at(v),
        g = knobs.children[n];
      g.setAttribute('transform', `translate(${x} ${y}) scale(${big})`);
      g.setAttribute('aria-valuetext', h.say ? h.say(v) : `${Math.round(x)}, ${Math.round(y)}`);
    });
  }

  // ---- questions
  let off = null;
  const say = (kind, text) => {
    desk.note.className = `note ${kind}`;
    desk.note.innerHTML = rich(text);
    if (text) requestAnimationFrame(() => (desk.scrollTop = desk.scrollHeight)); // on a short screen the reason would be below the answers
  };
  function tell(q, right, value) {
    const [i] = p.where(),
      n = scenes[i].name;
    tries[n] = (tries[n] || 0) + 1;
    first[n] ??= right;
    window.webkit?.messageHandlers?.lesson?.postMessage({
      lesson: lesson.title,
      scene: n,
      kind: scenes[i].def.kind || 'scene',
      question: q.ask,
      answer: String(value),
      right,
      tries: tries[n],
    });
  }
  function solved(q, vars, text, kind = 'good') {
    p.hold(vars, true);
    q.note = [kind, text];
    say(kind, text);
    render();
  }
  const hold = vars => {
    p.hold(vars);
    render();
    judge(false);
  };
  function judge(settled) {
    // a drag or slider goal: true, or a hint about what is still missing
    const a = p.pending();
    if (!a || !desk.note) return;
    const { q } = a,
      v = p.frame(theme, extra()).v;
    if (q.free) return say('', q.done ? q.done(v) : '');
    if (!q.handles && !q.slider && !q.sliders) return;
    const g = q.goal ? q.goal(v) : true,
      praise = () => (typeof q.done === 'function' ? q.done(v) : q.done || 'Good. Keep playing, or go on.');
    if (g !== true) return say('', g || q.hint || ''); // even after it is solved: the line always tells the truth about the picture
    if (a.done) return say('good', praise());
    if (settled || !q.goal) {
      if (q.goal) tell(q, true, 'done');
      solved(q, {}, praise());
    }
  }
  function question(q, i) {
    const done = () => p.done[i][q.id],
      picks = p.held[i][q.id] || {},
      note = $('p', { cls: 'note' }),
      body = $('div', { cls: 'body' });
    note.setAttribute('role', 'status');
    desk.note = note;
    const again = $('button', {
      type: 'button',
      cls: 'link',
      hidden: true,
      textContent: 'Watch that part again',
      onclick: () => {
        away = p.t;
        p.seek(p.starts[scenes.findIndex(s => s.name === q.back)]);
        p.play();
        render();
      },
    });
    const id = q.id,
      right = q.options?.findIndex(o => o.ok),
      pass = (vars, text) => {
        again.hidden = true;
        if (reveal) reveal.hidden = true;
        solved(q, vars, text);
        if (q.reveals) resume();
      },
      miss = text => {
        say('bad', text);
        desk.note.classList.add('shake');
        again.hidden = !q.back;
        if (reveal) reveal.hidden = false;
      };
    let show = null,
      reveal = null;
    if (q.options) {
      // a wrong one stays marked, so you can read its reason and try again
      body.className = 'body cards';
      if (q.options.length === 4 && q.options.every(o => o.t.length < 14)) body.classList.add('four');
      const cards = [];
      for (const [k, n] of q.order.entries()) {
        const o = q.options[n],
          b = (cards[n] = sketch(
            $(
              'button',
              { type: 'button', cls: 'card' },
              $('kbd', { textContent: k + 1 }),
              $('span', { innerHTML: rich(o.t) }),
            ),
          ));
        b.dataset.n = n;
        body.append(b);
        if (done() && picks[id] === n) b.classList.add(q.predict ? 'mine' : 'right');
        b.onclick = () => {
          if (film) return;
          if (q.predict) {
            cards.forEach(c => c.classList.toggle('mine', c === b));
            if (!done()) tell(q, !!o.ok, o.t);
            solved(q, { [id]: n }, o.why || 'Locked in. Let’s see.', '');
            return setTimeout(() => {
              if (p.pending()?.q === q && !p.playing) resume();
            }, 900);
          } // back here later, you can change your mind and see it again
          if (done()) return say(o.ok ? 'good' : '', o.why); // once it is solved, the others still say why not
          tell(q, !!o.ok, o.t);
          b.classList.add(o.ok ? 'right' : 'wrong');
          o.ok ? pass({ [id]: n }, o.why) : miss(o.why);
        };
      }
      desk.cards = cards;
      desk.pick = k => cards[q.order[k]]?.click();
      if (!q.predict)
        show = () => {
          tell(q, false, 'shown');
          cards[right].classList.add('right');
          pass({ [id]: right }, q.options[right].why);
        };
    } else desk.pick = null;
    desk.box = null;
    if (q.kind === 'number') {
      const box = (desk.box = $('input', {
          type: 'text',
          inputMode: 'text',
          autocomplete: 'off',
          placeholder: '?',
          maxLength: 24,
          value: picks[id] ?? '',
        })),
        check = sketch($('button', { type: 'submit', cls: 'go', textContent: 'Check', hidden: !!done() })),
        won = n => {
          box.value = String(n).replace('-', '−');
          box.readOnly = true;
          check.hidden = true;
          box.blur();
          pass({ [id]: n }, q.why);
        };
      box.readOnly = !!done();
      box.setAttribute('aria-label', 'Your answer');
      body.className = 'body';
      body.append(
        $(
          'form',
          {
            cls: 'typed',
            onsubmit: e => {
              e.preventDefault();
              if (done()) return resume();
              const n = number(box.value, `${q.unit || ''} ${q.ask}`);
              if (n === null) {
                box.select();
                return say(
                  '',
                  box.value.trim()
                    ? 'That isn’t a number. Type one like 6, -2.5 or 1/2.'
                    : 'Type a number first, like 6, -2.5 or 1/2.',
                );
              }
              const ok = Math.abs(n - q.answer) <= (q.tol ?? 1e-9);
              tell(q, ok, n);
              if (ok) won(n);
              else {
                miss(q.near?.[n] || 'Not that one. Try again, or take a hint.');
                box.select();
              }
            },
          },
          sketch($('label', {}, box)),
          check,
        ),
      );
      show = () => {
        tell(q, false, 'shown');
        won(q.answer);
      };
    }
    if (q.kind === 'fill') {
      // the learner's own sentence: each blank says why a wrong word is wrong
      const holes = [],
        said = picks[id] || [],
        full = () => {
          if (holes.every((h, n) => q.blanks.filter(b => b.options)[n].options[h.value]?.ok)) {
            if (!done()) {
              tell(q, true, 'done');
              pass({ [id]: holes.map(h => +h.value) }, 'That’s the whole idea, in one sentence.');
            }
          }
        };
      body.className = 'body fill';
      body.append(
        $(
          'p',
          {},
          ...q.blanks.map(b => {
            if (!b.options) return $('span', { innerHTML: rich(b.t) });
            const n = holes.length,
              h = $(
                'select',
                {},
                $('option', { value: '', textContent: '…', disabled: true, selected: true }),
                ...b.order.map(i => $('option', { value: i, textContent: b.options[i].t })),
              ),
              mark = () => {
                const o = b.options[h.value];
                h.className = !o ? '' : o.ok ? 'right' : 'wrong';
                h.disabled = !!o?.ok;
                return o;
              };
            h.setAttribute('aria-label', `Blank ${n + 1}`);
            if (said[n] !== undefined) h.value = said[n];
            mark();
            holes.push(h);
            h.onchange = () => {
              const o = mark();
              if (o.ok) {
                say('good', 'Yes.');
                full();
              } else {
                if (!done()) tell(q, false, o.t);
                miss(o.why || 'Not that one.');
              }
            };
            return h;
          }),
        ),
      );
      show = () => {
        tell(q, false, 'shown');
        holes.forEach((h, n) => {
          h.value = 0;
          h.className = 'right';
          h.disabled = true;
        });
        full();
      };
    }
    const slides = q.sliders || (q.slider ? [q.slider] : []);
    const turnOf = ++looping;
    desk.slide = null;
    if (slides.length) {
      const rows = slides.map(({ of, min, max, step: st = 1, label, unit = '', loop: every, show }) => {
        const now = () => p.frame(theme, extra()).v[of],
          spell = x => (show ? String(show(x)) : num(Math.round(x / st) * st, st % 1 ? 2 : 0) + unit),
          word = () => spell(now()),
          out = $('output', {}),
          r = $('input', {
            type: 'range',
            min,
            max,
            step: st,
            oninput: () => {
              run?.(false);
              hold({ [of]: +r.value });
              out.textContent = word();
            },
            onchange: () => judge(true),
          }),
          row = $('label', { cls: 'slide' }, $('span', { textContent: label || of }), r, out),
          sync = () => {
            r.value = now();
            out.textContent = word();
          };
        let run,
          mine = 0;
        r.onpointerdown = () => run?.(false);
        sync();
        out.style.minWidth =
          Math.ceil(
            Math.max(
              ...Array.from({ length: 41 }, (_, i) =>
                measure(spell(min + Math.round(((max - min) * i) / 40 / st) * st), 1),
              ),
            ) * 100,
          ) /
            100 +
          0.2 +
          'em'; // room for its longest words, so the track doesn't change size under the hand
        if (every && !film) {
          // it runs by itself until someone takes the slider
          const b = $('button', {
            type: 'button',
            cls: 'link',
            onclick: e => {
              e.preventDefault();
              run(b.textContent === 'Run');
            },
          });
          row.append(b);
          run = on => {
            b.textContent = on ? 'Stop' : 'Run';
            const id = ++mine;
            if (!on) return;
            let last = performance.now(),
              x = now();
            (function go(t) {
              if (id !== mine) return;
              if (turnOf !== looping || p.pending()?.q !== q) {
                b.textContent = 'Run';
                return;
              }
              x += (Math.min(0.1, Math.max(0, t - last) / 1000) * (max - min)) / every;
              last = t;
              if (x > max) x = min + ((x - max) % (max - min));
              hold({ [of]: x });
              sync();
              requestAnimationFrame(go);
            })(last);
          };
          b.textContent = 'Run';
          if (!window.lessonHold && !motion.matches)
            setTimeout(() => turnOf === looping && p.pending()?.q === q && run(true));
        }
        return { row, sync };
      });
      body.classList.add('slides');
      body.append(...rows.map(x => x.row));
      desk.slide = () => rows.forEach(x => x.sync());
    }
    const help = [],
      link = (textContent, onclick, hidden = false) => {
        const b = $('button', { type: 'button', cls: 'link', textContent, onclick, hidden });
        help.push(b);
        return b;
      }; // a hint first. The answer only after a hint or a try
    if (q.hint && !q.handles && !q.slider && !q.sliders)
      link('Hint', () => {
        say('', q.hint);
        if (reveal && !done()) reveal.hidden = false;
      });
    if (q.demo) link('Show me', () => demo(q));
    else if (show)
      reveal = link(
        'Show me',
        () => {
          if (!done()) show();
        },
        true,
      );
    top.replaceChildren(
      $('div', { cls: 'q' }, $('p', { cls: 'ask', innerHTML: rich(q.ask) }), ...(film ? [] : help)),
      body,
    );
    extras.replaceChildren(note, ...(film ? [] : [again]));
    foot.className = 'foot';
    foot.hidden = false;
    // the question stays on screen a moment after its stop. Touching it then goes back to it, so nothing on screen is ever dead
    if (!film)
      for (const n of ['pointerdown', 'keydown', 'input', 'click'])
        top.addEventListener(
          n,
          e => {
            if (body.isConnected && body.contains(e.target) && p.pending()?.q !== q) {
              p.seek(p.starts[i] + q.t);
              render();
            }
          },
          { capture: true, signal: (n === 'pointerdown' ? (off?.abort(), (off = new AbortController())) : off).signal },
        );
    if (done() && !q.predict) {
      const o = q.options?.[picks[id]];
      if (q.note || o || q.why) say(...(q.note || ['good', o ? o.why : q.why]));
      if (q.handles || q.slider || q.sliders) judge(false);
    }
    if (q.free && q.done) say('', q.done(p.frame(theme, extra()).v));
  }
  function demo(q) {
    const a = p.frame(theme, extra()).v,
      t0 = performance.now(),
      id = ++anim;
    (function go(now) {
      if (id !== anim || p.pending()?.q !== q) return;
      const u = still() ? 1 : smooth((now - t0) / 1800);
      hold(Object.fromEntries(Object.entries(q.demo).map(([k, b]) => [k, a[k] + (b - a[k]) * u])));
      desk.slide?.();
      u < 1 ? requestAnimationFrame(go) : judge(true);
    })(t0);
  }

  // ---- the clock
  let last = 0,
    loop = 0;
  const tick = now => {
    loop = 0;
    if (p.playing) {
      const dt = Math.min(0.1, Math.max(0, now - last) / 1000);
      last = Math.max(last, now);
      p.tick(dt * speed);
      render();
      loop ||= requestAnimationFrame(tick);
    }
  };
  const run = () => {
    if (!p.play()) {
      desk.classList.remove('nudge');
      void desk.offsetWidth;
      desk.classList.add('nudge');
      const a = p.pending();
      if (a && !a.done && desk.note && !desk.note.textContent)
        say(
          '',
          `${a.q.options || /number|fill/.test(a.q.kind) ? 'Answer' : 'Try'} this first, or skip it with the step forward button.`,
        );
      return;
    }
    seen.hidden = true;
    last = performance.now();
    loop ||= requestAnimationFrame(tick);
    render();
  };
  const resume = () => {
      if (away !== null && p.t < away && p.pending()?.q.kind === 'rest') {
        p.seek(away);
        away = null;
        return render();
      }
      run();
    },
    toggle = () => {
      if (p.playing) {
        p.pause();
        render();
      } else {
        if (atEnd()) reset();
        yieldView();
        run();
      }
    },
    step = n => {
      seen.hidden = true;
      if (n < 0) {
        away = null;
        return rewind();
      }
      p.step(n);
      render();
    };
  const forward = () => {
    yieldView();
    const a = p.pending();
    if (a && !a.done) return run();
    if (go.lastChild.textContent === 'Start again') {
      reset();
      return run();
    }
    if (!p.playing) return resume();
    p.step(1);
    p.pending() ? render() : run();
  };
  const fingers = new Map();
  let travel = 0,
    wide0 = 0;
  let mid0 = null;
  const onStage = (x, y) => {
    const q = new DOMPoint(x, y).matrixTransform(stage.getScreenCTM().inverse());
    return [q.x, q.y];
  };
  stage.addEventListener('pointerdown', e => {
    travel = 0;
    if (e.target.closest('.knob')) return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    stage.setPointerCapture(e.pointerId);
    wide0 = 0;
  });
  stage.addEventListener('pointermove', e => {
    const a = fingers.get(e.pointerId);
    if (!a) return;
    const dx = e.clientX - a[0],
      dy = e.clientY - a[1];
    if (travel < 5 && Math.hypot(dx, dy) < 5 && fingers.size < 2) return;
    travel = 9;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    const flatly = !solid();
    if (fingers.size > 1) {
      const [q, r] = [...fingers.values()],
        w = Math.hypot(q[0] - r[0], q[1] - r[1]),
        m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2];
      if (wide0) {
        if (flatly) {
          const k = stage.getScreenCTM().a;
          closer(w / wide0, onStage(...m), (mid0[0] - m[0]) / k, (mid0[1] - m[1]) / k);
        } else turn(0, 0, w / wide0);
      }
      wide0 = w;
      mid0 = m;
    } else if (!flatly) turn(dx * 0.45, dy * 0.35);
    else if (flat.k > 1) {
      const k = stage.getScreenCTM().a;
      closer(1, null, -dx / k, -dy / k);
    }
  });
  for (const n of ['pointerup', 'pointercancel'])
    stage.addEventListener(n, e => {
      fingers.delete(e.pointerId);
      wide0 = 0;
    });
  stage.addEventListener(
    'wheel',
    e => {
      if (!solid()) {
        if (e.ctrlKey || flat.k > 1) {
          e.preventDefault();
          const k = stage.getScreenCTM().a;
          e.ctrlKey
            ? closer(Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.01), onStage(e.clientX, e.clientY))
            : closer(1, null, e.deltaX / k, e.deltaY / k);
        }
        return;
      }
      e.preventDefault();
      turn(0, 0, Math.exp(-Math.max(-60, Math.min(60, e.deltaY)) * 0.004));
    },
    { passive: false },
  );
  stage.onclick = e => {
    if (travel > 5) return;
    if (p.playing) return toggle(); // a click on a video pauses it
    if (!e.target.closest('.knob') && go.lastChild.textContent !== 'Start again') forward();
  };
  const setTheme = (t, mine) => {
    theme = t;
    chosen ||= mine;
    document.documentElement.dataset.theme = t;
    face(themeB, t === 'dark' ? 'light' : 'dark');
    render();
  };
  const scrub = range.parentNode,
    bars = () =>
      [...fill.children].map(d => {
        const b = d.getBoundingClientRect();
        return [b.left, b.right];
      });
  let cuts = bars(),
    held = null,
    was = false,
    hid = false;
  const timeAt = x => {
    let n = 0;
    cuts.forEach(([a, b], i) => {
      const far = ([a, b]) => Math.max(a - x, x - b, 0);
      if (far([a, b]) < far(cuts[n])) n = i;
    });
    const [a, b] = cuts[n],
      g = segs[n],
      t = g.a + Math.max(0, Math.min(1, (x - a) / (b - a || 1))) * (g.b - g.a);
    return Math.min(p.dur, n < segs.length - 1 ? Math.min(t, g.b - 1e-4) : t);
  };
  const point = x => {
      const b = scrub.getBoundingClientRect(),
        t = timeAt(x),
        g = segs[segAt(t)];
      tip.hidden = false;
      word(tip, `${mmss(t)}  ${g.title}`);
      const w = tip.offsetWidth / 2;
      tip.style.left = Math.max(w, Math.min(b.width - w, x - b.left)) + 'px';
      return t;
    },
    slideTo = x => {
      p.seek(point(x));
      away = null;
      bar();
      redraw();
    };
  scrub.onpointerdown = e => {
    if (held !== null || e.button) return;
    e.preventDefault();
    cuts = bars();
    held = e.pointerId;
    was = p.playing;
    scrub.setPointerCapture(held);
    scrub.classList.add('held');
    seen.hidden = true;
    slideTo(e.clientX);
  };
  scrub.onpointermove = e => {
    if (held === null) {
      cuts = bars();
      point(e.clientX);
    } else if (e.pointerId === held) slideTo(e.clientX);
  };
  scrub.onpointerleave = () => {
    if (held === null) tip.hidden = true;
  };
  scrub.onpointerup = scrub.onpointercancel = e => {
    if (e.pointerId !== held) return;
    held = null;
    scrub.classList.remove('held');
    if (e.pointerType !== 'mouse') tip.hidden = true;
    const g = segs[segAt()],
      [a, b] = cuts[segAt()],
      near = p.stops.map(t => [(Math.abs(t - p.t) / (g.b - g.a || 1)) * (b - a), t]).sort((x, y) => x[0] - y[0])[0];
    if (near && near[0] < 6) p.seek(near[1]); // let go on a mark, and you are at that question, not a hair past it
    render();
    const q = p.pending();
    if (was && !atEnd() && (!q || q.done)) run();
    was = false;
  }; // if it was playing, it plays on
  document.addEventListener('click', e => {
    if (e.detail) e.target.closest?.('button')?.blur();
  }); // or Space would press that button again instead of playing
  range.oninput = () => {
    p.seek(toTime(+range.value));
    away = null;
    render();
  };
  addEventListener('pagehide', save);
  sun.onchange = () => {
    if (!chosen) setTheme(sun.matches ? 'dark' : 'light');
  };
  motion.onchange = render;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      save();
      hid = p.playing;
      p.pause();
      render();
    } else if (hid) {
      hid = false;
      run();
    }
  });
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target,
      typing = el.matches?.('input[type=text], textarea, select'),
      sliding = el.closest?.('.slide');
    if (e.key === 'Escape') return el.blur?.();
    if (typing || (el.closest?.('#menu') && !/^[c?]$/i.test(e.key))) return;
    if (desk.box && /^[\d.−-]$/.test(e.key) && p.pending()?.done === false) return desk.box.focus(); // start typing anywhere
    if (solid() && !el.closest?.('#ask')) {
      const m =
        (e.shiftKey && { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[e.key]) ||
        { '+': [0, 0, 1.15], '=': [0, 0, 1.15], '-': [0, 0, 1 / 1.15] }[e.key];
      if (m) {
        e.preventDefault();
        return turn(...m);
      }
      if (e.key === '0') return unturn();
    } else if (/^[+=0-]$/.test(e.key) && !el.closest?.('#ask') && !desk.pick) {
      e.preventDefault();
      return e.key === '0' ? unturn() : closer(e.key === '-' ? 1 / 1.25 : 1.25);
    }
    const key = e.key.toLowerCase(),
      go = {
        ' ': toggle,
        k: toggle,
        arrowleft: () => step(-1),
        arrowright: () => step(1),
        '<': () => faster(-1),
        '>': () => faster(1),
        c: chapters,
        '?': chapters,
        home: () => {
          p.seek(0);
          render();
        },
        end: () => {
          p.seek(p.dur);
          render();
        },
        d: () => themeB.click(),
        f: () => fullB.hidden || fullB.click(),
        '/': () => canAsk && side.show(true),
      }[key];
    if (el.closest?.('#ask') && key !== '/') return;
    if (key === ' ' && el.matches?.('button')) return;
    if (sliding && /^(arrow|home|end|page)/.test(key)) return;
    if (key === ' ' && sliding) {
      const b = el.closest('.slide').querySelector('.link');
      if (b || atEnd()) {
        e.preventDefault();
        return b?.click();
      }
    }
    if (/^[1-9]$/.test(key) && desk.pick && p.pending()) {
      e.preventDefault();
      return desk.pick(+key - 1);
    }
    if (key === 'enter' && !el.matches?.('button') && (p.playing || p.pending()?.done)) {
      e.preventDefault();
      return forward();
    }
    if (go) {
      e.preventDefault();
      go();
    }
  });
  setTheme(theme);
  const again0 = recall();
  fresh = true;
  if (again0) {
    seen.hidden = false;
    render();
  }

  // ---- film: the same lesson with the questions asked, a pause to think, then answered
  window.lesson = {
    reply: side.reply,
    ask: side,
    player: p,
    scenes,
    render,
    setTheme,
    film(kinds = ['scene']) {
      film = true;
      shown = null;
      go.remove();
      document.documentElement.dataset.film = '';
      const cuts = [];
      let T = 0;
      const add = (d, at) => {
        cuts.push([T, T + d, at]);
        T += d;
      };
      scenes.forEach((s, i) => {
        if (!kinds.includes(s.def.kind || 'scene')) return;
        let from = 0;
        const G = p.starts[i];
        for (const a of [...s.asks, null]) {
          const to = a ? a.t : s.dur,
            f0 = from;
          add(to - f0, u => p.seek(G + f0 + (to - f0) * Math.min(u, 0.99999)));
          from = to;
          if (!a || a.kind === 'rest') {
            if (a) add(1.5, () => p.seek(G + a.t));
            continue;
          }
          if (a.free) {
            const m = a.sliders?.[0];
            if (m)
              add(m.loop || 5, u => {
                p.seek(G + a.t);
                p.held[i][a.id] = { [m.of]: m.min + (m.max - m.min) * u };
              });
            continue;
          }
          const words = a.ask + (a.options || []).map(o => o.t).join(' ');
          add(2 + words.split(/\s+/).length * 0.22, () => {
            p.held[i][a.id] = undefined;
            p.done[i][a.id] = false;
            p.seek(G + a.t);
          });
          if (a.demo) {
            add(2.6, u => {
              p.seek(G + a.t);
              p.held[i][a.id] = undefined;
              const v = scenes[i].vals(a.t, p.held[i]);
              p.held[i][a.id] = Object.fromEntries(
                Object.entries(a.demo).map(([k, b]) => [k, v[k] + (b - v[k]) * smooth(u)]),
              );
            });
            const text = typeof a.done === 'function' ? null : a.done;
            add(1.2 + (text || '').split(/\s+/).length * 0.3, () => {
              p.seek(G + a.t);
              if (text) {
                render();
                say('good', text);
              }
            });
          } else if (a.options && !a.predict) {
            const n = a.options.findIndex(o => o.ok);
            add(1.5 + a.options[n].why.split(/\s+/).length * 0.28, () => {
              p.seek(G + a.t);
              render();
              desk.cards[n].classList.add('right');
              say('good', a.options[n].why);
            });
          }
        }
      });
      let on = -1; // a jump replays every earlier cut's end, so a frame looks the same however it was reached
      return {
        dur: T,
        seek(t) {
          let n = cuts.findIndex(c => t < c[1]);
          if (n < 0) n = cuts.length - 1;
          const c = cuts[n];
          if (n !== on) {
            on = n;
            shown = null;
            for (const h of [p.held, p.done]) h.forEach(o => Object.keys(o).forEach(k => delete o[k]));
            for (const q of cuts.slice(0, n)) q[2](1);
            shown = null;
          }
          c[2](Math.min(1, (t - c[0]) / (c[1] - c[0])));
          render();
          return document.querySelector('main').innerHTML.length + '|' + p.t;
        },
      };
    },
  };
  document.documentElement.dataset.ready = '';
  if (!window.lessonHold && !motion.matches && !again0) run();
}
