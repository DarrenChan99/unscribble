// Every wave here is computed, and every flat line is a real sum: the noise plus an upside-down copy of it that lands LATE seconds late.
// 50 millionths of a second is our example, not one product's figure. It is why a low hum almost vanishes and a high sound doesn't: what is left is 2 sin(pi x pitch x delay).
import { CREAM, INK, camera, circle, clamp, ease, lerp, mix, noise, pop, rnd } from '../../engine/fx.mjs';
const BLUE = '#4a9fe0',
  GOLD = '#ffc233',
  RED = '#e8503f',
  TAU = Math.PI * 2,
  SKIN = '#ffdcb8',
  LATE = 50e-6;
/** The hum of an engine: a low note and two higher ones. [how loud, waves per unit across, waves per unit in depth, pitch in Hz, start] */
const HUM = [
    [0.5, 0.4, 0.07, 100, 0],
    [0.27, 0.7, -0.16, 170, 1.1],
    [0.15, 1.02, 0.24, 250, 2.3],
  ],
  SLOW = 0.0042; // 100 Hz is shown at .42 waves a second
/** Air pressure at a place and time, both as drawn. late: real seconds of delay. */
const noiseAt = (x, y, t, late = 0) =>
  HUM.reduce((s, [a, kx, ky, hz, p]) => s + a * Math.sin(TAU * (kx * x + ky * y - hz * (SLOW * t - late)) + p), 0);
export const left = hz => 2 * Math.abs(Math.sin(Math.PI * hz * LATE));

const row = (x0, x1, fn, n = 70) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = lerp(x0, x1, i / n);
    return [x, fn(x)];
  });
/** A wave as a pen draws it: ink edge, color, and upright strokes from the middle line. */
const wave = (fx, P, y, color, { width = 7, strokes = true, seed = 1, base = true } = {}) => {
  if (base)
    for (let x = P[0][0]; x < P.at(-1)[0]; x += 14)
      fx.line(
        [
          [x, y],
          [Math.min(P.at(-1)[0], x + 7), y],
        ],
        '#9a948a',
        1.8,
      );
  if (strokes)
    for (let i = 1; i < P.length - 1; i += 2)
      if (Math.abs(P[i][1] - y) > 4)
        fx.line(
          [
            [P[i][0], y],
            [P[i][0], lerp(y, P[i][1], 0.93)],
          ],
          mix(color, CREAM, 0.35),
          2.2,
        );
  fx.line(P, INK, width + 4.5).line(P, color, width);
};

