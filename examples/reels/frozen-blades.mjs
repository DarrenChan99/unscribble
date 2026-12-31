// Every blade angle here is really sampled: the rotor turns the whole time, and we draw it only where it is when the camera clicks, 30 times a second.
// The hook is not a trick drawing. 5 blades x 6 turns a second = 30 blades past any spot each second, and this video also has 30 frames a second, so they freeze by themselves.
import { CREAM, INK, circle, clamp, ease, lerp, mix, pop, rnd } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  SLATE = '#5d6980',
  FPS = 30,
  R2 = Math.PI / 180;
/** Frame number, so a picture is only ever taken at a click. */
const click = T => Math.round(T * FPS);
/** How far the rotor has turned, in degrees, at click n when `rate(s)` blades go past each second and it has `blades` blades. */
export const angleAt = (n, rate, blades = 5) => {
  let a = 0;
  for (let i = 0; i < n; i++) a += (rate((i + 0.5) / FPS) * 360) / blades / FPS;
  return a;
};
/** What an eye makes of one click to the next: the shortest hop that explains it. Below zero is backward. */
export const seen = (rate, blades = 5) => {
  const gap = 360 / blades,
    a = (gap * rate) / FPS;
  return a - gap * Math.round(a / gap);
};

// ---- drawing a rotor. `map` puts a spot on the disc (x, y from -1 to 1) on the page
const flat =
    (x, y, r) =>
    ([a, b]) => [x + a * r, y + b * r],
  tilted =
    (x, y, r) =>
    ([a, b]) => [x + a * r, y + b * r * 0.26 + a * r * 0.03];
const blade = (map, deg, w = 0.062) => {
  const a = deg * R2,
    c = Math.cos(a),
    s = Math.sin(a),
    at = (r, o) => map([c * r - s * o, s * r + c * o]);
  return [
    at(0.1, w * 0.35),
    at(0.24, w),
    at(0.97, w),
    at(1, w * 0.5),
    at(1, -w * 0.5),
    at(0.97, -w),
    at(0.24, -w),
    at(0.1, -w * 0.35),
  ];
};
const dashed = (fx, P, color, width = 2.6) => {
  for (let i = 0; i < P.length; i++) {
    const p = P[i],
      q = P[(i + 1) % P.length],
      l = Math.hypot(q[0] - p[0], q[1] - p[1]),
      n = Math.max(1, Math.round(l / 13));
    for (let k = 0; k < n; k++)
      fx.line(
        [
          [lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)],
          [lerp(p[0], q[0], (k + 0.55) / n), lerp(p[1], q[1], (k + 0.55) / n)],
        ],
        color,
        width,
      );
  }
};
/** red: how much of the first blade is painted. */
const rotor = (fx, map, deg, { blades = 5, red = 0, w = 0.062, hub = 13, ink = 2.8 } = {}) => {
  const all = Array.from({ length: blades }, (_, i) => [i, deg + (i * 360) / blades]).sort(
    (a, b) => Math.sin(a[1] * R2) - Math.sin(b[1] * R2),
  );
  for (const [i, a] of all) {
    const P = blade(map, a, w);
    fx.poly(P, i ? SLATE : mix(SLATE, RED, red));
    const t = blade(q => map([q[0], q[1]]), a, w),
      k = (p, q, u) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u)];
    fx.poly([k(t[1], t[2], 0.82), t[2], t[3], t[4], t[5], k(t[6], t[5], 0.82)], i ? CREAM : mix(CREAM, RED, red));
    fx.pen(P, INK, ink, 3 + i, 1, 0.35, true);
  }
  const c = map([0, 0]);
  if (hub) fx.dot(c[0], c[1], hub, GOLD).pen(circle(c[0], c[1], hub, 14), INK, ink, 4, 1, 0.4, true);
};
/** The corners a phone draws while it films. */
const finder = (fx, [l, t, r, b], T, { flash = 0, rec = true } = {}) => {
  const k = 34;
  for (const [x, y, sx, sy] of [
    [l, t, 1, 1],
    [r, t, -1, 1],
    [r, b, -1, -1],
    [l, b, 1, -1],
  ])
    fx.pen(
      [
        [x + sx * k, y],
        [x, y],
        [x, y + sy * k],
      ],
      INK,
      4 + 5 * flash,
      3,
      1,
      0.4,
    );
  if (rec) fx.dot(l + 22, t + 24, 8, RED).pen(circle(l + 22, t + 24, 8, 12), INK, 2, 3, 1, 0.3, true);
};
const curved = (fx, c, r, a0, a1, color, w = 4, tip = 13) => {
  const P = Array.from({ length: 16 }, (_, i) => {
      const a = lerp(a0, a1, i / 15) * R2;
      return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r];
    }),
    e = P.at(-1),
    g = (a1 + (a1 > a0 ? 90 : -90)) * R2;
  fx.line(P, INK, w + 3.4).line(P, color, w);
  const H = [
    [e[0] + Math.cos(g) * tip, e[1] + Math.sin(g) * tip],
    [e[0] + Math.cos(a1 * R2) * tip * 0.8, e[1] + Math.sin(a1 * R2) * tip * 0.8],
    [e[0] - Math.cos(a1 * R2) * tip * 0.8, e[1] - Math.sin(a1 * R2) * tip * 0.8],
  ];
  fx.poly(H, color, `stroke="${INK}" stroke-width="2" stroke-linejoin="round"`);
};

