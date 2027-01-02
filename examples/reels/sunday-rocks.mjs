// The Quadrantids, riding along with one pebble. `fly` is how far we have travelled through the trail; whole numbers look the same, so the loop joins.
// Each scene is a painting on the page. The rocks and the fire are bigger than their painting and break out of it.
import { CREAM, INK, lerp, clamp, ease, pop, rnd, noise } from '../../engine/fx.mjs';
import { WINDOW } from '../../engine/back.mjs';
const ROCK = '#e8705f',
  PALE = '#b9b0bd';
/** Rocks coming at us through space, ours among them, with Earth ahead: far ones pass behind it, near ones fly out of the picture. */
const space = (fx, fly, t) => {
  let earth = false;
  const deep = i => ((((rnd(i, 3) - fly * 2) % 1) + 1) % 1) * 9 + 0.5,
    globe = () => {
      earth = true;
      fx.shine(270, 476, 146, '#8cc4ef', t, { n: 40, long: 0.09, width: 2 }).globe(270, 476, 132, 72 + t * 4);
    },
    one = (i, z) => {
      const q = rnd(i, 1) * 6.2832,
        R = 1.1 + 2.6 * rnd(i, 2),
        x = 270 + (Math.cos(q) * R * 270) / z,
        y = 476 + (Math.sin(q) * R * 300) / z,
        r = Math.min(76, (20 + 34 * rnd(i, 5)) / z) * clamp((9.5 - z) / 1.5);
      if (x < -80 || x > 620 || y < 236 - r * 0.2 || y > 1040 || r < 1.5) return;
      if (z < 3.4)
        for (const k of [-0.5, 0, 0.5]) {
          const o = [-Math.sin(q) * r * k, Math.cos(q) * r * k],
            l = 26 / z;
          fx.line(
            [
              [x + o[0] - Math.cos(q) * r * 1.3, y + o[1] - Math.sin(q) * r * 1.3],
              [x + o[0] - Math.cos(q) * (r * 1.3 + l * 2), y + o[1] - Math.sin(q) * (r * 1.3 + l * 2)],
            ],
            CREAM,
            1.8,
          );
        }
      fx.rock(x, y, r, t, { seed: i, detail: r > 24 ? 2 : r > 9 ? 1 : 0, color: i === 11 ? ROCK : PALE });
    };
  const all = Array.from({ length: 70 }, (_, i) => [i, deep(i)]).sort((a, b) => b[1] - a[1]);
  fx.inside(WINDOW, () => {
    for (const [i, z] of all)
      if (z > 2.2) {
        if (z < 2.9 && !earth) globe();
        one(i, z);
      }
    if (!earth) globe();
  });
  for (const [i, z] of all) if (z <= 2.2) one(i, z);
};
/** Night on the ground: hills in hatching, two people, and streaks that all come from one point in the sky, as they really do. */
const FROM = [452, 262];
const night = (fx, t, big) =>
  fx.inside(WINDOW, () => {
    for (let i = 0; i < 20; i++) {
      const u = (((t - 1.4) * 0.32 + rnd(i, 20)) % 1) * 3,
        q = ((84 + 86 * rnd(i, 21)) * Math.PI) / 180,
        r = 50 + 190 * rnd(i, 22),
        l = 90 + 140 * rnd(i, 23),
        D = [Math.cos(q), Math.sin(q)];
      if (t > 1.5)
        fx.streak([FROM[0] + D[0] * r, FROM[1] + D[1] * r], [FROM[0] + D[0] * (r + l), FROM[1] + D[1] * (r + l)], u, {
          width: 2.2 + 2 * rnd(i, 25),
          long: 0.8,
          color: i % 3 ? '#ffc933' : '#8fd0f0',
        });
    }
    big?.();
    const at = (h, a, s, x) => {
        const i = (x + 20) / 14.5;
        return h + noise(i * 0.23, s) * a + noise(i * 1.1, s) * a * 0.1;
      },
      hill = (h, a, s, c) => {
        const P = Array.from({ length: 60 }, (_, i) => [i * 10 - 20, at(h, a, s, i * 10 - 20)]);
        fx.poly([[-20, 1000], ...P, [580, 1000]], c).pen(P, INK, 2.6, s);
      };
    hill(610, 40, 5, '#4f7f8f');
    let D = '';
    for (let i = 0; i < 75; i++) {
      const x = i * 7.6 - 10,
        y = at(610, 40, 5, x),
        l = 14 + 34 * rnd(i, 70);
      D += `M${x} ${(y + 6).toFixed(1)}L${(x - l * 0.6).toFixed(1)} ${(y + 6 + l).toFixed(1)}`;
    }
    fx.put(`<path d="${D}" stroke="#1f3f4f" stroke-width="1.4" stroke-linecap="round" fill="none"/>`);
    hill(664, 26, 8, '#23313a');
    for (let i = 0; i < 40; i++) {
      const x = i * 14.2 - 10,
        y = at(664, 26, 8, x);
      fx.line(
        [
          [x, y + 2],
          [x + 3 * noise(i, 3), y - 6 - 8 * rnd(i, 71)],
        ],
        INK,
        1.8,
      );
    }
    const man = (x, h, arm, coat, s) => {
      const y = at(664, 26, 8, x) + 4,
        w = h * 0.15;
      fx.line(
        [
          [x - h * 0.08, y],
          [x - h * 0.03, y - h * 0.4],
        ],
        INK,
        h * 0.085,
      ).line(
        [
          [x + h * 0.09, y],
          [x + h * 0.03, y - h * 0.4],
        ],
        INK,
        h * 0.085,
      );
      const body = [
        [x - w, y - h * 0.34],
        [x - w * 0.72, y - h * 0.74],
        [x + w * 0.72, y - h * 0.74],
        [x + w, y - h * 0.34],
      ];
      const limb = arm
        ? [
            [x + w * 0.5, y - h * 0.68],
            [x + h * 0.36, y - h * 0.98],
          ]
        : [
            [x + w * 0.6, y - h * 0.68],
            [x + h * 0.17, y - h * 0.42],
          ];
      fx.line(limb, INK, h * 0.11)
        .line(limb, coat, h * 0.06)
        .poly(body, coat)
        .pen(body, INK, 2.2, s, 1, 0.6, true);
      for (let i = 0; i < 4; i++)
        fx.line(
          [
            [x + w * (0.1 + i * 0.22), y - h * 0.38],
            [x + w * (0.3 + i * 0.16), y - h * 0.6],
          ],
          INK,
          1.1,
          0.7,
        );
      fx.dot(x, y - h * 0.88, h * 0.115, '#ffe3c4')
        .pen(
          Array.from({ length: 14 }, (_, i) => [
            x + Math.cos((i / 14) * 6.2832) * h * 0.115,
            y - h * 0.88 + Math.sin((i / 14) * 6.2832) * h * 0.115,
          ]),
          INK,
          2,
          s,
          1,
          0.4,
          true,
        )
        .line(
          [
            [x - h * 0.1, y - h * 0.93],
            [x, y - h * 1.02],
            [x + h * 0.1, y - h * 0.93],
          ],
          coat,
          h * 0.075,
        )
        .dot(x, y - h * 1.04, h * 0.035, CREAM);
    };
    man(180, 104, true, '#e8705f', 3);
    man(248, 84, false, '#ffc933', 6);
  });