// ---- first and last picture: noise from both sides, a happy head in between
const H = [270, 474];
/** cut: leave the left cup off and show that ear, for the picture where the cup is cut open. */
const head = (fx, { cut = false } = {}) => {
  const [x, y] = H,
    box = (l, t, r, b, c, s) => {
      const P = [
        [l + 8, t],
        [r - 8, t],
        [r, t + 9],
        [r, b - 9],
        [r - 8, b],
        [l + 8, b],
        [l, b - 9],
        [l, t + 9],
      ];
      fx.poly(P, c).pen(P, INK, 3, s, 1, 0.5, true);
    };
  const neck = [
      [x - 26, y + 60],
      [x + 26, y + 60],
      [x + 30, y + 112],
      [x - 30, y + 112],
    ],
    body = [
      [x - 96, y + 172],
      [x - 86, y + 130],
      [x - 40, y + 104],
      [x, y + 116],
      [x + 40, y + 104],
      [x + 86, y + 130],
      [x + 96, y + 172],
    ];
  fx.poly(neck, SKIN).pen(neck, INK, 3, 3, 1, 0.5, true).poly(body, '#7cc06c').pen(body, INK, 3, 4, 1, 0.5, true);
  const face = circle(x, y, 74, 30).map(p => [x + (p[0] - x) * 0.92, p[1] + (p[1] > y ? (p[1] - y) * 0.12 : 0)]);
  fx.poly(face, SKIN).pen(face, INK, 3.2, 5, 1, 0.6, true);
  const hair = [
    ...Array.from({ length: 13 }, (_, i) => {
      const a = Math.PI * (1.02 + (i / 12) * 0.96);
      return [x + Math.cos(a) * 75, y + Math.sin(a) * 84];
    }),
    [x + 52, y - 30],
    [x + 26, y - 44],
    [x + 6, y - 32],
    [x - 22, y - 46],
    [x - 50, y - 28],
  ];
  fx.poly(hair, '#6b4a36').pen(hair, INK, 3, 6, 1, 0.5, true);
  const arc = (cx, cy, r, a, b, k = 1) =>
    Array.from({ length: 9 }, (_, i) => {
      const w = (lerp(a, b, i / 8) * Math.PI) / 180;
      return [cx + Math.cos(w) * r, cy + Math.sin(w) * r * k];
    });
  for (const s of [-1, 1]) fx.line(arc(x + s * 25, y - 2, 11, 15, 165), INK, 4).dot(x + s * 38, y + 24, 9, '#ffb3a0');
  fx.line(arc(x, y + 24, 20, 20, 160, 0.8), INK, 4);
  const band = arc(x, y - 14, 88, 180, 360, 0.98);
  fx.line(band, INK, 19).line(band, '#4b5468', 13);
  if (cut) {
    const e = circle(x - 71, y + 4, 13, 14).map(p => [p[0], y + 4 + (p[1] - y - 4) * 1.6]);
    fx.poly(e, SKIN)
      .pen(e, INK, 3, 9, 1, 0.4, true)
      .line(arc(x - 69, y + 4, 6, 110, 260, 1.7), INK, 2.2);
  }
  for (const s of cut ? [1] : [-1, 1]) {
    const c = x + s * 84;
    box(c - 17, y - 42, c + 17, y + 42, '#4b5468', 8 + s);
    box(c - s * 17 - 9, y - 35, c - s * 17 + 9, y + 35, '#6f7a92', 11 + s);
  }
};
const hook = (fx, q) => {
  const amp = 100,
    y = H[1];
  for (const s of [-1, 1]) {
    const P = row(26, 166, x => y - amp * noiseAt(x / 74, 0, q * 2.6) * ease((x - 10) / 60), 60).map(([x, v]) => [
      s < 0 ? x : 540 - x,
      v,
    ]);
    wave(fx, s < 0 ? P : P.reverse(), y, BLUE, { width: 8, base: false });
  }
  head(fx);
};

// ---- the air itself. Bits of air only rock back and forth; the bunching is what travels
const push = (x, t) => HUM.reduce((s, [a, k, , hz, p]) => s + (a / k) * Math.cos(TAU * (k * x - hz * SLOW * t) + p), 0);
const air = (fx, t, a = 1) => {
  const S = 66,
    y0 = 262,
    y1 = 430;
  for (let i = 0; i < 620; i++) {
    const x0 = -20 + 580 * ((i * 0.61803) % 1),
      y = lerp(y0, y1, (i * 0.7548777 + 0.13) % 1),
      x = x0 + 9.5 * push(x0 / S, t);
    if (x < 30 || x > 510 || Math.hypot(x - 270, y - 346) < 16) continue;
    fx.dot(x, y, 3.5, INK, a).dot(x, y, 2.3, '#8cc8f2', a);
  }
};
const SPY = 270; // the one bit of air to follow

const T2 = t => (t * 1.3) % 1;
// ---- the same head, with one side of the headphone cut open. Everything in cup() is drawn big and shrunk to fit beside the ear
const CUT = 0.72,
  L3 = 3 / CUT,
  SHRINK = `transform="translate(${(318 - 446 * CUT).toFixed(2)} ${(480 - 480 * CUT).toFixed(2)}) scale(${CUT})"`;