// ---- the helicopter
const heli = (fx, x, y, T, top) => {
  const cloud = (cx, cy, s, i) => {
    const P = [
      [-44, 10],
      [-40, -6],
      [-24, -10],
      [-14, -24],
      [8, -24],
      [18, -10],
      [36, -10],
      [44, 8],
    ].map(p => [cx + p[0] * s, cy + p[1] * s]);
    fx.pen(P, '#8aa4b8', 3, i).pen(
      [
        [cx - 44 * s, cy + 10 * s],
        [cx + 44 * s, cy + 8 * s],
      ],
      '#8aa4b8',
      3,
      i + 1,
    );
  };
  for (const [i, x0, cy, s] of [
    [1, 170, 294, 0.9],
    [2, 350, 646, 1.05],
    [3, 104, 640, 0.7],
  ])
    cloud(x0 + 15 * T, cy, s, i);
  const P = (...L) => L.map(([a, b]) => [x + a, y + b]),
    shape = (Q, c, s = 1, w = 3.2) => fx.poly(Q, c).pen(Q, INK, w, s, 1, 0.5, true);
  shape(P([30, -30], [205, -46], [210, -32], [60, 26]), GOLD, 2);
  shape(P([188, -40], [214, -92], [232, -92], [220, -34]), BLUE, 3); // the tail
  fx.pen(circle(x + 216, y - 40, 27, 18), SLATE, 2.4, 5, 1, 0.5, true);
  for (const a of [40, 160, 280])
    fx.line(
      [
        [x + 216, y - 40],
        [x + 216 + Math.cos(a * R2) * 25, y - 40 + Math.sin(a * R2) * 25],
      ],
      INK,
      6,
    ).line(
      [
        [x + 216, y - 40],
        [x + 216 + Math.cos(a * R2) * 23, y - 40 + Math.sin(a * R2) * 23],
      ],
      CREAM,
      2.6,
    );
  shape(P([-18, -62], [34, -62], [48, -40], [-34, -40]), SLATE, 6);
  fx.line(P([8, -96], [8, -58]), INK, 12).line(P([8, -94], [8, -60]), '#c9ced8', 6);
  const body = P(
    [-128, 10],
    [-118, -14],
    [-92, -36],
    [-52, -47],
    [30, -47],
    [70, -32],
    [84, -4],
    [70, 30],
    [34, 48],
    [-70, 50],
    [-112, 36],
  );
  shape(body, GOLD, 7, 3.6);
  shape(P([-121, 4], [-112, -14], [-90, -31], [-56, -40], [-52, 8]), '#a9d8f5', 8, 3);
  shape(P([-38, -34], [8, -34], [8, 6], [-38, 6]), '#a9d8f5', 9, 3);
  fx.line(P([-104, -8], [-86, -23]), '#ffffff', 5).line(P([-28, -8], [-14, -25]), '#ffffff', 5);
  fx.inside(body, () =>
    fx
      .poly(P([-140, 20], [90, 20], [90, 31], [-140, 31]), RED)
      .line(P([-140, 20], [90, 20]), INK, 2)
      .line(P([-140, 31], [90, 31]), INK, 2),
  );
  fx.pen(body, INK, 3.6, 7, 1, 0.5, true);
  for (const a of [-62, 30]) fx.pen(P([a, 50], [a - 8, 78]), INK, 5, 9);
  fx.pen(P([-116, 66], [-98, 79], [62, 79], [72, 74]), INK, 6, 10);
  top(tilted(x + 8, y - 98, 205));
};
const spot = T => [256, 510 + 5 * Math.sin(T * 1.6)];
const BOX = [40, 262, 500, 690],
  frozen = (fx, T) => {
    const n = click(T);
    heli(fx, ...spot(n / FPS), n / FPS, map =>
      rotor(fx, map, 8 + angleAt(((n % 30) + 30) % 30, () => 30), { w: 0.06, hub: 9 }),
    );
    finder(fx, BOX, T);
  };

