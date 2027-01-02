// Two pictures carry this: Earth, which always leans the same way, and one beam of sunlight of fixed width landing on the ground.
// The two distances are drawn to scale against each other. The beam uses the true noon sun at 45 degrees north: 68 degrees up in early July, 22 in early January.
import { CREAM, INK, circle, clamp, ease, lerp, mix, noise, pop, rnd } from '../../engine/fx.mjs';
import { WINDOW } from '../../engine/back.mjs';
const rad = Math.PI / 180,
  LEAN = 23.4,
  GOLD = '#ffc933',
  RED = '#e8503f',
  WHITE = '#fbfaf4';
const turned = (fx, a, x, y, fn) => fx.group(`transform="rotate(${a.toFixed(2)} ${x.toFixed(1)} ${y.toFixed(1)})"`, fn);
/** The Sun: a flat disk inside two crowns of cut-paper points that jerk around in opposite directions. */
const sun = (fx, x, y, r, t) => {
  const w = Math.floor(t * 8 + 0.001) / 8,
    crown = (R, n, k, turn) =>
      Array.from({ length: n * 2 }, (_, i) => {
        const q = (i / n) * Math.PI + turn,
          m = i % 2 ? r * 1.04 : R * (1 + 0.1 * noise(i * 3 + w * 5, k));
        return [x + Math.cos(q) * m, y + Math.sin(q) * m];
      }),
    ink = `stroke="${INK}" stroke-width="${clamp(r * 0.035, 1.8, 3).toFixed(1)}" stroke-linejoin="round"`;
  fx.poly(crown(r * 1.5, 14, 1, w * 0.12), '#ff8a1f', ink)
    .poly(crown(r * 1.28, 14, 2, 0.22 - w * 0.1), GOLD, ink)
    .ball(x, y, r, '#ffd95e', 3);
};
/** A knitted hat for the north pole. */
const hat = (fx, x, y, w, k = 1) => {
  if (k < 0.05) return;
  y -= (1 - k) * w * 0.8;
  const D = Array.from({ length: 13 }, (_, i) => {
      const q = Math.PI + (i / 12) * Math.PI;
      return [x + Math.cos(q) * w * 0.5, y - w * 0.04 + Math.sin(q) * w * 0.62];
    }),
    B = [
      [x - w * 0.58, y - w * 0.12],
      [x + w * 0.58, y - w * 0.12],
      [x + w * 0.6, y + w * 0.12],
      [x - w * 0.6, y + w * 0.12],
    ];
  fx.poly(D, RED).pen(D, INK, clamp(w * 0.035, 1.6, 3), 5, 1, 0.6);
  for (const s of [-0.24, 0, 0.24])
    fx.line(
      [
        [x + s * w, y - w * 0.14],
        [x + s * w * 0.7, y - w * 0.5],
      ],
      '#a52f22',
      clamp(w * 0.03, 1.2, 2.4),
    );
  fx.poly(B, CREAM).pen(B, INK, clamp(w * 0.035, 1.6, 3), 6, 1, 0.6, true);
  for (let i = 0; i < 7; i++)
    fx.line(
      [
        [x + (i - 3) * w * 0.16, y - w * 0.08],
        [x + (i - 3) * w * 0.16, y + w * 0.07],
      ],
      INK,
      1.1,
      0.6,
    );
  fx.ball(x, y - w * 0.72, w * 0.15, CREAM, 8);
};
const shades = (fx, x, y, w) => {
  for (const s of [-1, 1]) {
    const c = x + s * w * 0.27,
      L = [
        [c - w * 0.2, y - w * 0.1],
        [c + w * 0.2, y - w * 0.1],
        [c + w * 0.17, y + w * 0.13],
        [c - w * 0.13, y + w * 0.16],
      ];
    fx.poly(L, INK, `stroke="${INK}" stroke-width="3" stroke-linejoin="round"`).line(
      [
        [c - w * 0.1, y + w * 0.06],
        [c + w * 0.02, y - w * 0.05],
      ],
      CREAM,
      2,
    );
  }
  fx.line(
    [
      [x - w * 0.55, y - w * 0.1],
      [x + w * 0.55, y - w * 0.1],
    ],
    INK,
    3,
  );
};
/** Earth, leaning the way it always does. light: where the Sun is on the page. */
const earth = (fx, x, y, r, t, light, { cold = 0, cool = 0, lean = LEAN } = {}) => {
  fx.globe(x, y, r, 95 + t * 14, { lean, sun: Math.atan2(light[1] - y, light[0] - x) / rad });
  turned(fx, lean, x, y, () => {
    if (cool > 0.05) shades(fx, x, y - r * 0.12, r * 1.25 * Math.min(1, cool));
    hat(fx, x, y - r * 0.9, r * 0.95, cold);
  });
};
const flake = (fx, x, y, r) => {
  for (let i = 0; i < 3; i++) {
    const q = (i * Math.PI) / 3 + 0.3;
    fx.line(
      [
        [x - Math.cos(q) * r, y - Math.sin(q) * r],
        [x + Math.cos(q) * r, y + Math.sin(q) * r],
      ],
      CREAM,
      1.8,
    );
  }
};
/** First and last picture: a big hot Sun, right there, and a shivering Earth. */
const SUN = [160, 470],
  US = [404, 498];