const cup = (fx, t, { hit = 0, a = 1 } = {}) =>
  fx.fade(a, () => {
    fx.group(`transform="translate(${398 - H[0] * 1.1} ${480 - (H[1] + 4) * 1.1}) scale(1.1)"`, () =>
      head(fx, { cut: true }),
    );
    fx.group(SHRINK, () => {
      const arc = (cx, cy, rx, ry, a, b, n = 18) =>
        Array.from({ length: n }, (_, i) => {
          const w = (lerp(a, b, i / (n - 1)) * Math.PI) / 180;
          return [cx + Math.cos(w) * rx, cy + Math.sin(w) * ry];
        });
      const out = arc(400, 480, 190, 190, 118, 242),
        inn = arc(400, 480, 164, 166, 242, 118),
        shell = [...out, ...inn];
      fx.poly(shell, '#4b5468').pen(shell, INK, L3, 6, 1, 0.4, true);
      for (let i = 1; i < 17; i++) fx.line([out[i], inn[17 - i]], '#8e98ad', 1.6); // hatched where it is cut
      for (const y of [312, 604]) {
        const P = [
          [316, y - 6],
          [398, y - 14],
          [420, y + 2],
          [420, y + 34],
          [398, y + 50],
          [316, y + 40],
        ];
        fx.poly(P, '#6f7a92').pen(P, INK, L3, y, 1, 0.5, true);
      }
      const wire = P => fx.line(P, INK, 6).line(P, '#7cc06c', 2.8);
      wire([
        [214, 480],
        [262, 480],
      ]);
      wire([
        [304, 480],
        [340, 480],
      ]);
      const cone = [
        [340, 452],
        [352, 452],
        [388, 412],
        [388, 548],
        [352, 508],
        [340, 508],
      ];
      fx.poly(cone, GOLD)
        .pen(cone, INK, L3, 9, 1, 0.4, true)
        .line(
          [
            [352, 452],
            [352, 508],
          ],
          INK,
          2.4,
        );
      for (let i = -1; i < 2; i++)
        for (const s of [-1, 1])
          fx.line(
            [
              [284 + i * 11, 480 + s * 20],
              [284 + i * 11, 480 + s * 28],
            ],
            INK,
            3,
          );
      const chip = [
        [263, 459],
        [305, 459],
        [305, 501],
        [263, 501],
      ];
      fx.poly(chip, '#4f8f49').pen(chip, INK, L3, 10, 1, 0.4, true).dot(271, 467, 3, CREAM);
      if (hit > 0) fx.shine(207, 480, 31, RED, t, { n: 12, long: 0.5, width: 3, a: hit });
      if (hit >= 1)
        for (const w of [T2(t), T2(t + 0.5)])
          fx.dot(lerp(224, 262, Math.min(1, w * 2)), 480, w < 0.5 ? 5 : 0, INK).dot(
            lerp(304, 340, clamp(w * 2 - 1)),
            480,
            w > 0.5 ? 5 : 0,
            INK,
          );
      fx.ball(207, 480, 21, RED, 4)
        .line(
          [
            [199, 474],
            [215, 474],
          ],
          INK,
          2.6,
        )
        .line(
          [
            [198, 481],
            [216, 481],
          ],
          INK,
          2.6,
        )
        .line(
          [
            [200, 488],
            [214, 488],
          ],
          INK,
          2.6,
        ); // the microphone
    });
  });

// ---- the noise as a sea: its front edge is the wave we have been following
const NXS = 40,
  NYS = 17,
  X = i => (i / NXS - 0.5) * 5.2,
  SEA = (k, at, lift = 0) =>
    camera({ at, scale: lerp(86, 73, k), yaw: lerp(0, 24, k), pitch: lerp(0, 26, k) + 12 * lift, persp: 15 }),
  TALL = 0.82;