export default {
  still: true,
  back: { mood: 'space', seed: 4 },
  title: 'Sunday, Earth flies through a trail of rocks',
  source: 'https://science.nasa.gov/solar-system/meteors-meteorites/quadrantids/',
  caption:
    'Sunday night, Earth flies through a trail of rocks. Most are smaller than a pea, and you can watch them burn.\n\nThis is the Quadrantid meteor shower. The peak is around 7:25 pm Pacific on January 3 (03:25 UTC on January 4), give or take a few hours. In North America, the best look is usually before dawn on Monday. Find a dark place, look up, and give your eyes 20 minutes. A perfect sky can reach about 80 an hour, and most of us will see fewer. No danger, only a good show. Who are you waking up for this?',
  vars: { fly: 0 },
  beats: [
    {
      id: 'hook',
      say: 'This Sunday, Earth flies through a trail of rocks.',
      show: '*Sunday*, Earth flies\nthrough a trail of *rocks*',
      size: 50,
      to: { fly: 0.34 },
      steady: true,
      hold: 0.1,
    },
    {
      id: 'pea',
      say: 'Most are smaller than a pea. Follow this one.',
      show: 'This one is smaller\nthan a *pea*',
      hold: 0.3,
    },
    {
      id: 'fast',
      say: "It's doing forty-one kilometers a second! That's L.A. to New York in a minute and a half.",
      show: 'L.A. to New York\nin *96 seconds*',
      hold: 0.2,
    },
    {
      id: 'hit',
      back: { mood: 'space', seed: 4, color: '#1d2f5e' },
      say: 'And then it hits our air!',
      show: 'Then it hits\n*our air*',
      hold: 1,
    },
    {
      id: 'boil',
      back: { mood: 'paint', seed: 6, color: '#2f5f8f' },
      say: "It slams into the air so hard, the rock boils! That's the glow.",
      show: 'The rock\nstarts to *boil*',
      hold: 0.5,
    },
    {
      id: 'star',
      back: { mood: 'space', seed: 9, color: '#1f2f5c' },
      say: "A second later, it's gone. And from down here, you see this.",
      show: 'And from\ndown *here*...',
      hold: 1.4,
    },
    {
      id: 'crumb',
      back: { mood: 'space', seed: 9, color: '#1f2f5c' },
      say: 'Every streak is one tiny crumb, called a meteor. So find a dark spot, and give your eyes twenty minutes.',
      show: 'Dark spot.\n*20 minutes*',
      hold: 0.6,
    },
    {
      id: 'loop',
      say: "So when your friend asks why you're outside in the cold,",
      show: "So when your friend asks\nwhy you're *outside*...",
      from: { fly: 0.86 },
      to: { fly: 1 },
      steady: true,
      hold: 0.1,
    },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      on = Math.floor(T * 12) / 12; // on: time as the hand-drawn effects see it
    if (b.id === 'hook') space(fx, v.fly, T);
    if (b.id === 'pea') {
      // ours swings up close, next to a pea
      const g = pop(T / 0.9),
        x = lerp(330, 142, g),
        r = lerp(12, 48, g) + noise(T, 2) * 2;
      fx.inside(WINDOW, () => {
        for (let i = 0; i < 20; i++) {
          const X = ((rnd(i, 40) * 700 - T * (30 + 60 * rnd(i, 41)) + 1400) % 700) - 80;
          fx.rock(X, 260 + 430 * rnd(i, 42), 2 + 6 * rnd(i, 43), t, { seed: i, detail: 0, color: PALE });
        }
        if (g < 1) fx.globe(lerp(270, 60, g), lerp(476, 760, g), lerp(132, 40, g), 72 + t * 4);
      });
      const k =
        pop((T - 0.8) / 0.5) * (1 + 0.06 * Math.sin(Math.min(1, (T - 0.8) / 0.9) * 12) * (1 - clamp((T - 0.8) / 0.9)));
      if (k > 0) {
        fx.ball(362, 452, 120 * k, '#8ccf5e', 5);
        d.note(362, 632, 'a pea', 30, 'cream');
      }
      fx.shine(x, 452, r * 1.45, '#ffc933', t, { n: 14, long: 0.3 }).rock(x, 452, r, t, {
        seed: 11,
        detail: 2,
        color: ROCK,
        spin: 0.8,
      });
      if (T > 0.9) d.note(142, 552, 'our rock', 28, 'cream');
    }
    if (b.id === 'fast') {
      // the pace, against a trip people know: 3,940 km at 41 km/s is 96 s
      fx.inside(WINDOW, () => fx.rush(270, 420, T * 1.3, clamp(T / 0.3)));
      fx.rock(270 + noise(on * 9, 1) * 5, 420 + noise(on * 9, 2) * 5, 82, t * 2.2, {
        seed: 11,
        detail: 2,
        color: ROCK,
      });
      fx.shake = 1.6;
      const go = ease((T - 1.9) / (b.len - 2.4)),
        A = [72, 660],
        B = [452, 632],
        P = Array.from({ length: 41 }, (_, i) => {
          const w = i / 40;
          return [lerp(A[0], B[0], w), lerp(A[1], B[1], w) - 60 * Math.sin(w * Math.PI)];
        }),
        n = Math.max(1, Math.round(go * 40));
      for (let i = 0; i < 40; i += 2) fx.line([P[i], P[i + 1]], '#9fb4dd', 2.4);
      if (go > 0)
        fx.line(P.slice(0, n + 1), INK, 9)
          .line(P.slice(0, n + 1), '#ffc933', 5.5)
          .ball(...P[n], 9, '#ffc933', 2);
      for (const p of [A, B]) fx.ball(...p, 7, CREAM, 3);
      d.note(86, 694, 'L.A.', 24, 'cream');
      d.note(440, 668, 'New York', 24, 'cream');
      if (T > 1.7) d.note(258, 660, `${Math.round(go * 96)} s`, 38, '*');
    }
    if (b.id === 'hit') {
      // down through black, into the thin blue edge, and it lights
      const at = 0.95,
        w = clamp((T - at) / 1),
        p =
          T < at ? [lerp(470, 300, T / at), lerp(270, 450, T / at)] : [lerp(300, 236, pop(w)), lerp(450, 520, pop(w))],
        y = lerp(690, 600, ease(u));
      fx.inside(WINDOW, () => {
        ['#2b4f8c', '#38699f', '#4c87b8', '#69a6cc'].forEach((c, i) => {
          const top = y - 110 + i * 32;
          fx.dot(270, top + 900, 900, c);
          let D = '';
          for (let k = 0; k < 44; k++) {
            const X = k * 13 - 14 + 6 * rnd(k, i),
              Y = top + 900 - Math.sqrt(810000 - (X - 270) ** 2) + 5;
            D += `M${X.toFixed(1)} ${Y.toFixed(1)}l${(10 + 8 * rnd(k, i + 4)).toFixed(1)} ${(14 + 8 * rnd(k, i + 5)).toFixed(1)}`;
          }
          fx.put(
            `<path d="${D}" stroke="${['#4c87b8', '#69a6cc', '#8fc4e0', '#b5dcee'][i]}" stroke-width="1.5" stroke-linecap="round"/>`,
          );
        });
        fx.dot(270, y + 922, 900, '#3f8a5c').pen(
          Array.from({ length: 30 }, (_, k) => [k * 19 - 5, y + 922 - Math.sqrt(810000 - (k * 19 - 275) ** 2)]),
          INK,
          3,
          4,
        );
      });
      if (T < at) {
        for (const k of [-8, 0, 8])
          fx.line(
            [
              [p[0] + 28 + k, p[1] - 28 + k],
              [p[0] + 90 + k, p[1] - 92 + k],
            ],
            CREAM,
            2.4,
          );
        fx.rock(...p, 26, t * 2, { seed: 11, detail: 2, color: ROCK });
      } else {
        fx.fire(...p, -47, lerp(80, 340, pop(w)), lerp(14, 42, pop(w)), T);
        fx.rock(...p, 33, t * 2, { seed: 11, detail: 2, color: ROCK, heat: 0.9 * w, into: 133 });
        fx.burst(300, 450, (T - at) / 0.8, 200);
        fx.shake = Math.max(fx.shake, 2.2);
      }
    }
    if (b.id === 'boil') {
      // close up: air streams in, the front turns white, bits come off, the rock shrinks
      const r = lerp(94, 58, ease(u)),
        x = 180,
        y = 560;
      fx.shake = 2.6;
      fx.fire(x + r * 0.1, y - r * 0.1, -47, 385, r * 0.86, T * 1.15);
      fx.rock(x + noise(on * 12, 3) * 3, y + noise(on * 12, 4) * 3, r, T * 0.9, {
        seed: 11,
        detail: 2,
        color: '#b5564a',
        heat: 0.62 + 0.38 * ease(u * 1.6),
        into: 133,
      });
      for (let i = 0; i < 34; i++) {
        const w = (rnd(i, 50) + on * (1.5 + rnd(i, 51))) % 1,
          off = (rnd(i, 52) - 0.5) * 330,
          s = lerp(330, r * 1.1, Math.min(1, w * 1.5)),
          q = (133 * Math.PI) / 180,
          out = Math.max(0, w - 0.667) * 3;
        if (Math.abs(off) > r * 1.5 && out) continue;
        const X = x + Math.cos(q) * s - Math.sin(q) * off * (1 + out * 0.7) - Math.cos(q) * out * 120,
          Y = y + Math.sin(q) * s + Math.cos(q) * off * (1 + out * 0.7) - Math.sin(q) * out * 120;
        if (Y > 700 || X < 26) continue;
        fx.line(
          [
            [X, Y],
            [X + Math.cos(q) * 17 * (out ? -1 : 1), Y + Math.sin(q) * 17 * (out ? -1 : 1)],
          ],
          out ? '#ffc933' : '#cfe8f7',
          3.4,
        );
      }
      if (u > 0.12) d.note(64, 664, 'air', 32, 'cream');
    }
    if (b.id === 'star') {
      night(fx, T, () =>
        fx.streak([FROM[0] + 30, FROM[1] - 10], [70, 590], T < 0.5 ? 0 : (T - 0.5) / 1.1, {
          width: 13,
          long: 0.8,
          ink: true,
        }),
      );
      fx.burst(200, 480, (T - 1) / 0.6, 90);
    }
    if (b.id === 'crumb')
      night(fx, T + 3.2, () =>
        fx.streak([FROM[0] - 40, FROM[1] + 30], [230, 540], (T - 0.7) / 0.9, { width: 7, long: 0.7, ink: true }),
      );
    if (b.id === 'loop') {
      const g = ease((u - 0.42) / 0.4);
      if (g < 1) night(fx, T + 9);
      if (g > 0) {
        const R = 420 * g;
        /* space opens like an iris */ fx.inside(
          Array.from({ length: 40 }, (_, i) => [
            270 + Math.cos((i / 40) * 6.2832) * R * (1 + 0.03 * noise(i, 3)),
            476 + Math.sin((i / 40) * 6.2832) * R * (1 + 0.03 * noise(i, 4)),
          ]),
          () => {
            if (g < 1) fx.poly(WINDOW, '#22386b');
            space(fx, v.fly, T - b.len);
          },
        );
      }
    }
  },
};