const cold = (fx, t, a = 1) => {
  fx.fade(a, () => {
    for (let i = 0; i < 22; i++) {
      const q = (((rnd(i, 60) + t * 0.16) % 1) + 1) % 1;
      flake(fx, 304 + 196 * rnd(i, 61) + 8 * Math.sin(t * 2 + i), 250 + 440 * q, 3.5 + 4 * rnd(i, 62));
    }
  });
};
const hook = (fx, t) => {
  const on = Math.floor(t * 12 + 0.001);
  fx.inside(WINDOW, () => cold(fx, t));
  sun(fx, ...SUN, 88, t);
  const x = US[0] + 3.4 * (on % 2 ? 1 : -1),
    r = 72;
  for (const s of [-1, 1])
    for (const k of [0, 1])
      fx.line(
        [-26, -10, 8, 24].map((v, i) => [US[0] + s * (r + 17 + k * 11) + (i % 2 ? 5 : -3), US[1] + 14 + v]),
        CREAM,
        2.6,
      );
  earth(fx, x, US[1], r, t, SUN, { cold: 1 });
};
/** Winter on one end of the world, the beach on the other. Drawn upright, then the whole ball is turned. */
const ends = (fx, t, turn) => {
  const x = 270,
    y = 474,
    R = 108;
  turned(fx, turn, x, y, () => {
    turned(fx, 180, x, y, () => {
      const g = y - R + 5; // a palm and an umbrella
      const trunk = [
        [x - 44, g + 9],
        [x - 50, g - 26],
        [x - 44, g - 60],
      ];
      fx.line(trunk, INK, 11).line(trunk, '#b9834b', 7);
      for (let i = 0; i < 6; i++) {
        const q = (-170 + i * 32) * rad,
          a = [x - 44, g - 62],
          b = [a[0] + Math.cos(q) * 34, a[1] + Math.sin(q) * 20 - 4],
          c = [a[0] + Math.cos(q) * 48, a[1] + Math.sin(q) * 20 + 14 + 2 * noise(t * 3 + i, 2)];
        fx.line([a, b, c], INK, 10).line([a, b, c], '#4fa35c', 6.4);
      }
      fx.line(
        [
          [x + 26, g + 3],
          [x + 32, g - 58],
        ],
        INK,
        7,
      ).line(
        [
          [x + 26, g + 3],
          [x + 32, g - 58],
        ],
        CREAM,
        3.6,
      );
      const dome = Array.from({ length: 13 }, (_, i) => {
        const q = Math.PI + (i / 12) * Math.PI;
        return [x + 32 + Math.cos(q) * 40, g - 50 + Math.sin(q) * 32];
      });
      fx.poly(dome, RED);
      for (const k of [2, 6, 10]) fx.poly([[x + 32, g - 82], dome[k - 1], dome[k], dome[k + 1]], CREAM);
      fx.pen(dome, INK, 2.6, 4, 1, 0.6, true);
    });
    fx.globe(x, y, R, -134 + 6 * Math.sin(t));
    fx.poly(
      [
        ...Array.from({ length: 13 }, (_, i) => {
          const q = (52 + i * 6.3) * rad;
          return [x + Math.cos(q) * (R + 1), y + Math.sin(q) * (R + 1)];
        }),
        ...Array.from({ length: 9 }, (_, i) => {
          const q = (124 - i * 8.6) * rad,
            m = R * (i % 2 ? 0.87 : 0.91);
          return [x + Math.cos(q) * m, y + Math.sin(q) * m];
        }),
      ],
      '#f3d58c',
      `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`,
    );
    const g = y - R + 6; // a snowman on the cold end
    fx.poly(
      [
        ...Array.from({ length: 15 }, (_, i) => {
          const q = (-138 + i * 6.9) * rad;
          return [x + Math.cos(q) * (R + 1), y + Math.sin(q) * (R + 1)];
        }),
        ...Array.from({ length: 11 }, (_, i) => {
          const q = (-46 - i * 8.4) * rad,
            m = R * (i % 2 ? 0.78 : 0.87);
          return [x + Math.cos(q) * m, y + Math.sin(q) * m];
        }),
      ],
      WHITE,
      `stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"`,
    );
    for (const s of [-1, 1])
      fx.line(
        [
          [x + s * 14, g - 42],
          [x + s * 42, g - 58],
        ],
        INK,
        3,
      );
    fx.ball(x, g - 12, 27, WHITE, 2)
      .ball(x, g - 46, 19, WHITE, 3)
      .ball(x, g - 74, 14, WHITE, 4);
    fx.dot(x - 5, g - 77, 2, INK)
      .dot(x + 5, g - 77, 2, INK)
      .line(
        [
          [x, g - 73],
          [x + 15, g - 70],
        ],
        '#ff8a1f',
        5,
      );
    hat(fx, x, g - 85, 27);
  });
};
const JUL = 67.9,
  JAN = 22.2,
  spread = h => 1 / Math.sin(h * rad);