const TONES = {
  blue: ['#2f7fc4', '#5aaae8', '#9dd0f5'],
  gold: ['#e09a00', '#ffc233', '#ffe08a'],
  calm: ['#a9d8ee', '#c4e6f4', '#dcf1f8'],
};
/** Sheets of pressure. Each: { z: how high it floats, f: height at (x, y), tone }. deep: how far back they reach. bob: put the red bit of air on the first one. */
const seas = (fx, cam, sheets, deep, ball) => {
  const items = [];
  for (const S of sheets) {
    const P = Array.from({ length: NXS + 1 }, (_, i) =>
      Array.from({ length: NYS + 1 }, (_, j) => {
        const y = (j / NYS) * 3.4 * deep,
          h = S.f(X(i), y);
        return [...cam([X(i), y - 1.7 * deep, S.z + h * TALL]), h, S.z + h * TALL];
      }),
    );
    for (let i = 0; i < NXS; i++)
      for (let j = 0; j < NYS; j++) {
        const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]],
          h = (q[0][4] + q[2][4]) / 2;
        items.push([
          j * -100 + (q[0][5] + q[2][5]) / 2,
          () =>
            fx.poly(
              q,
              TONES[S.tone][h > 0.22 ? 2 : h > -0.22 ? 1 : 0],
              `stroke="${TONES[S.tone][h > 0.22 ? 2 : h > -0.22 ? 1 : 0]}" stroke-width=".7"`,
            ),
        ]);
      }
    for (let j = 0; j <= NYS; j++)
      for (let i = 0; j && i < NXS; i += 4) {
        const L = Array.from({ length: 5 }, (_, k) => P[i + k][j]);
        items.push([j * -100 + 0.02 + L.reduce((s, p) => s + p[5], 0) / 5, () => fx.line(L, INK, 1.5)]);
      }
    const front = P.map(p => p[0]);
    items.push([20, () => fx.line(front, INK, 9)], [21, () => fx.line(front, S.edge || TONES[S.tone][1], 5)]);
  }
  if (ball)
    items.push([
      1e4,
      () => {
        const p = cam(ball);
        fx.ball(p[0], p[1] - 12, 14, RED, 4);
      },
    ]);
  items.sort((a, b) => a[0] - b[0]).forEach(i => i[1]());
};
const BALL = 3.4 * 0.42;
/** The two sounds that are still there, along the front edge of the flat sheet. */
const both = (fx, cam, t, a) =>
  fx.fade(a, () => {
    for (const [c, f] of [
      ['#e09a00', x => -noiseAt(x, 0, t, LATE)],
      [BLUE, x => noiseAt(x, 0, t)],
    ])
      for (let i = 0; i < 80; i += 2)
        fx.line(
          [0, 0.7, 1.4].map(k => {
            const x = ((i + k) / 80 - 0.5) * 5.2;
            return cam([x, -1.7, f(x) * TALL]);
          }),
          c,
          4.4,
        );
  });
const sum =
  (t, g = 1) =>
  (x, y) =>
    noiseAt(x, y, t) - g * noiseAt(x, y, t, LATE);