const C = [270, 456],
  BIG = 176,
  top = flat(...C, BIG),
  A0 = -90;
const ghosts = (fx, deg, a = 1, blades = 5) =>
  fx.fade(a, () => {
    for (let i = 0; i < blades; i++) dashed(fx, blade(top, deg + (i * 360) / blades), '#7d776c', 2.6);
  });
const flashAt = (T, at) => (T < at ? 0 : 1 - clamp((T - at) / 0.3));

// ---- a fan on a phone. Its real speed falls the whole time
const FAN = T => lerp(33.5, 27.2, clamp((T - 0.5) / 4.6));
const phone = (fx, T, a) =>
  fx.fade(a, () => {
    const rr = (l, t, r, b, k) => [
        [l + k, t],
        [r - k, t],
        [r - k * 0.3, t + k * 0.3],
        [r, t + k],
        [r, b - k],
        [r - k * 0.3, b - k * 0.3],
        [r - k, b],
        [l + k, b],
        [l + k * 0.3, b - k * 0.3],
        [l, b - k],
        [l, t + k],
        [l + k * 0.3, t + k * 0.3],
      ],
      out = rr(145, 246, 395, 672, 26),
      glass = rr(158, 264, 382, 654, 14);
    fx.poly(out, '#4b5468')
      .pen(out, INK, 3.6, 2, 1, 0.5, true)
      .poly(glass, '#fffdf6')
      .pen(glass, INK, 2.6, 3, 1, 0.4, true);
    fx.inside(glass, () => {
      const c = [270, 386];
      const post = [
          [260, 480],
          [280, 480],
          [284, 566],
          [256, 566],
        ],
        foot = [
          [214, 584],
          [226, 566],
          [314, 566],
          [326, 584],
        ];
      fx.poly(post, SLATE).pen(post, INK, 3, 5, 1, 0.4, true).poly(foot, SLATE).pen(foot, INK, 3, 6, 1, 0.4, true);
      const map = flat(...c, 84),
        deg = -90 + angleAt(click(T), FAN, 3);
      for (let i = 0; i < 3; i++) {
        const q = deg + i * 120,
          P = [
            [0.12, -14],
            [0.5, -34],
            [0.88, -30],
            [1, -8],
            [0.94, 14],
            [0.5, 16],
            [0.14, 14],
          ].map(([r, o]) => map([Math.cos((q + o) * R2) * r, Math.sin((q + o) * R2) * r]));
        fx.poly(P, BLUE).pen(P, INK, 3, 7, 1, 0.4, true);
      }
      for (let i = 0; i < 12; i++) {
        const q = i * 30 * R2;
        fx.line(
          [
            [c[0] + Math.cos(q) * 18, c[1] + Math.sin(q) * 18],
            [c[0] + Math.cos(q) * 97, c[1] + Math.sin(q) * 97],
          ],
          '#8d95a5',
          1.5,
        );
      }
      fx.pen(circle(...c, 97, 32), INK, 4, 8, 1, 0.5, true)
        .pen(circle(...c, 60, 26), '#8d95a5', 2, 9, 1, 0.5, true)
        .dot(...c, 17, GOLD)
        .pen(circle(...c, 17, 14), INK, 3, 9, 1, 0.4, true);
    });
  });

