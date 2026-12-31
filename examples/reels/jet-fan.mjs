// The example engine from the repo, cut open and running, on bare paper. Red is the air that goes through the fire, blue is the air that goes around it: 1 part to 5, as in this engine.
import jet from '../jet-engine.mjs';
import { bare } from '../../engine/bare.mjs';
import { CREAM, INK, circle, clamp, ease, lerp, noise, pop } from '../../engine/fx.mjs';
const SPIN = { fan: 1, 'low shaft': 1, 'low turbine': 1, compressor: 1.5, 'high shaft': 1.5, 'high turbine': 1.5 },
  INSIDE = ['compressor', 'high shaft', 'high turbine', 'combustor'];
const BLUE = '#4a9fe0',
  GOLD = '#ffc933',
  RED = '#e8503f',
  PALE = '#f4efe2',
  PAINT = { blue: BLUE, yellow: GOLD, red: '#ff8a1f', gray: '#cdd2d8' };
const HOT = [
    [-120, 26],
    [-40, 27],
    [20, 28],
    [45, 27],
    [90, 25],
    [115, 29],
    [140, 26],
    [178, 27],
    [205, 24],
    [250, 22],
    [330, 22],
  ],
  COLD = [
    [-140, 58],
    [-40, 58],
    [0, 58],
    [60, 59],
    [104, 58],
    [160, 57],
    [250, 56],
    [350, 56],
  ];
/** Where the air is, u of the way along its path. */
const along = (P, u) => {
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const at = clamp(u, 0, 0.9999) * L.at(-1),
    i = L.findLastIndex(l => l <= at),
    f = (at - L[i]) / (L[i + 1] - L[i]);
  return P[i].map((v, k) => v + (P[i + 1][k] - v) * f);
};
/** A puff of moving air: a fat pen dash with a head. */
const puff = (fx, P, color, w) => {
  const a = P.at(-2),
    e = P.at(-1),
    q = Math.atan2(e[1] - a[1], e[0] - a[0]),
    head = [-2.5, 0, 2.5].map(o => (o ? [e[0] + Math.cos(q + o) * w * 2.1, e[1] + Math.sin(q + o) * w * 2.1] : e));
  fx.line(P, INK, w + 3.4)
    .line(head, INK, w + 3.4)
    .line(P, color, w)
    .line(head, color, w);
};
/** The fan from the front, 16 blades, with the painted spiral real ones have. */
const FAN = [270, 462],
  R = 172;