export default {
  still: true,
  title: 'How do headphones make silence out of sound?',
  source: 'https://en.wikipedia.org/wiki/Active_noise_control',
  caption:
    "Noise-cancelling headphones don't only block noise. They play more of it, upside down.\n\nA microphone hears the sound, a chip flips it, and the speaker plays the flipped copy so both reach your ear together. Where one squeezes the air, the other stretches it, and they nearly cancel. That is called destructive interference. The waves here are really added up, with the copy landing 50 millionths of a second late (our example number). At that delay about 6% of a 200 Hz hum is left, but 62% of a 2,000 Hz sound. It is never perfect silence, and the padding does a lot of the work on high sounds.\n\nWhere do you use yours the most?",
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How do headphones make silence out of sound?',
      show: '*Silence,* made\nout of sound?',
      size: 52,
      hold: 0.15,
    },
    {
      id: 'air',
      say: 'Sound is just air getting squeezed and stretched, over and over.',
      show: 'Squeeze.\n*Stretch.*',
      hold: 0.5,
    },
    {
      id: 'mic',
      say: 'A tiny microphone on the outside hears the noise first.',
      show: 'The mic hears\nit *first*',
      hold: 0.3,
    },
    { id: 'flip', say: 'A chip flips it over. Every push becomes a pull.', show: '*Flip* it', hold: 0.6 },
    {
      id: 'play',
      say: 'Then the speaker plays that copy, right on top of the noise.',
      show: 'Now play\n*both*',
      hold: 0.2,
    },
    { id: 'calm', say: 'Push meets pull, and the air barely moves.', show: 'Push + pull\n= *quiet*', hold: 2 },
    {
      id: 'name',
      say: "That's called destructive interference.",
      name: ['destructive interference', 0.4],
      show: 'They *cancel*\neach other',
      hold: 0.5,
    },
    {
      id: 'high',
      say: 'A low hum cancels well. High sounds slip through, partly because the copy lands a touch late.',
      show: 'High sounds\n*slip* through',
      hold: 0.7,
    },
    { id: 'two', say: 'So the quiet you hear is really two sounds.', show: 'Quiet is\n*two sounds*', hold: 0.5 },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      line = (y, g = 1, w = 1) => row(46, 494, x => y - 86 * TALL * g * noiseAt((x - 270) / 86, 0, t), 90);
    if (b.id === 'hook') hook(fx, T);
    if (b.id === 'air') {
      const k = ease(T / 0.4),
        S = 66,
        now = T * 1.5;
      fx.fade(1 - k, () => hook(fx, 2.6 + T));
      fx.fade(k, () => {
        air(fx, now);
        const x = SPY + 9.5 * push(SPY / S, now);
        fx.ball(x, 346, 11, RED, 4);
        const g = clamp((T - 0.7) / 0.9),
          P = row(30, 510, x => 585 - 68 * noiseAt(x / S, 0, now), 90).slice(0, Math.max(2, Math.ceil(91 * g)));
        if (g > 0) wave(fx, P, 585, BLUE);
      });
      if (T > 1.2) d.note(118, 500, 'squeezed', 25 * pop((T - 1.2) / 0.25));
      if (T > 1.9) d.note(424, 688, 'stretched', 25 * pop((T - 1.9) / 0.25));
    }
    if (b.id === 'mic') {
      const k = ease(T / 0.45);
      fx.fade(1 - k, () => {
        air(fx, T * 1.5 + 5);
      });
      const y = lerp(585, 480, k),
        end = lerp(510, 128, k),
        hit = clamp((T - 0.8) / 0.3);
      wave(
        fx,
        row(
          30,
          end,
          x => y - lerp(68, 58, k) * noiseAt(x / 62, 0, T * 2.2) * lerp(1, clamp((140 - x) / 30, 0.35, 1), k),
          60,
        ),
        y,
        BLUE,
      );
      cup(fx, T, { a: k, hit });
      if (T > 1.1) d.note(108, 624, 'microphone', 27 * pop((T - 1.1) / 0.25));
      if (T > 1.1)
        fx.pen(
          [
            [118, 596],
            [134, 556],
            [145, 508],
          ],
          INK,
          2.6,
          3,
        );
    }
    if (b.id === 'flip') {
      const k = ease(T / 0.5),
        g = ease((T - 0.7) / 0.5),
        f = ease((T - 1.3) / 0.8),
        y = lerp(480, 368, k),
        Y = lerp(y, 584, g);
      fx.fade(1 - k, () => cup(fx, T));
      const G = line(Y, lerp(1, -1, f)),
        B = line(y);
      if (f >= 1) {
        let hi = 20,
          lo = 20;
        for (let i = 14; i < 78; i++) {
          if (B[i][1] < B[hi][1]) hi = i;
          if (B[i][1] > B[lo][1]) lo = i;
        }
        for (const i of [hi, lo])
          for (let q = B[i][1] + 10; q < G[i][1] - 8; q += 13)
            fx.line(
              [
                [B[i][0], q],
                [B[i][0], q + 6],
              ],
              RED,
              3,
            );
      }
      if (g > 0) wave(fx, G, Y, GOLD);
      wave(fx, B, y, BLUE);
      if (f >= 1) d.note(270, 694, 'the same wave, upside down', 26);
    }
    if (b.id === 'play') {
      const k = ease((T - 0.2) / 1.5),
        gap = lerp(108 / 86, 0.98, k),
        cam = SEA(k, [270, 476]);
      seas(
        fx,
        cam,
        [
          { z: -gap, f: (x, y) => -noiseAt(x, y, t, LATE), tone: 'gold' },
          { z: gap, f: (x, y) => noiseAt(x, y, t), tone: 'blue' },
        ],
        Math.max(0.02, k),
        k > 0.6 ? [0, BALL - 1.7, gap + TALL * noiseAt(0, BALL, t)] : null,
      );
    }
    if (b.id === 'calm' || b.id === 'name') {
      const calm = b.id === 'calm',
        m = calm ? ease((T - 0.1) / 1.2) : 1,
        g = calm ? ease((T - 1.2) / 0.8) : 1,
        gap = 0.98 * (1 - m),
        cam = SEA(1, [270, calm ? 476 : 484], calm ? ease((T - 1) / 1.6) : 1),
        F = sum(t, g),
        z = F(0, BALL);
      if (g >= 1) {
        seas(fx, cam, [{ z: 0, f: F, tone: 'calm', edge: '#ffffff' }], 1, [0, BALL - 1.7, TALL * z]);
        both(fx, cam, t, calm ? ease((T - 2.1) / 0.5) : 1);
        const p = cam([0, BALL - 1.7, TALL * z]);
        if (calm) fx.shine(p[0], p[1] - 12, 24, RED, T, { n: 12, long: 0.4, width: 2.6 });
      } else
        seas(
          fx,
          cam,
          [
            { z: -gap, f: (x, y) => lerp(-noiseAt(x, y, t, LATE), F(x, y), g), tone: 'gold' },
            { z: gap, f: (x, y) => lerp(noiseAt(x, y, t), F(x, y), g), tone: 'blue' },
          ],
          1,
          [0, BALL - 1.7, gap + TALL * lerp(noiseAt(0, BALL, t), z, g)],
        );
    }
    if (b.id === 'high') {
      // both rows show the same 5 thousandths of a second, and the same delay
      const panel = (y, hz, name, from, amp = 38) => {
        const base = y + 124,
          k = ease((T - from) / 0.5),
          s = ease((T - from - 0.8) / 0.7);
        if (k <= 0) return;
        fx.fade(k, () => {
          const at = x => ((x - 40) / 460) * 0.005,
            P = f => row(40, 500, f, 240);
          const A = P(x => y - amp * Math.sin(TAU * hz * at(x))),
            C = P(x => y + amp * Math.sin(TAU * hz * (at(x) - LATE)));
          fx.line(A, INK, 7.5).line(A, BLUE, 4.6).line(C, INK, 7.5).line(C, GOLD, 4.6);
          const Z = P(x => base - amp * s * (Math.sin(TAU * hz * at(x)) - Math.sin(TAU * hz * (at(x) - LATE))));
          if (s > 0) fx.line(Z, INK, 7.5).line(Z, RED, 4);
        });
        d.note(270, y - amp - 14, name, 26 * Math.min(1, k * 1.2));
        if (s > 0.5) d.note(270, base - (hz > 1000 ? 42 : 18), `${Math.round(left(hz) * 100)}% left`, 27, '*');
      };
      fx.fade(1 - ease(T / 0.35), () =>
        seas(fx, SEA(1, [270, 484], 1), [{ z: 0, f: sum(t), tone: 'calm', edge: '#ffffff' }], 1),
      );
      panel(320, 200, 'low hum', 0.2);
      panel(549, 2000, 'high sound', 1.9);
    }
    if (b.id === 'two') {
      const k = ease(T / 0.4),
        s = ease((T - 0.9) / 1.1),
        g = 1 - ease((T - 0.7) / 0.6),
        gap = 1.02 * s,
        cam = SEA(1, [270, 476], 1 - s),
        F = sum(t);
      fx.fade(k, () => {
        if (g >= 1) seas(fx, cam, [{ z: 0, f: F, tone: 'calm', edge: '#ffffff' }], 1);
        else
          seas(
            fx,
            cam,
            [
              { z: -gap, f: (x, y) => lerp(-noiseAt(x, y, t, LATE), F(x, y), g), tone: 'gold' },
              { z: gap, f: (x, y) => lerp(noiseAt(x, y, t), F(x, y), g), tone: 'blue' },
            ],
            1,
          );
      });
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.5);
      fx.fade(1 - k, () =>
        seas(
          fx,
          SEA(1, [270, 476]),
          [
            { z: -1.02, f: (x, y) => -noiseAt(x, y, t, LATE), tone: 'gold' },
            { z: 1.02, f: (x, y) => noiseAt(x, y, t), tone: 'blue' },
          ],
          1,
        ),
      );
      fx.fade(k, () => hook(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts')) {
  const rms = f => Math.sqrt(Array.from({ length: 4000 }, (_, i) => f(i / 400) ** 2).reduce((a, b) => a + b) / 4000);
  console.log(
    'left of the hum:',
    ((100 * rms(x => sum(1)(x, 0))) / rms(x => noiseAt(x, 0, 1))).toFixed(1) + '%',
    '| 200 Hz',
    (left(200) * 100).toFixed(1),
    '| 2000 Hz',
    (left(2000) * 100).toFixed(1),
  );
}