export default {
  still: true,
  title: 'Why do helicopter blades freeze on video?',
  source: 'https://people.csail.mit.edu/fredo/comp-photo-book/12-video-01-motion-blur-and-temporal-sampling.html',
  caption:
    "Those blades never stopped. Your camera just keeps looking at the wrong moment.\n\nVideo is a pile of still photos. If every blade reaches the next blade's spot between two photos, each photo looks the same and the rotor seems frozen. A bit slower and each blade lands short, so it seems to creep backward. That mix-up is called aliasing, or the wagon-wheel effect.\n\nOur helicopter has 5 blades and turns 6 times a second (360 rpm), so 30 blades pass each spot every second. This video has 30 frames a second, so the first shot really does freeze by itself. The rest is sampled the same way. We left out motion blur: real clips look this crisp only in bright light, when each photo is very quick. For the fan, set your phone to 30 frames a second and use a bright room.\n\nWhat have you seen spin the wrong way on video?\n\nSource: Computational Photography notes, MIT CSAIL.",
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'Why do helicopter blades freeze on video?',
      show: 'Why do the blades\n*freeze* on video?',
      size: 52,
      hold: 0.15,
    },
    {
      id: 'real',
      say: "They're really whipping around, six times a second!",
      show: 'In real life?\n*Whoosh!*',
      hold: 0.3,
    },
    {
      id: 'click',
      say: "But a camera doesn't watch. It takes photos, thirty every second.",
      show: 'A camera only\n*blinks*',
      hold: 0.3,
    },
    {
      id: 'land',
      say: 'And between two photos, each blade lands right where the next one was!',
      show: 'Photo 2 looks\nlike *photo 1*',
      hold: 0.7,
    },
    { id: 'red', say: 'Paint one red, and you catch it. It never stopped!', show: 'Paint one\n*red*', hold: 0.5 },
    {
      id: 'short',
      say: 'Now spin it a touch slower, and each blade lands just short.',
      show: 'A bit slower:\n*just short*',
      hold: 0.4,
    },
    {
      id: 'back',
      say: 'So play it back, and the whole thing runs backward!',
      show: 'And it runs\n*backward!*',
      hold: 1.5,
    },
    {
      id: 'name',
      say: "When you take too few looks, you see the wrong story. That's called aliasing.",
      name: ['aliasing', 0.62],
      show: 'Too few looks,\n*wrong* story',
      hold: 0.4,
    },
    {
      id: 'try',
      say: 'Try it! Film a fan as it slows down, and watch it freeze, then creep backward.',
      show: 'Film a fan\n*slowing down*',
      hold: 0.9,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      n = click(T),
      S = n / FPS;
    if (b.id === 'hook') frozen(fx, T);
    if (b.id === 'real') {
      const k = ease(T / 0.35);
      heli(fx, ...spot(3 + T), 3 + T, map => {
        // what an eye sees: a whirl, no single blade
        fx.poly(circle(0, 0, 1, 36).map(map), '#dfe5ec');
        for (let i = 0; i < 26; i++) {
          const r = 0.3 + 0.69 * rnd(i, 4),
            a = rnd(i, 5) * 360 + Math.floor(T * 12) * 83,
            l = 40 + 70 * rnd(i, 6);
          fx.line(
            Array.from({ length: 10 }, (_, j) =>
              map([Math.cos((a + (l * j) / 9) * R2) * r, Math.sin((a + (l * j) / 9) * R2) * r]),
            ),
            i % 3 ? SLATE : INK,
            1.8 + 1.8 * rnd(i, 7),
          );
        }
        fx.pen(circle(0, 0, 1, 36).map(map), INK, 3, 4, 1, 0.6, true);
        const c = map([0, 0]);
        fx.dot(...c, 9, GOLD).pen(circle(...c, 9, 12), INK, 2.8, 4, 1, 0.3, true);
      });
      fx.fade(1 - k, () => finder(fx, BOX, T));
      if (T > 0.9) d.note(270, 346, '360 turns a minute', 28 * pop((T - 0.9) / 0.25));
    }
    if (b.id === 'click') {
      const k = ease(T / 0.4),
        at = Math.max(1.3, b.len * 0.45),
        u = Math.max(0, T - at),
        step = Math.floor(u / 0.62),
        f = u > 0 ? 1 - clamp((u % 0.62) / 0.25) : 0,
        turn = T < at ? T * 95 : at * 95 + step * 22 + 4;
      fx.fade(1 - k, () => heli(fx, ...spot(6), 6, m => rotor(fx, m, 8, { hub: 9 })));
      fx.fade(k, () => {
        if (T < at)
          for (let i = 0; i < 5; i++) {
            const a = A0 + turn + i * 72;
            fx.line(
              Array.from({ length: 8 }, (_, j) =>
                top([Math.cos((a - 7 - j * 4) * R2) * 0.9, Math.sin((a - 7 - j * 4) * R2) * 0.9]),
              ),
              '#8d95a5',
              2.6,
            );
          }
        rotor(fx, top, A0 + turn);
        finder(fx, [50, 250, 490, 664], T, { flash: f });
        if (u > 0 && f > 0.1) fx.shine(...C, 198, GOLD, T, { n: 20, long: 0.13, width: 4 });
      });
    }
    if (b.id === 'land') {
      const m = 1.5,
        go = ease((T - m) / 1.7),
        one = flashAt(T, 0.35),
        two = flashAt(T, m + 1.7);
      ghosts(fx, A0, clamp((T - 0.3) / 0.2));
      rotor(fx, top, A0 + 72 * go, {});
      finder(fx, [50, 250, 490, 664], T, { flash: Math.max(one, two) });
      if (go > 0.03 && go < 1) curved(fx, C, BIG + 14, A0 + 4, A0 + 4 + Math.max(8, 62 * go), GOLD, 5);
      if (T > 0.35)
        d.note(270, 697, T < m ? 'photo 1' : go < 1 ? '1/30 of a second' : 'photo 2', 28, go >= 1 ? '*' : undefined);
      if (two > 0) fx.shine(...C, 196, GOLD, T, { n: 20, long: 0.13, width: 4, a: two });
    }
    if (b.id === 'red') {
      const p = ease((T - 0.3) / 0.7),
        hop = Math.floor(Math.max(0, T - 1.3) / 0.3),
        deg = A0 + 72 * hop;
      rotor(fx, top, deg, { red: p });
      finder(fx, [50, 250, 490, 664], T, { flash: hop && (T - 1.3) % 0.3 < 0.1 ? 0.7 : 0 });
      if (T > 1.3) d.note(270, 697, `photo ${hop + 1}`, 28);
    }
    if (b.id === 'short') {
      const g = (72 * 26) / 30,
        st = 1.0,
        go = ease((T - st) / 1.6),
        a0 = A0;
      ghosts(fx, a0);
      rotor(fx, top, a0 + g * go, { red: 1 });
      finder(fx, [50, 250, 490, 664], T, { flash: flashAt(T, st + 1.6) });
      if (go >= 1) {
        const q = pop((T - st - 1.6) / 0.3);
        for (let i = 0; i < 5; i++) if (q > 0.3) curved(fx, C, BIG + 12, a0 + i * 72, a0 + i * 72 - 10 * q, RED, 5, 12);
      }
      d.note(270, 697, go >= 1 ? 'short by 10 degrees' : '26 blades a second, not 30', 27, go >= 1 ? '*' : undefined);
    }
    if (b.id === 'back' || b.id === 'name') {
      const rate = b.id === 'back' ? s => lerp(30, 28.6, clamp(s / 0.8)) : s => 28.6 + 3 * ease((s - 0.8) / 1.6),
        start = b.id === 'back' ? A0 : A0 - 30,
        now = rate(S),
        hop = seen(now),
        deg = start + (b.id === 'back' ? angleAt(n, rate) : angleAt(n, rate));
      rotor(fx, b.id === 'name' ? flat(270, 484, 158) : top, deg, { red: 0 });
      const c = b.id === 'name' ? [270, 484] : C,
        r = b.id === 'name' ? 174 : 192;
      if (Math.abs(hop) > 0.5)
        for (const o of [45, 165, 285])
          curved(fx, c, r, o - Math.sign(hop) * 22, o + Math.sign(hop) * 22, hop < 0 ? RED : BLUE, 6, 15);
      d.note(270, 698, `${now.toFixed(0)} blades a second, 30 photos`, 26);
    }
    if (b.id === 'try') {
      const k = ease(T / 0.4);
      fx.fade(1 - k, () => rotor(fx, flat(270, 484, 158), A0));
      phone(fx, T, k);
      const h = seen(FAN(S), 3);
      if (T > 0.6) d.note(270, 630, h > 1 ? 'forward' : h < -1 ? 'backward!' : 'frozen!', 28, h > 1 ? undefined : '*');
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(1 - k, () => phone(fx, 6, 1));
      fx.fade(k, () => frozen(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts'))
  for (const r of [32, 31, 30, 29, 26]) console.log(r, 'blades/s: seen hop', seen(r).toFixed(1), 'deg a frame');