/** One beam, as wide as the Sun, and the patch of ground it lands on. k: 0 July, 1 January. */
const field = (fx, d, k, t, words = 1) => {
  const h = lerp(JUL, JAN, k),
    c = Math.cos(h * rad),
    s = Math.sin(h * rad),
    G = 638,
    X = 270,
    r = 50,
    foot = (2 * r) / s,
    far = lerp(318, 202, k),
    S = [X - c * far, G - s * far],
    n = [-s, c],
    land = i => [X + foot * i, G],
    from = i => [S[0] - n[0] * 2 * r * i, S[1] - n[1] * 2 * r * i];
  fx.inside(WINDOW, () => {
    fx.poly([from(-0.5), from(0.5), land(0.5), land(-0.5)], '#ffe58f');
    for (let i = 0; i <= 5; i++) {
      const a = from(i / 5 - 0.5),
        b = land(i / 5 - 0.5);
      fx.pen([a, b], '#e08a00', 3, i);
      const w = (t * 0.9 + i * 0.37) % 1;
      fx.line(
        [
          [lerp(a[0], b[0], w), lerp(a[1], b[1], w)],
          [lerp(a[0], b[0], Math.min(1, w + 0.12)), lerp(a[1], b[1], Math.min(1, w + 0.12))],
        ],
        WHITE,
        5,
      );
    }
    fx.poly(
      [
        [0, G],
        [540, G],
        [540, 720],
        [0, 720],
      ],
      mix('#6fb35f', '#e9eef2', ease(k * 1.3)),
    );
    for (let i = 0; i < 60; i++)
      fx.line(
        [
          [i * 9.2, G + 8 + 60 * rnd(i, 70)],
          [i * 9.2 + 7, G + 1 + 60 * rnd(i, 70)],
        ],
        mix('#3f7f3f', '#a9bccb', k),
        1.5,
      );
    fx.pen(
      [
        [0, G],
        [180, G],
        [360, G],
        [540, G],
      ],
      INK,
      3,
      4,
    );
  });
  // a tree that has leaves only in July
  const T = [448, G],
    limbs = [
      [
        [0, 4],
        [0, -60],
        [2, -104],
      ],
      [
        [0, -54],
        [-24, -92],
      ],
      [
        [1, -68],
        [26, -108],
      ],
      [
        [2, -100],
        [-12, -132],
      ],
      [
        [2, -100],
        [16, -138],
      ],
    ].map(L => L.map(p => [p[0] + T[0], p[1] + T[1]]));
  limbs.forEach((L, i) => fx.line(L, INK, i ? 8 : 14));
  limbs.forEach((L, i) => fx.line(L, '#8a5f3f', i ? 4 : 9));
  const L = clamp(1 - k * 1.6);
  if (L > 0.03) {
    const B = [
      [-26, -104, 28],
      [24, -112, 29],
      [0, -142, 31],
      [-2, -96, 24],
    ].map(q => [T[0] + q[0], T[1] + q[1], q[2] * L]);
    for (const q of B) fx.dot(q[0], q[1], q[2] + 2.6, INK);
    for (const q of B) fx.dot(...q, '#5fae5a');
    fx.hatch(B[1][0], B[1][1], B[1][2], '#1f5f3a', { gap: 6, from: 0.1 });
  }
  if (k > 0.05 && k < 1)
    for (let i = 0; i < 12; i++) {
      const q = clamp(k * 1.5 - rnd(i, 71) * 0.4);
      if (q > 0 && q < 1)
        fx.line(
          [
            [T[0] - 40 + 80 * rnd(i, 72) + 10 * Math.sin(q * 9 + i), G - 130 + 128 * q],
            [T[0] - 33 + 80 * rnd(i, 72) + 10 * Math.sin(q * 9 + i), G - 126 + 128 * q],
          ],
          '#e07a1f',
          5,
        );
    }
  if (k > 0.6)
    for (const [x, y, w] of [
      [-24, -96, 9],
      [26, -112, 9],
      [-12, -136, 8],
      [16, -142, 8],
    ])
      fx.line(
        [
          [T[0] + x - w, T[1] + y],
          [T[0] + x + w, T[1] + y - 1],
        ],
        WHITE,
        7 * ease((k - 0.6) / 0.4),
      );
  {
    const l = (101 * c) / s;
    fx.inside(WINDOW, () =>
      fx.poly(
        [
          [X - 14, G + 1],
          [X + 14, G + 1],
          [X + l, G + 22],
          [X + l + 7, G + 32],
          [X + l - 8, G + 38],
        ],
        '#4a5a75',
      ),
    );
    if (words > 0 && k > 0.98) d.note(456, G + 62, 'shadow', 24);
  } // their shadow, as long as it really would be
  // someone standing in the light
  fx.group(`transform="translate(${X * -0.25} ${G * -0.25}) scale(1.25)"`, () => {
    const x = X,
      y = G + 2,
      coat = mix('#4a9fe0', RED, ease(k * 2 - 0.4));
    for (const s of [-1, 1])
      fx.line(
        [
          [x + s * 8, y],
          [x + s * 4, y - 32],
        ],
        INK,
        8,
      );
    const B = [
      [x - 13, y - 26],
      [x - 10, y - 56],
      [x + 10, y - 56],
      [x + 13, y - 26],
    ];
    for (const s of [-1, 1]) {
      const A = [
        [x + s * 8, y - 52],
        [x + s * (k > 0.5 ? 14 : 24), y - (k > 0.5 ? 34 : 62)],
      ];
      fx.line(A, INK, 10).line(A, coat, 6);
    }
    fx.poly(B, coat)
      .pen(B, INK, 2.4, 3, 1, 0.5, true)
      .ball(x, y - 69, 12, '#ffe3c4', 4);
    if (k < 0.5) shades(fx, x, y - 70, 20);
    hat(fx, x, y - 77, 24, ease(k * 2 - 1));
    if (k < 0.4)
      fx.poly(
        [
          [x + 20, y - 62],
          [x + 30, y - 62],
          [x + 25, y - 44],
        ],
        '#e0a04a',
        `stroke="${INK}" stroke-width="1.8"`,
      ).ball(x + 25, y - 67, 7, '#ff9fb0', 2);
  });
  sun(fx, ...S, r, t);
  if (k > 0.45)
    fx.inside(WINDOW, () => {
      for (let i = 0; i < 46; i++)
        if (rnd(i, 75) < (k - 0.45) * 2) {
          const q = (rnd(i, 73) + t * 0.2) % 1;
          flake(fx, 540 * rnd(i, 74) + 10 * Math.sin(t * 2 + i), 236 + 470 * q, 3 + 4 * rnd(i, 76));
        }
    });
  const y = G + 15,
    a = land(-0.5)[0],
    b = land(0.5)[0];
  fx.line(
    [
      [a, y - 14],
      [b, y - 14],
    ],
    GOLD,
    8,
  )
    .line(
      [
        [a, y],
        [b, y],
      ],
      RED,
      5,
    )
    .line(
      [
        [a, y - 7],
        [a, y + 7],
      ],
      RED,
      4,
    )
    .line(
      [
        [b, y - 7],
        [b, y + 7],
      ],
      RED,
      4,
    );
  const times = spread(h) / spread(JUL);
  if (words > 0)
    d.note(X, y + 40, k < 0.02 ? 'one patch' : `${times.toFixed(1)}× the ground`, 30, k < 0.02 ? undefined : '*');
};
const DAY = { mood: 'paint', seed: 5, color: '#5aa6d6' },
  NIGHT = { mood: 'space', seed: 12 };