const front = (fx, turn, t) => {
  const [x, y] = FAN;
  fx.dot(x, y, R * 1.2, '#cdd2d8')
    .hatch(x, y, R * 1.2, '#6b7480', { gap: 7, from: 0.3, width: 1.6 })
    .pen(circle(x, y, R * 1.2, 32), INK, 3.4, 1, 1, 1, true)
    .dot(x, y, R * 1.03, '#2c3440')
    .pen(circle(x, y, R * 1.03, 32), INK, 3, 2, 1, 0.8, true);
  for (let i = 0; i < 16; i++) {
    const at = (r, o) => {
        const q = (i / 16 + o) * 6.2832 + turn + 0.55 * (r - 0.3) ** 2;
        return [x + Math.cos(q) * r * R, y + Math.sin(q) * r * R];
      },
      B = [
        ...[0.22, 0.4, 0.6, 0.8, 0.985].map(r => at(r, -0.012)),
        ...[0.985, 0.8, 0.6, 0.4, 0.22].map((r, k) => at(r, [0.036, 0.043, 0.046, 0.045, 0.04][k])),
      ];
    fx.poly(B, i % 2 ? BLUE : '#6fb4ea', `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`);
    fx.line(
      [0.34, 0.55, 0.78, 0.93].map(r => at(r, 0.008)),
      '#1f4f7f',
      1.6,
    );
  }
  fx.ball(x, y, R * 0.25, '#58626f', 4);
  fx.line(
    Array.from({ length: 22 }, (_, i) => {
      const q = turn + i * 0.3,
        r = (R * 0.23 * i) / 21;
      return [x + Math.cos(q) * r, y + Math.sin(q) * r];
    }),
    CREAM,
    5,
  );
};
/** Someone from the ground crew, 5 ft 7 in, to the same scale as the fan. */
const crew = (fx, x, y, H, t) => {
  const h = H / 100,
    p = (a, b) => [x + a * h, y - b * h];
  for (const s of [-1, 1])
    fx.line([p(s * 9, 0), p(s * 5, 44)], INK, 13 * h).line([p(s * 9, 2), p(s * 5, 44)], '#3f5876', 9 * h);
  const wave = 4 * noise(t * 3, 2);
  for (const A of [
    [p(-12, 74), p(-30, 84 + wave), p(-36, 104 + wave)],
    [p(12, 74), p(19, 42)],
  ])
    fx.line(A, INK, 11 * h).line(A, '#ff8a1f', 7 * h);
  const B = [p(-14, 40), p(-13, 80), p(13, 80), p(14, 40)];
  fx.poly(B, '#ff8a1f');
  for (const s of [-1, 1]) fx.line([p(s * 6, 41), p(s * 6, 79)], '#ffe58f', 3.6 * h);
  fx.line([p(-14, 54), p(14, 54)], '#ffe58f', 3.6 * h)
    .pen(B, INK, 2.6, 3, 1, 0.6, true)
    .ball(...p(0, 91), 10.5 * h, '#ffe3c4', 5);
  const cap = Array.from({ length: 9 }, (_, i) =>
    p(-11.5 * Math.cos((i / 8) * Math.PI), 93 + 11 * Math.sin((i / 8) * Math.PI)),
  );
  fx.poly(cap, GOLD)
    .pen(cap, INK, 2.4, 6, 1, 0.5, true)
    .line([p(-14, 93), p(14, 93)], INK, 3.4);
};
export default {
  still: true,
  title: 'What pushes a plane forward?',
  source: 'https://www.grc.nasa.gov/www/k-12/airplane/aturbf.html', // bypass air makes most of the thrust: https://ntrs.nasa.gov/citations/20130013439. Fan 134 in: https://www.geaerospace.com/commercial/aircraft-engines/ge9x
  caption:
    'The fire is not what pushes most airliners. Its main job is to turn a fan.\n\nThis is a turbofan, the engine on almost every airliner. In our drawing 5 parts of air go around the middle for each 1 that goes through the fire. That is the bypass ratio, and new engines send even more around. The fan of the GE9X, the biggest on an airliner engine, is 134 inches across: just over 11 feet. Fighter jets are different: there the hot jet does more of the work.\n\nNext time you board, look at the engine. How tall are you next to it?',
  vars: { spin: 0 },
  beats: [
    {
      id: 'hook',
      say: 'What really pushes a plane forward?',
      show: 'What *really*\npushes a plane?',
      size: 52,
      to: { spin: 60 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'in',
      say: "You'd think it's the fire, so follow the red air through the middle.",
      show: 'The fire, right?\nFollow the *red*',
      to: { spin: 190 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'burn',
      say: 'It gets squeezed, then set on fire!',
      show: 'Squeeze it.\n*Burn* it.',
      to: { spin: 290 },
      steady: true,
      hold: 0.7,
    },
    {
      id: 'spin',
      say: "But the fire's main job is to spin these blades.",
      show: 'The fire\nhas a *job*',
      to: { spin: 420 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'shaft',
      say: 'And one long shaft ties those blades to the big fan in front.',
      show: 'It turns\nthe *fan*',
      to: { spin: 570 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'around',
      say: 'And that fan throws five times as much air around the outside!',
      show: '*5×* as much air\ngoes around',
      to: { spin: 810 },
      steady: true,
      hold: 0.6,
    },
    {
      id: 'bypass',
      say: "It's called bypass air, and it does most of the pushing.",
      name: ['bypass air', 0.3],
      show: '*This* does most\nof the pushing',
      to: { spin: 1060 },
      steady: true,
      hold: 1.5,
    },
    {
      id: 'big',
      say: "So next time you board, find the fan. That's your push, and the biggest is eleven feet across!",
      show: 'The biggest fan:\n*11 feet*',
      to: { spin: 1170 },
      steady: true,
      hold: 0.8,
    },
    {
      id: 'loop',
      say: 'So when your friend asks,',
      show: 'So when your\nfriend *asks...*',
      to: { spin: 1440 },
      steady: true,
      hold: 0.15,
    },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      id = b.id,
      push = id === 'bypass' ? ease((T - 0.2) / 0.5) : 0,
      go = id === 'loop' ? ease((u - 0.05) / 0.5) : 1;
    if (id === 'big' && T > 0.5) {
      front(fx, v.spin * 0.02, T);
      crew(fx, 404, 700, R, T);
      const k = pop((T - 2) / 0.5),
        y = 238;
      if (k > 0) {
        const a = [FAN[0] - R * k, y],
          c = [FAN[0] + R * k, y];
        fx.line([a, c], RED, 4);
        for (const q of [a, c])
          fx.line(
            [
              [q[0], y - 10],
              [q[0], y + 10],
            ],
            RED,
            4.6,
          );
      }
      return;
    }
    const focus = {
        burn: ['compressor', 'combustor'],
        spin: ['low turbine', 'high turbine'],
        shaft: ['low shaft', 'low turbine', 'fan'],
        around: ['fan'],
        bypass: ['fan'],
      }[id],
      at = [184 - 16 * push + (id === 'bypass' ? 2.4 * noise(T * 9, 1) : 0), 462];
    let space;
    const lively = {
      scene3: (o, f) =>
        (space = d.scene3(o, s =>
          f(
            new Proxy(s, {
              get: (o, k) =>
                typeof o[k] !== 'function'
                  ? o[k]
                  : (...a) => {
                      const p = a.find(x => x?.name);
                      if (!p) return o[k](...a);
                      if (id === 'shaft' && INSIDE.includes(p.name)) return; /* out of the way, to see the shaft */
                      const q = a.map(x =>
                        x === p
                          ? {
                              ...x,
                              fill:
                                focus && !focus.includes(p.name) && p.fill !== 'gray' ? PALE : PAINT[p.fill] || p.fill,
                            }
                          : x,
                      );
                      return SPIN[p.name] ? o.in({ rot: ['x', v.spin * SPIN[p.name]] }, () => o[k](...q)) : o[k](...q);
                    },
            }),
          ),
        )),
    };
    bare(lively, jet, { open: 0 }, { fit: undefined, at, scale: 1.5, yaw: 24, pitch: 15 });
    const P = (x, z) => space.p(x, -1.5, z),
      wind = (path, n, lanes, color, w, speed, from = 0, len = 0.07) => {
        for (const s of [1, -1])
          for (const [m, lane] of lanes.entries())
            for (let i = 0; i < n; i++) {
              const q = ((((i + m / lanes.length + (s > 0 ? 0.25 : 0)) / n + t * speed) % 1) + 1) % 1;
              if (q > from || q > 0.93) continue;
              puff(
                fx,
                Array.from({ length: 5 }, (_, k) => {
                  const [x, z] = along(path, q + (len * k) / 4);
                  return P(x, s * (z + lane));
                }),
                color,
                w,
              );
            }
      };
    const redOn = { in: clamp((T - 0.9) / 1.6), burn: 1, spin: 1, shaft: 1, around: 1 }[id] || 0; // gone in the last one, where only the blue matters
    // the fire, in the two cut-open cans
    if (['burn', 'spin', 'shaft', 'around', 'bypass'].includes(id)) {
      const k = id === 'burn' ? pop((T - 1.4) / 0.5) : 1,
        small = id === 'burn' || id === 'spin' ? 1 : 0.62;
      if (k > 0)
        for (const s of [1, -1]) {
          const a = P(103, 25 * s),
            c = P(150, 26 * s);
          fx.fire(
            ...a,
            (Math.atan2(c[1] - a[1], c[0] - a[0]) * 180) / Math.PI,
            108 * k * small,
            13 * k * small,
            T + s,
            1,
            s + 4,
          );
        }
      if (id === 'burn') for (const s of [1, -1]) fx.burst(...P(112, 26 * s), (T - 1.4) / 0.6, 74);
    }
    if (redOn) wind(HOT, 6, [0], RED, 5, 0.3, redOn);
    if (id === 'spin') {
      const c = P(160, 0);
      fx.shine(c[0], c[1], 74, RED, T, { n: 20, long: 0.22, width: 3.4 });
    }
    if (id === 'shaft') {
      const k = ease((T - 0.6) / 1.5),
        a = P(168, 0),
        c = P(12, 0),
        e = [lerp(a[0], c[0], k), lerp(a[1], c[1], k)];
      if (k < 1) fx.line([a, e], INK, 15).line([a, e], GOLD, 9);
    }
    if (id === 'around') wind(COLD, 4, [-7, 9], BLUE, 7, 0.42, clamp((T - 0.5) / 1.2), 0.085);
    if (id === 'bypass') {
      wind(COLD, 3, [2], BLUE, lerp(7, 17, push), 0.6, 1, lerp(0.085, 0.15, push));
      fx.shake = 1.8 * push;
    }
    const tag = (words, x, r, X, Y = 668) => {
      const q = P(x, r);
      fx.pen(
        [
          [X, Y - 26],
          [q[0], q[1]],
        ],
        INK,
        2,
        3,
      );
      d.note(X, Y, words, 27);
    };
    if (id === 'burn') {
      tag('squeezed', 62, -26, 196);
      if (T > 1.4) tag('burned', 116, -34, 372);
    }
    if (id === 'spin') tag('back blades', 162, -34, 372);
    if (id === 'shaft') {
      tag('fan', 10, -66, 110);
      if (T > 1) tag('shaft', 78, -5, 268);
      tag('back blades', 164, -34, 410);
    }
    if (id === 'around') {
      const k = pop((T - 1.6) / 0.4);
      if (k > 0) {
        for (let i = 0; i < 6; i++) {
          const z = pop((T - 1.6 - i * 0.12) / 0.3);
          if (z > 0) fx.ball(142 + i * 46 + (i > 4 ? 26 : 0), 660, 17 * z, i > 4 ? RED : BLUE, i + 2);
        }
        d.note(234, 704, 'around', 25);
        d.note(398, 704, 'through', 25);
      }
    }
    if (id === 'bypass') {
      const w = 1 + 0.05 * Math.sin(T * 9),
        y = 674,
        X = 270 - 26 * push;
      if (push > 0) {
        const A = [
          [X + 92 * w, y - 15],
          [X - 48, y - 15],
          [X - 48, y - 36],
          [X - 112 * w, y],
          [X - 48, y + 36],
          [X - 48, y + 15],
          [X + 92 * w, y + 15],
        ];
        fx.poly(A, GOLD).pen(A, INK, 3.4, 5, 1, 0.7, true);
        for (let i = 0; i < 4; i++) {
          const z = X + 116 + i * 20 + 8 * ((T * 2) % 1);
          fx.line(
            [
              [z, y - 13 + i * 3],
              [z, y + 13 - i * 3],
            ],
            INK,
            3,
          );
        }
      }
    }
    // the side view's fan swings round to face us, and back again at the end
    if (id === 'big' || (id === 'loop' && go < 1)) {
      const k = id === 'big' ? ease(T / 0.5) : 1 - go,
        c = P(6, 0);
      const left = 100 * clamp(1 - k * 2.5);
      if (left < 1) d.els.length = 0;
      /* the painter takes opacity 0 for solid */ for (const e of d.els) e.opacity = left;
      fx.group(
        `transform="translate(${lerp(c[0], FAN[0], k).toFixed(1)} ${lerp(c[1], FAN[1], k).toFixed(1)}) scale(${lerp(0.24, 1, k).toFixed(3)} ${lerp(0.62, 1, k).toFixed(3)}) translate(${-FAN[0]} ${-FAN[1]})"`,
        () => fx.fade(clamp(k * 3), () => front(fx, v.spin * 0.02, T)),
      );
    }
  },
};
