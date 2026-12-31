// The Moon is drawn at the same size in every scene of this reel. The only change is the real one: how much nearer it is when it is high, worked out from its distance and the size of the Earth (1.7%, about one line's width here).
import { CREAM, INK, circle, clamp, ease, lerp, noise, pop, rnd } from '../../engine/fx.mjs';
import { WINDOW } from '../../engine/back.mjs';
const R = Math.PI / 180,
  FAR = 384400,
  EARTH = 6371,
  MOON = 1737.4 /* km: middle to middle on average, Earth's radius, Moon's radius */,
  GOLD = '#ffd566',
  RED = '#e8503f';
/** How far the Moon is from you when it stands this many degrees above the horizon, and how wide it looks, in degrees. */
export const away = h => Math.sqrt(FAR ** 2 - (EARTH * Math.cos(h * R)) ** 2) - EARTH * Math.sin(h * R),
  wide = h => (2 * Math.asin(MOON / away(h))) / R;
const LOW = 76,
  size = h => (LOW * wide(h)) / wide(0);
const PLAINS = [
  [-16, 33, 18],
  [18, 28, 11],
  [31, 8, 14],
  [59, 17, 8],
  [51, -6, 11],
  [35, -15, 7],
  [-17, -20, 11],
  [-39, -24, 7],
  [-55, 20, 15],
  [-50, 2, 14],
  [-32, 6, 12],
  [4, 13, 6],
];
const moon = (fx, x, y, h = 0) => {
  const r = size(h),
    at = (lo, la) => [x + Math.cos(la * R) * Math.sin(lo * R) * r, y - Math.sin(la * R) * r];
  fx.dot(x, y, r, GOLD);
  PLAINS.forEach(([lo, la, s], i) =>
    fx.poly(
      Array.from({ length: 16 }, (_, k) => {
        const q = (k / 16) * 6.2832,
          w = s * (1 + 0.2 * noise(k * 0.9, i));
        return at(clamp(lo + (Math.cos(q) * w) / Math.cos(la * R), -86, 86), la + Math.sin(q) * w);
      }),
      '#d9a13c',
    ),
  );
  for (const [lo, la] of [
    [-11, -43],
    [15, -34],
    [-2, -56],
    [32, -46],
  ]) {
    const p = at(lo, la);
    fx.pen(circle(...p, 5.5, 9), '#b27f25', 1.6, lo, 1, 0.3, true);
  }
  fx.hatch(x, y, r, '#a8741f', { gap: 6.4, from: 0.45, width: 1.5 }).pen(circle(x, y, r), INK, 3.2, 2, 1, 0.7, true);
};
const inWindow = (fx, fn) => fx.inside(WINDOW, fn);
const hill = (x, h, a, s) => h + noise(x * 0.011, s) * a + noise(x * 0.05, s) * a * 0.15;
/** Hills, small houses and trees. dy: how far the view has tipped up. */
const land = (fx, dy = 0) =>
  inWindow(fx, () => {
    const ridge = (h, a, s, c) => {
      const P = Array.from({ length: 58 }, (_, i) => [i * 10 - 15, hill(i * 10 - 15, h, a, s) + dy]);
      fx.poly([[-20, 900 + dy], ...P, [580, 900 + dy]], c).pen(P, INK, 3, s);
    };
    ridge(572, 22, 3, '#3c6470');
    for (let i = 0; i < 46; i++) {
      const x = i * 12 - 4,
        y = hill(x, 572, 22, 3) + 8 + dy;
      fx.line(
        [
          [x, y],
          [x - 9, y + 15 + 14 * rnd(i, 3)],
        ],
        '#22424d',
        1.5,
      );
    }
    ridge(622, 12, 6, '#4f8a56');
    for (const x of [62, 92, 188, 336, 402, 484, 506]) {
      const y = hill(x, 622, 12, 6) + 6 + dy,
        k = 0.6 + 0.35 * rnd(x, 2);
      fx.line(
        [
          [x, y],
          [x, y - 14 * k],
        ],
        INK,
        4,
      ).poly(
        [
          [x - 11 * k, y - 11 * k],
          [x, y - 40 * k],
          [x + 11 * k, y - 11 * k],
        ],
        '#2f6b45',
        `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`,
      );
    }
    for (const [x, w, h] of [
      [134, 25, 17],
      [232, 22, 21],
      [274, 29, 16],
      [444, 26, 18],
    ]) {
      const y = hill(x, 622, 12, 6) + 8 + dy,
        o = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`;
      fx.poly(
        [
          [x - w / 2, y],
          [x - w / 2, y - h],
          [x + w / 2, y - h],
          [x + w / 2, y],
        ],
        '#f1e4c8',
        o,
      )
        .poly(
          [
            [x - w / 2 - 4, y - h],
            [x, y - h - 13],
            [x + w / 2 + 4, y - h],
          ],
          '#c4502a',
          o,
        )
        .poly(
          [
            [x - 4, y - h + 4],
            [x + 4, y - h + 4],
            [x + 4, y - h + 12],
            [x - 4, y - h + 12],
          ],
          '#ffd043',
          `stroke="${INK}" stroke-width="1.8"`,
        );
    }
  });
/** A hand with one finger up, its tip on (x, y): the Moon fits behind it. */
const hand = (fx, x, y, fit = 0) => {
  const SKIN = '#e9b489',
    at = P => P.map(([a, b]) => [x + a, y + b]),
    arc = (cx, cy, rx, ry, a, b, n = 12) =>
      Array.from({ length: n + 1 }, (_, i) => {
        const q = lerp(a, b, i / n) * R;
        return [cx + Math.cos(q) * rx, cy + Math.sin(q) * ry];
      });
  const line = P => fx.pen(P, INK, 3.6, 4, 1, 0.4),
    cuff = at([
      [-66, 226],
      [168, 226],
      [174, 278],
      [-72, 278],
    ]);
  fx.poly(cuff, RED, `stroke="${INK}" stroke-width="3.6" stroke-linejoin="round"`);
  const palm = at([
    [-78, 120],
    [80, 104],
    [214, 140],
    [206, 196],
    [168, 228],
    [-66, 228],
    [-84, 190],
  ]);
  fx.poly(palm, SKIN).pen(palm, INK, 3.6, 4, 1, 0.4, true); // the other three fingers are curled up, on one side
  for (const [cx, top] of [
    [190, 118],
    [150, 104],
    [108, 92],
  ]) {
    const K = at([
      ...arc(cx, top + 26, 25, 26, 180, 360, 8),
      [cx + 24, top + 76],
      ...arc(cx, top + 76, 24, 16, 0, 180, 6),
    ]);
    fx.poly(K, SKIN).pen(K, INK, 3.4, cx, 1, 0.4, true);
  }
  const F = at([...arc(0, 0, 80, 82, 180, 360), [80, 172], [-78, 176]]);
  fx.poly(F, SKIN);
  line(F.slice(0, 14));
  line([
    F[0],
    ...at([
      [-79, 90],
      [-78, 150],
    ]),
  ]);
  fx.pen(
    at([
      [-52, 112],
      [0, 118],
      [54, 110],
    ]),
    INK,
    2.6,
    9,
    1,
    0.5,
  ).pen(
    at([
      [-46, 122],
      [0, 128],
      [48, 121],
    ]),
    INK,
    2.2,
    10,
    1,
    0.5,
  );
  const th = at([
    [-84, 206],
    [-100, 160],
    [-60, 146],
    [30, 158],
    [66, 172],
    [70, 196],
    [48, 208],
    [-20, 204],
  ]);
  fx.poly(th, SKIN).pen(th, INK, 3.4, 7, 1, 0.4, true); // the thumb, folded across
  const nail = at([...arc(0, -12, 50, 52, 180, 360), [48, 26], [0, 38], [-48, 26]]);
  fx.poly(nail, '#f8d9c4').pen(nail, INK, 2.6, 5, 1, 0.4, true);
  if (fit > 0)
    for (let i = 0; i < 30 * fit; i++) fx.line(arc(x, y, LOW, LOW, i * 12 - 90, i * 12 - 83, 2), '#ffc21a', 5.5);
};
const dashes = (fx, a, b, color = CREAM, w = 3.4, u = 1) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let i = 0; i < l * u; i += 17) {
    const e = Math.min(l * u, i + 9);
    fx.line(
      [i, e].map(s => [lerp(a[0], b[0], s / l), lerp(a[1], b[1], s / l)]),
      color,
      w,
    );
  }
};
const rise = (fx, t) => {
  moon(fx, 270, 506 - 7 * t, 2);
  land(fx);
};
/** From the side. Both Moons are just as far from the middle of the Earth, so the high one is nearer to you. */
const MID = [142, 614],
  RAD = 58,
  OUT = 288,
  YOU = [MID[0], MID[1] - RAD],
  OVER = [MID[0], MID[1] - OUT],
  EDGE = [MID[0] + Math.sqrt(OUT ** 2 - RAD ** 2), YOU[1]];
const small = (fx, x, y, k = 1) => {
  fx.line(
    [
      [x - 5 * k, y],
      [x, y - 14 * k],
      [x + 5 * k, y],
    ],
    INK,
    6 * k,
  )
    .line(
      [
        [x - 5 * k, y],
        [x, y - 14 * k],
        [x + 5 * k, y],
      ],
      CREAM,
      3 * k,
    )
    .line(
      [
        [x, y - 13 * k],
        [x, y - 26 * k],
      ],
      INK,
      11 * k,
    )
    .line(
      [
        [x, y - 13 * k],
        [x, y - 26 * k],
      ],
      RED,
      7 * k,
    )
    .ball(x, y - 37 * k, 8 * k, '#e9b489', 3);
};
const RAILS = (fx, a = 1) =>
  fx.fade(a, () =>
    inWindow(fx, () => {
      const V = [270, 300];
      fx.poly(
        [
          [-10, 330],
          [550, 330],
          [550, 720],
          [-10, 720],
        ],
        '#4f8a56',
      ).line(
        [
          [0, 330],
          [540, 330],
        ],
        INK,
        3.4,
      );
      for (let i = 0; i < 90; i++) {
        const x = 540 * rnd(i, 4),
          y = 346 + 356 * rnd(i, 5) ** 0.8,
          l = 3 + (y - 330) * 0.035;
        fx.line(
          [
            [x, y],
            [x - l * 0.5, y - l],
          ],
          '#2f6b45',
          1.8,
        ).line(
          [
            [x, y],
            [x + l * 0.5, y - l],
          ],
          '#2f6b45',
          1.8,
        );
      }
      const at = (y, s) => V[0] + s * (y - V[1]) * 0.55;
      for (let i = 0; i < 13; i++) {
        const y = 330 + 390 / (1 + (12 - i) * 0.62) + 4,
          w = (y - V[1]) * 0.7,
          h = (y - V[1]) * 0.04;
        fx.poly(
          [
            [V[0] - w, y - h],
            [V[0] + w, y - h],
            [V[0] + w * 1.05, y + h],
            [V[0] - w * 1.05, y + h],
          ],
          '#9a6b45',
          `stroke="${INK}" stroke-width="2"`,
        );
      }
      for (const s of [-1, 1])
        fx.poly(
          [
            [at(330, s) - 1, 330],
            [at(330, s) + 1, 330],
            [at(730, s) + 9, 730],
            [at(730, s) - 9, 730],
          ],
          '#dfe5ec',
          `stroke="${INK}" stroke-width="2.4"`,
        );
    }),
  );
const TWO = [
  [270, 366],
  [270, 606],
];
/** Someone bent right over, looking back between their legs. The dashes are where they look. */
const LOOK = [398, 500],
  bender = (fx, t, sight) => {
    const COAT = '#4a9fe0',
      LEGS = '#3f4a6b',
      limb = (P, c, w) => fx.line(P, INK, w + 7).line(P, c, w),
      sway = 2 * Math.sin(t * 2.2),
      hip = [196, 506],
      neck = [112, 566 + sway],
      head = [122, 610 + sway];
    limb([hip, [172, 600], [164, 684]], '#2f3854', 25);
    fx.line(
      [
        [158, 688],
        [182, 688],
      ],
      INK,
      14,
    );
    if (sight > 0) dashes(fx, [head[0] + 34, head[1] - 4], [LOOK[0] - 84, LOOK[1] + 16], '#ffc933', 5, sight);
    limb([[hip[0] - 4, hip[1] - 2], [150, 516 + sway / 2], neck], COAT, 48);
    limb([hip, [218, 600], [222, 684]], LEGS, 25);
    fx.line(
      [
        [216, 688],
        [242, 688],
      ],
      INK,
      14,
    );
    limb([neck, [150, 606 + sway], [205, 634]], '#3a86c4', 15);
    fx.ball(208, 635, 10, '#e9b489', 4);
    const [x, y] = head;
    fx.ball(x, y, 31, '#e9b489', 6);
    const hair = Array.from({ length: 11 }, (_, i) => {
      const q = (28 + i * 15) * R;
      return [x + Math.cos(q) * 32, y + Math.sin(q) * (32 + (i % 2) * 8)];
    });
    fx.poly(hair, '#6b4a36', `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`);
    fx.dot(x + 13, y - 3, 4, INK).line(
      [
        [x + 8, y - 17],
        [x + 16, y - 20],
        [x + 23, y - 16],
      ],
      INK,
      3,
    ); // upside down, and smiling
  };
export default {
  still: true,
  back: { mood: 'space', seed: 3 },
  title: 'Why is the Moon so big when it rises?',
  source: 'https://science.nasa.gov/solar-system/moon/the-moon-illusion-why-does-the-moon-look-so-big-sometimes/', // no agreement on the cause, and 1.5% farther when low: https://en.wikipedia.org/wiki/Moon_illusion
  caption:
    'The rising Moon isn\'t bigger. You can prove it with one finger.\n\nHold your arm out straight and compare the Moon with your fingernail: they are about the same size, when it rises and hours later. NASA has a stranger test too: turn around, bend over and look back between your legs, and it won\'t seem nearly as big. Low in the sky it is really about 6,000 km farther from you than overhead, so it looks 1.7% narrower (worked out from its average distance). This is the Moon illusion. The "looks far, so it must be huge" idea is a popular one, but astronauts see the illusion too, and no explanation is settled. Distances here are not to scale.\n\nTry it at the next moonrise. Did it shrink for you?',
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'Why is the Moon so big when it rises?',
      show: 'Why is the Moon so\n*big* when it rises?',
      size: 52,
      hold: 0.2,
    },
    {
      id: 'side',
      say: "You'd think it's closer, but it's actually a little farther away.",
      show: "It's not closer.\nIt's *farther*",
      hold: 0.5,
    },
    {
      id: 'cover',
      say: 'So test it. Hold out your arm, and one fingertip covers it!',
      show: 'Cover it with\n*one fingertip*',
      hold: 0.6,
    },
    {
      id: 'high',
      say: "Hours later, it's high up and looks tiny, but the same fingertip still fits!",
      show: 'Hours later:\n*same* fit',
      hold: 0.7,
    },
    { id: 'same', say: 'The Moon never grew. Your brain did that!', show: 'The Moon\n*never* grew', hold: 1.8 },
    {
      id: 'idea',
      say: "Here's one idea. These two Moons are the same size, but the far one looks huge.",
      show: 'Looks far?\nMust be *huge*',
      hold: 1.2,
    },
    {
      id: 'legs',
      say: 'To break the spell, turn around, bend over, and look between your legs.',
      show: 'Now look\n*upside down*',
      hold: 1.2,
    },
    {
      id: 'prove',
      say: "That's the Moon illusion, and now you can beat it with one finger.",
      name: ['Moon illusion', 0.2],
      show: 'Beat it with\n*one finger*',
      hold: 0.5,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.2 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      left = b.len - T;
    if (b.id === 'hook') rise(fx, T);
    if (b.id === 'side') {
      const g = ease(T / 0.5);
      if (g < 1) fx.fade(1 - g, () => rise(fx, 2.5));
      const u = ease((T - 2.6) / 0.7),
        w = ease((T - 1.3) / 0.7);
      fx.fade(g, () => {
        for (let a = -6; a < 98; a += 5) {
          const p = q => [MID[0] + OUT * Math.cos(q * R), MID[1] - OUT * Math.sin(q * R)];
          fx.line([p(a), p(a + 2.4)], '#a9c1ea', 2);
        }
        fx.globe(...MID, RAD, 98);
        dashes(fx, [YOU[0], YOU[1] - 46], [OVER[0], OVER[1] + 80], '#ffc933', 4, w);
        dashes(fx, [YOU[0] + 14, YOU[1] - 20], [EDGE[0] - 78, EDGE[1] - 10], '#ffc933', 4, u);
        small(fx, ...YOU, 1);
        moon(fx, ...OVER, 90);
        moon(fx, ...EDGE, 0);
      });
      if (w > 0.9) d.note(246, 436, `${(Math.round(away(90) / 1000) * 1000).toLocaleString('en-US')} km`, 26, 'cream');
      if (u > 0.9) d.note(330, 676, `${(Math.round(away(0) / 1000) * 1000).toLocaleString('en-US')} km`, 26, '*');
    }
    if (b.id === 'cover') {
      const g = ease(T / 0.4),
        up = ease((T - 0.5) / 0.7),
        y = 424;
      if (g < 1)
        fx.fade(1 - g, () => {
          fx.globe(...MID, RAD, 98);
          moon(fx, ...OVER, 90);
          moon(fx, ...EDGE, 0);
        });
      fx.fade(g, () => {
        moon(fx, 270, y, 6);
        land(fx);
      });
      if (up > 0) inWindow(fx, () => hand(fx, 270, lerp(y + 390, y, up), ease((T - 1.4) / 0.7)));
    }
    if (b.id === 'high') {
      const gone = ease(T / 0.5),
        k = ease((T - 0.3) / 1.7),
        y = lerp(424, 392, k),
        up = ease((T - b.len + 2) / 0.6);
      if (gone < 1) moon(fx, 270, 424, 6);
      else moon(fx, 270, y, lerp(6, 60, k));
      land(fx, 250 * k);
      if (gone < 1) inWindow(fx, () => hand(fx, 270, 424 + 390 * gone, 1));
      if (up > 0) inWindow(fx, () => hand(fx, 270, lerp(y + 390, y, up), ease((T - b.len + 1.4) / 0.5)));
    }
    if (b.id === 'same') {
      const g = ease(T / 0.4),
        k = ease((T - 1.1) / 1),
        done = T > 2.2,
        A = [lerp(150, 176, k), lerp(508, 462, k)],
        B = [lerp(386, 364, k), lerp(340, 462, k)];
      if (g < 1)
        fx.fade(1 - g, () => {
          moon(fx, 270, 392, 60);
          hand(fx, 270, 392, 1);
        });
      fx.fade(g, () => {
        moon(fx, ...A, 2);
        moon(fx, ...B, 62);
        if (k < 1) fx.fade(1 - k, () => land(fx));
      }); // the rising one and the high one, side by side
      if (T > 0.5 && k < 0.05) {
        d.note(150, 410, 'rising', 27, 'cream');
        d.note(386, 448, 'high up', 27, 'cream');
      }
      if (done) {
        const q = ease((T - 2.2) / 0.5);
        for (const s of [-1, 1]) dashes(fx, [70, 462 + s * (LOW + 5)], [470, 462 + s * (LOW + 5)], '#ff8f7f', 4, q);
        d.note(270, 612, 'same size', 36, '*');
      }
      fx.burst(270, 462, (T - 2.2) / 0.6, 150);
    }
    if (b.id === 'idea') {
      const g = ease(T / 0.5),
        k = ease((T - b.len + 1.7) / 0.6);
      if (g < 1)
        fx.fade(1 - g, () => {
          moon(fx, 176, 462, 2);
          moon(fx, 364, 462, 62);
        });
      fx.fade(g, () => {
        RAILS(fx, 1);
        for (const p of TWO) moon(fx, ...p, 0);
        if (k > 0)
          for (const s of [-1, 1])
            dashes(fx, [270 + s * (LOW + 5), TWO[0][1] - 50], [270 + s * (LOW + 5), TWO[1][1] + 60], RED, 5, k);
      });
      if (k > 0.9) d.note(440, 492, 'same size', 27, '*');
    }
    if (b.id === 'legs') {
      const g = ease(T / 0.5),
        cut = b.len - 1.9,
        k = ease((T - cut) / 0.35);
      if (g < 1)
        fx.fade(1 - g, () => {
          RAILS(fx, 1);
          for (const p of TWO) moon(fx, ...p, 0);
        });
      if (k < 1)
        fx.fade(Math.min(g, 1 - k), () => {
          moon(fx, ...LOOK, 2);
          land(fx);
          bender(fx, T, ease((T - 1.6) / 0.8));
        });
      if (k > 0) fx.fade(k, () => fx.group('transform="rotate(180 270 473)"', () => rise(fx, 0)));
      if (k >= 1) d.note(270, 640, 'not so huge now!', 32, 'cream');
    }
    if (b.id === 'prove') {
      const g = ease(T / 0.5),
        up = ease((T - 1) / 0.7),
        y = 440;
      if (g < 1) fx.fade(1 - g, () => fx.group('transform="rotate(180 270 473)"', () => rise(fx, 0)));
      fx.fade(g, () => {
        moon(fx, 270, y, 4);
        land(fx);
      });
      if (up > 0) inWindow(fx, () => hand(fx, 270, lerp(y + 390, y, up), ease((T - 1.9) / 0.7)));
    }
    if (b.id === 'loop') {
      const g = ease(T / 0.5);
      if (g < 1)
        fx.fade(1 - g, () => {
          moon(fx, 270, 440, 4);
          land(fx);
          inWindow(fx, () => hand(fx, 270, 440 + 390 * g, 1));
        });
      fx.fade(g, () => rise(fx, -left));
    }
  },
};
if (process.argv.includes('--facts'))
  console.log(
    'overhead',
    away(90),
    'km,',
    wide(90).toFixed(4),
    'deg | on the horizon',
    away(0).toFixed(0),
    'km,',
    wide(0).toFixed(4),
    'deg | wider when high by',
    ((wide(90) / wide(0) - 1) * 100).toFixed(2) + '%',
  );