const ORBIT = a => [270 + 178 * Math.cos(a * rad), 470 - 104 * Math.sin(a * rad)];
export default {
  still: true,
  back: NIGHT,
  title: 'Closest to the Sun, and still cold?',
  source: 'https://science.nasa.gov/earth/facts/', // 147 and 152 million km: https://nssdc.gsfc.nasa.gov/planetary/factsheet/earthfact.html. January 3, 2027, 02:33 UTC: https://aa.usno.navy.mil/calculated/seasons
  caption:
    'This weekend we are closest to the Sun all year, and half the world is in winter.\n\nEarth is nearest the Sun on the evening of January 2 in the US (January 3, 02:33 UTC), about 147 million km away. In July it is about 152 million. That is only 3%. What matters is the 23.4° lean of our planet, called axial tilt. At noon, 45° north, the same sunlight covers about 2.5 times as much ground now as in early July. Your shadow shows it: at noon, the lower the sun, the longer the shadow. Winter days are short too, which cools us even more. Sizes in space are not to scale.\n\nIf you live in the south, what is your January like?',
  vars: { day: 180 }, // degrees around the Sun; 0 is January, on the right
  beats: [
    {
      id: 'hook',
      say: "We're closest to the Sun, so why is it cold?",
      show: 'Closest to the Sun.\nSo why is it *cold?*',
      size: 50,
      hold: 0.2,
    },
    {
      id: 'beach',
      say: "It can't be the distance, because right now, Australia is at the beach!",
      show: "Australia's at\nthe *beach*",
      hold: 0.7,
    },
    { id: 'three', say: "And we're only three percent closer than in July.", show: 'Only *3%*\ncloser', hold: 0.5 },
    {
      id: 'lean',
      say: "The real reason is that Earth is tilted. In January, the north leans away from the Sun. That's called axial tilt.",
      name: ['axial tilt', 0.74],
      show: 'Look which\nway we *lean*',
      hold: 0.4,
    },
    {
      id: 'july',
      back: DAY,
      say: 'In July, the noon sun is high. Its light lands in one small, hot patch.',
      show: 'July:\n*high* sun',
      hold: 0.2,
    },
    {
      id: 'jan',
      back: DAY,
      say: 'Now watch January. The sun is low, so the same light gets spread out thin!',
      show: 'January: *same light*,\nspread thin',
      hold: 2,
    },
    {
      id: 'straight',
      say: "So forget about distance, and check your shadow at noon. If it's long, your sunlight is spread thin.",
      show: 'Long noon shadow?\n*Thin* sunlight',
      from: { day: -180 },
      to: { day: 0 },
      hold: 0.6,
    },
    {
      id: 'loop',
      say: 'So when your friend asks,',
      show: 'So when your\nfriend *asks...*',
      from: { day: 0 },
      hold: 0.2,
    },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len;
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'beach') {
      const k = ease((T - 1.5) / 1.1),
        g = pop(T / 0.4);
      fx.inside(WINDOW, () => {
        for (let i = 0; i < 26; i++)
          flake(fx, 30 + 480 * rnd(i, 64), 240 + 190 * ((rnd(i, 65) + T * 0.3) % 1), (3 + 4 * rnd(i, 66)) * (1 - k));
      });
      if (k > 0.5) sun(fx, 92, 316, 28 * pop(k * 2 - 1), t);
      fx.group(`transform="translate(${270 * (1 - g)} ${474 * (1 - g)}) scale(${g.toFixed(3)})"`, () =>
        ends(fx, T, 180 * k + 5 * Math.sin(T * 2.4) * (1 - k)),
      );
      if (k >= 1) d.note(404, 392, 'summer!', 30, '*');
    }
    if (b.id === 'three') {
      // both rows start at the same place, 2.3 px for each million km
      const row = (y, km, name, w, cool) => {
        const x = 104,
          X = x + km * 2.3 * w;
        for (let i = 0; i < 40; i++) {
          const p = x + i * 9;
          if (p < X - 4)
            fx.line(
              [
                [p, y],
                [Math.min(X, p + 5), y],
              ],
              GOLD,
              3.4,
            );
        }
        sun(fx, x, y, 34, t);
        earth(fx, X, y, 30, t, [x, y], { cold: cool ? 0 : 1, cool: cool ? 1 : 0, lean: cool ? -LEAN : LEAN });
        /* July is seen from the other side, so that the Sun can stay on the left */ if (w >= 1)
          d.note(272, y - 24, `${km} million km`, 30, 'cream');
        d.note(272, y + 44, name, 27, 'cream');
      };
      row(368, 147, 'January', ease(T / 0.9));
      row(572, 152, 'July', ease((T - 0.7) / 0.9), true);
      const k = ease((T - 1.8) / 0.4);
      if (k > 0) {
        const a = 104 + 147 * 2.3,
          c = 104 + 152 * 2.3;
        for (const x of [a, c])
          for (let y = 410; y < 410 + 120 * k; y += 12)
            fx.line(
              [
                [x, y],
                [x, y + 7],
              ],
              '#ff8f7f',
              3,
            );
      }
    }
    if (b.id === 'lean') {
      const x = 318,
        y = 500,
        r = 116,
        k = ease((T - 0.9) / 0.8),
        a = LEAN * k + (T > 1.7 ? 3 * Math.sin((T - 1.7) * 9) * Math.exp(-(T - 1.7) * 3) : 0);
      fx.inside(WINDOW, () => {
        for (let j = 0; j < 7; j++)
          for (let i = 0; i < 3; i++) {
            const q = (i / 3 + t * 0.55 + rnd(j, 90)) % 1,
              Y = 404 + j * 32,
              edge = x - Math.sqrt(Math.max(0, r * r - (Y - y) ** 2)) - 10,
              X = lerp(24, edge, q);
            fx.line(
              [
                [X, Y],
                [Math.min(edge, X + 26), Y],
              ],
              GOLD,
              4.6,
            );
          }
      });
      d.note(94, 384, 'sunlight', 28, 'cream');
      turned(fx, a, x, y, () => {
        for (const [p, q] of [
          [-r * 0.8, -r * 1.42],
          [r * 0.8, r * 1.34],
        ])
          fx.line(
            [
              [x, y + p],
              [x, y + q],
            ],
            INK,
            10,
          ).line(
            [
              [x, y + p],
              [x, y + q],
            ],
            CREAM,
            5,
          );
      });
      for (let i = 0; i < 9; i += 2)
        fx.line(
          [
            [x, y - r * (1 + i * 0.05)],
            [x, y - r * (1.03 + i * 0.05)],
          ],
          '#a9c1ea',
          2.4,
        );
      fx.globe(x, y, r, 95 + t * 14, { lean: a, sun: 180 });
      turned(fx, a, x, y, () => hat(fx, x, y - r * 0.92, 66, ease((T - 1.9) / 0.3)));
      if (T > 2) d.note(446, 394, 'away', 32, '*');
    }
    if (b.id === 'july') field(fx, d, 0, T, T > 1.6 ? 1 : 0);
    if (b.id === 'jan') {
      const k = ease((T - 0.3) / 2.3);
      field(fx, d, k, T + 5);
    }
    if (b.id === 'straight' || b.id === 'loop') {
      // around once with the lean never changing, then in close, back to the first picture
      const g = b.id === 'loop' ? ease(u / 0.8) : 0,
        p = ORBIT(v.day),
        s = [lerp(270, SUN[0], g), lerp(470, SUN[1], g)],
        e = [lerp(p[0], US[0], g), lerp(p[1], US[1], g)],
        back = Math.sin(v.day * rad) > 0,
        near = Math.cos(v.day * rad),
        tt = b.id === 'loop' ? T - b.len : T;
      if (g >= 1) return hook(fx, tt);
      fx.fade(1 - g, () => {
        for (let i = 0; i < 60; i += 2) fx.line([ORBIT(i * 6), ORBIT(i * 6 + 6)], '#a9c1ea', 2.2);
      });
      if (g > 0) fx.inside(WINDOW, () => cold(fx, tt, g));
      sun(fx, ...s, lerp(66, 88, g), tt);
      earth(fx, ...e, lerp(50, 72, g), t, s, { cold: ease(near * 2 - 0.6), cool: near < -0.55 ? 1 : 0 });
      if (b.id === 'straight') {
        d.note(96, 612, 'July', 28, 'cream');
        d.note(444, 612, 'January', 28, 'cream');
      }
    }
  },
};
