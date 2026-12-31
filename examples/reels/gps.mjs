// A real GPS fix. Four satellites at their real height (20,200 km), a phone whose clock is wrong, and the four measurements that phone would make.
// solve() gets only those four numbers and finds the place AND the clock error, with Newton's method, as a receiver does. Every ring on the globe is where one satellite's sphere really cuts the ground. The wide pictures are to scale.
import { CREAM, INK, circle, clamp, ease, lerp, mix, noise, pop } from '../../engine/fx.mjs';
import { measure } from '../../engine/kit.mjs';
const R = Math.PI / 180,
  EARTH = 6371,
  HIGH = (EARTH + 20200) / EARTH,
  LIGHT = 299792.458 /* km a second */,
  GOLD = '#ffc933',
  RED = '#e8503f',
  BLUE = '#4a9fe0';
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  unit = a => {
    const l = Math.hypot(...a);
    return a.map(v => v / l);
  },
  far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])),
  size = (a, k) => a.map(v => v * k);
const place = (lon, lat) => [
  Math.cos(lat * R) * Math.sin(lon * R),
  Math.sin(lat * R),
  Math.cos(lat * R) * Math.cos(lon * R),
];
export const YOU = place(-98, 36),
  WRONG = 0.003; // our example phone: its clock is 3 thousandths of a second fast
/** Where the satellites are, in Earth radii. s moves them along their orbits, in degrees. */
const SPOTS = [
    [-112, 58, 60],
    [-48, 34, 140],
    [-66, -8, 20],
    [-140, 2, 160],
  ],
  SATS = (s = 0) =>
    SPOTS.map(([lo, la, way]) => {
      const u = place(lo, la),
        east = unit(cross([0, 1, 0], u)),
        north = cross(u, east),
        go = east.map((v, i) => v * Math.cos(way * R) + north[i] * Math.sin(way * R));
      return u.map((v, i) => (v * Math.cos(s * R) + go[i] * Math.sin(s * R)) * HIGH);
    });
const SAT = SATS(),
  REAL = SAT.map(s => far(s, YOU) * EARTH),
  HEARD = REAL.map(d => d + WRONG * LIGHT); // what the phone measures: the real distance, plus what its clock adds
/** Four distances in, place and clock error out. Starts knowing nothing, from the middle of the Earth. */
export const solve = (sats, heard) => {
  let x = [0, 0, 0, 0],
    steps = 0;
  for (; steps < 20; steps++) {
    const A = sats.map((s, i) => {
      const S = size(s, EARTH),
        d = far(S, x.slice(0, 3));
      return [...[0, 1, 2].map(k => (x[k] - S[k]) / d), 1, heard[i] - d - x[3]];
    });
    for (let c = 0; c < 4; c++) {
      let p = c;
      for (let r = c; r < 4; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
      [A[c], A[p]] = [A[p], A[c]];
      for (let r = 0; r < 4; r++)
        if (r !== c) {
          const f = A[r][c] / A[c][c];
          for (let k = c; k < 5; k++) A[r][k] -= f * A[c][k];
        }
    }
    const dx = A.map((r, i) => r[4] / r[i]);
    x = x.map((v, i) => v + dx[i]);
    if (Math.hypot(...dx) < 1e-6) break;
  }
  return { at: x.slice(0, 3), clock: x[3] / LIGHT, steps };
};
export const FIX = solve(SAT, HEARD),
  PIN = size(FIX.at, 1 / EARTH);

// ---- looking at it: the same turn and tilt as fx.globe
const view = (o, r, spin) => {
  const c = Math.cos(0.35),
    s = Math.sin(0.35),
    cs = Math.cos(spin * R),
    ss = Math.sin(spin * R);
  return ([x, y, z]) => {
    const X = x * cs + z * ss,
      Z = z * cs - x * ss;
    return [o[0] + X * r, o[1] - (y * c - Z * s) * r, y * s + Z * c];
  };
};
/** How far around the globe from the point under the satellite you can be, if it is this many km away. */
const reach = km => Math.acos(clamp((1 + HIGH ** 2 - (km / EARTH) ** 2) / (2 * HIGH), -1, 1));
const ringAt = (sat, km) => {
  const u = unit(sat),
    a = unit(cross(u, [0.3, 1, 0.2])),
    b = cross(u, a),
    w = reach(km);
  return q => u.map((v, i) => v * Math.cos(w) + (a[i] * Math.cos(q) + b[i] * Math.sin(q)) * Math.sin(w));
};
/** The ring on the near side of the globe. upto: how much of it is drawn. */
const ring = (fx, cam, sat, km, { color = GOLD, upto = 1, width = 4.6 } = {}) => {
  const at = ringAt(sat, km),
    runs = [[]];
  for (let i = 0; i <= 120 * upto; i++) {
    const p = cam(at((i / 120) * Math.PI * 2));
    if (p[2] > 0) runs.at(-1).push(p);
    else if (runs.at(-1).length) runs.push([]);
  }
  for (const P of runs) if (P.length > 1) fx.line(P, INK, width + 4.4);
  for (const P of runs) if (P.length > 1) fx.line(P, color, width);
};
/** The place that lies inside every ring: where the phone could still be. */
const gap = (cam, kms) => {
  const east = unit(cross([0, 1, 0], YOU)),
    north = cross(YOU, east),
    inAll = p => kms.every((km, i) => Math.acos(clamp(dot3(unit(SAT[i]), p), -1, 1)) <= reach(km));
  return Array.from({ length: 72 }, (_, i) => {
    const q = (i / 72) * Math.PI * 2,
      at = w => YOU.map((v, k) => v * Math.cos(w) + (east[k] * Math.cos(q) + north[k] * Math.sin(q)) * Math.sin(w));
    let a = 0,
      b = 1.2;
    for (let k = 0; k < 22; k++) {
      const m = (a + b) / 2;
      if (inAll(at(m))) a = m;
      else b = m;
    }
    return cam(at(a));
  });
};

const pin = (fx, x, y, k = 1) => {
  fx.line(
    [
      [x, y],
      [x, y - 25 * k],
    ],
    INK,
    6 * k,
  )
    .line(
      [
        [x, y],
        [x, y - 25 * k],
      ],
      '#d8dce2',
      2.6 * k,
    )
    .ball(x, y - 33 * k, 12 * k, RED, 7);
};
/** A satellite, tipped by lean degrees. */
const craft = (fx, x, y, k, lean = 0) =>
  fx.group(`transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${lean.toFixed(1)}) scale(${k})"`, () => {
    const box = (l, t, r, b, c) =>
      fx.poly(
        [
          [l, t],
          [r, t + 1],
          [r - 1, b],
          [l + 1, b - 1],
        ],
        c,
        `stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"`,
      );
    fx.line(
      [
        [-34, 0],
        [34, 0],
      ],
      INK,
      5,
    );
    for (const s of [-1, 1]) {
      const l = s < 0 ? -66 : 22;
      box(l, -13, l + 44, 13, BLUE, 3 + s);
      for (const q of [1, 2])
        fx.line(
          [
            [l + q * 14.7, -12],
            [l + q * 14.7, 12],
          ],
          INK,
          1.6,
        );
      fx.line(
        [
          [l + 1, 0],
          [l + 43, 0],
        ],
        INK,
        1.6,
      );
    }
    box(-15, -20, 15, 20, GOLD, 8);
    fx.line(
      [
        [0, 20],
        [0, 27],
      ],
      INK,
      4,
    );
    const D = [
      [-12, 35],
      [-8, 28],
      [8, 28],
      [12, 35],
    ];
    fx.poly(D, '#e9e2d2').pen(D, INK, 2.4, 9, 1, 0.4, true);
  });
/** Its shout: short curved marks running from one point to another. */
const shout = (fx, a, b, t, { n = 4, open = 0.2, color = '#f0a020', from = 0, to = 1, width = 3.4 } = {}) => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    q = Math.atan2(b[1] - a[1], b[0] - a[0]);
  for (let i = 0; i < n; i++) {
    const u = lerp(from, to, (((i / n + t) % 1) + 1) % 1),
      r = u * l,
      k = Math.min(1, (u - from) * 8, (to - u) * 8),
      w = Math.min(open, 34 / Math.max(r, 1));
    if (k > 0.05)
      fx.line(
        Array.from({ length: 9 }, (_, j) => {
          const g = q + (j / 4 - 1) * w;
          return [a[0] + Math.cos(g) * r, a[1] + Math.sin(g) * r];
        }),
        color,
        width * k,
      );
  }
};
const O = [270, 474],
  NEAR = 57,
  SPIN = 98,
  WIDE = 190,
  MID = [270, 500]; // NEAR and the orbits are to scale
const system = (fx, t, { shoutOn = true } = {}) => {
  const cam = view(O, NEAR, SPIN + 6 * Math.sin(t * 0.7)),
    S = SATS(t * 7).map(cam),
    p = cam(YOU);
  for (const [i, [lo, la]] of SPOTS.entries()) {
    const L = [];
    for (let s = -34; s <= -10; s += 4) L.push(cam(SATS(t * 7 + s)[i]));
    /* where it just was */ for (let k = 0; k < L.length - 1; k += 2)
      if (L[k][2] > 0 || Math.hypot(L[k][0] - O[0], L[k][1] - O[1]) > NEAR) fx.line([L[k], L[k + 1]], '#9fb0c4', 2.4);
  }
  fx.globe(...O, NEAR, SPIN + 6 * Math.sin(t * 0.7));
  if (shoutOn) for (const s of S) shout(fx, s, [p[0], p[1] - 16], t * 0.55, { from: 0.16, to: 0.93 });
  pin(fx, p[0], p[1], 0.8);
  for (const s of S) craft(fx, s[0], s[1], 0.7, Math.atan2(p[1] - s[1], p[0] - s[0]) / R - 90);
};
const slip = (fx, d, x, y, t, z, mark) => {
  const w = measure(t, z) / 2 + 12,
    P = [
      [x - w, y - z * 0.95],
      [x + w, y - z * 1.02],
      [x + w + 1, y + z * 0.38],
      [x - w - 2, y + z * 0.42],
    ];
  fx.poly(P, mark ? GOLD : '#fffdf6', `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"`);
  d.note(x, y - z * 0.02, t, z);
};
/** A phone with a street map on it. k: its size, 1 is the big one. */
const STREETS = [
    [
      [-92, -96],
      [92, -128],
    ],
    [
      [-92, -28],
      [92, -60],
    ],
    [
      [-92, 46],
      [92, 14],
    ],
    [
      [-92, 118],
      [92, 86],
    ],
    [
      [-58, -168],
      [-34, 168],
    ],
    [
      [2, -168],
      [26, 168],
    ],
    [
      [62, -168],
      [84, 150],
    ],
  ],
  phone = (fx, x, y, k, { rings = 0 } = {}) =>
    fx.group(`transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k.toFixed(4)})"`, () => {
      const box = (w, h, c, W, s, r) => {
        const P = [
          [w - r, -h, -90],
          [w - r, h - r * 2, 0],
          [-w + r, h - r * 2, 90],
          [-w + r, -h, 180],
        ].flatMap(([a, b, q]) =>
          Array.from({ length: 5 }, (_, i) => {
            const g = (q + i * 22.5) * R;
            return [a + Math.cos(g) * r, b + r + Math.sin(g) * r];
          }),
        );
        fx.poly(P, c).pen(P, INK, W, s, 1, 0.5, true);
        return P;
      };
      const thick = Math.min(7, 3 / k);
      box(106, 196, '#4b5468', thick, 3, 24);
      const G = box(93, 172, '#f3ead6', thick * 0.8, 5, 9);
      fx.inside(G, () => {
        fx.poly(
          [
            [-93, -172],
            [-46, -172],
            [-40, -104],
            [-93, -96],
          ],
          '#a9d59a',
        ).poly(
          [
            [14, 22],
            [72, 12],
            [80, 86],
            [20, 96],
          ],
          '#a9d59a',
        );
        fx.line(
          [
            [-100, 150],
            [-40, 92],
            [-20, 64],
            [-50, 10],
            [-100, -10],
          ],
          '#8cc8f2',
          17,
        );
        for (const L of STREETS) fx.line(L, INK, 15);
        for (const L of STREETS) fx.line(L, '#ffffff', 10.5);
        if (rings > 0)
          for (const [q, bow] of [
            [12, 40],
            [62, -46],
            [112, 50],
            [158, 44],
          ]) {
            const m = [Math.cos(q * R), Math.sin(q * R)],
              L = Array.from({ length: 13 }, (_, i) => {
                const e = i / 6 - 1,
                  l = 215 * e * rings;
                return [4 + m[0] * l - m[1] * bow * (e * rings) ** 2, 18 + m[1] * l + m[0] * bow * (e * rings) ** 2];
              });
            fx.line(L, INK, 10).line(L, GOLD, 5.6);
          }
      });
      fx.line(
        [
          [-18, -184],
          [18, -184],
        ],
        '#aab3c5',
        4,
      );
    });
const TOP = [270, 306],
  LOW = [270, 638],
  tell = n => '12:00:00.0' + n;
const loose = (u, a = 1) => HEARD.map(h => h - FIX.clock * LIGHT * u * a); // distances with this share of the clock error taken out

export default {
  still: true,
  title: 'How does your phone know where you are?',
  source: 'https://oceanservice.noaa.gov/education/tutorial_geodesy/geo09_gps.html', // height: https://www.gps.gov/space-segment. The fourth one replaces an atomic clock: https://www.faa.gov/about/office_org/headquarters_offices/ato/service_units/techops/navservices/gnss/gps/howitworks
  caption:
    'Your phone finds you by listening to how late four clocks sound.\n\nEach satellite sends out the time. The later it arrives, the farther away that satellite is, and each distance puts you somewhere on a ring. This is a real calculation: we put four satellites at their true height of 20,200 km, gave the phone a clock that is 3 thousandths of a second wrong (our example), and it had to find both its place and its own mistake from four numbers. The real math uses whole spheres in space; the rings are where they cut the ground. Finding a place from distances is trilateration. With the clock solved too, engineers say multilateration. Buildings, bridges and trees block the signals (gps.gov), so open sky helps. Phones also get help from Wi-Fi and cell towers.\n\nWhere has GPS sent you that it really should not have?',
  vars: {},
  beats: [
    {
      id: 'hook',
      say: 'How does your phone know where you are?',
      show: 'How does your phone\nknow *where* you are?',
      size: 50,
      hold: 0.2,
    },
    { id: 'time', say: 'It listens! Satellites keep shouting the time.', show: 'They shout\nthe *time*', hold: 0.3 },
    {
      id: 'late',
      say: 'The shout arrives a bit late. Radio moves at light speed, so late means far.',
      show: 'Late\nmeans *far*',
      hold: 0.6,
    },
    { id: 'ring', say: "So you're somewhere on this ring.", show: 'Somewhere on\nthis *ring*', hold: 1.7 },
    {
      id: 'three',
      say: 'Two satellites give you two rings, and three should cross right at you.',
      show: 'Two rings.\n*Three.*',
      hold: 0.3,
    },
    {
      id: 'miss',
      say: "But they miss! Your phone's clock is cheap, and a thousandth of a second is three hundred kilometers.",
      show: 'But they\n*miss*',
      hold: 0.4,
    },
    {
      id: 'meet',
      say: 'So it hears a fourth, and shifts its clock until all four meet.',
      show: 'Fix the clock.\nThey *meet*',
      hold: 2,
    },
    {
      id: 'name',
      say: "That's trilateration. So if your pin's lost, step outside. It needs four satellites.",
      name: ['trilateration', 0.12],
      show: 'Lost? Give it\n*open sky*',
      hold: 0.6,
    },
    { id: 'loop', say: 'So when your friend asks,', show: 'So when your\nfriend *asks...*', hold: 0.15 },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      globe = (spin, r = WIDE, o = MID) => {
        fx.globe(...o, r, spin);
        return view(o, r, spin);
      };
    if (b.id === 'hook') system(fx, T);
    if (b.id === 'time' || b.id === 'late') {
      const late = b.id === 'late',
        k = late ? 1 : ease(T / 0.5),
        go = late ? T + 9 : T;
      if (k < 1) fx.fade(1 - k, () => system(fx, T + 2.5));
      const fly = late ? clamp((T - 0.3) / 1.1) : 0,
        land = late && T > 1.4,
        rule = late ? ease((T - 2.6) / 0.9) : 0;
      fx.fade(k, () => {
        shout(fx, TOP, [270, 566], go * 0.5, { n: 5, from: 0.2, to: 0.97, open: 0.5, width: 4.4 });
        craft(fx, ...TOP, 1.45, 2 * Math.sin(go * 2));
        phone(fx, ...LOW, 0.31);
        pin(fx, LOW[0], LOW[1] + 10, 0.8);
        if (rule > 0) {
          const x = 74,
            a = 306,
            e = lerp(306, 638, rule);
          fx.line(
            [
              [x, a],
              [x, e],
            ],
            INK,
            8,
          )
            .line(
              [
                [x, a],
                [x, e],
              ],
              GOLD,
              4.4,
            )
            .line(
              [
                [x - 13, a],
                [x + 13, a],
              ],
              INK,
              4,
            )
            .line(
              [
                [x - 13, e],
                [x + 13, e],
              ],
              INK,
              4,
            );
        }
      });
      if (!late) {
        const g = pop((T - 0.8) / 0.3);
        if (g > 0) slip(fx, d, 270, 398, tell(0), 27 * g);
      } else {
        slip(fx, d, 270, lerp(398, 502, ease(fly)), fly > 0.5 ? 'sent ' + tell(0) : tell(0), 27);
      }
      if (land) {
        const g = pop((T - 1.4) / 0.3);
        slip(fx, d, 270, 548, 'now ' + tell(Math.round((REAL[0] / LIGHT) * 100)), 27 * g, true);
      }
      if (rule > 0.8) (d.note(138, 430, '21,000', 28), d.note(138, 462, 'km', 28));
    }
    if (b.id === 'ring') {
      const k = ease(T / 0.4),
        z = ease((T - b.len + 1.3) / 1),
        r = NEAR * Math.exp(Math.log(WIDE / NEAR) * z),
        o = [270, lerp(O[1], MID[1], z)],
        spin = SPIN - 8 + 4 * T,
        swing = clamp((T - 0.3) / (b.len - 1.9)),
        cam = view(o, r, spin);
      if (k < 1)
        fx.fade(1 - k, () => {
          craft(fx, ...TOP, 1.45);
          phone(fx, ...LOW, 0.31);
        });
      fx.fade(k, () => {
        fx.globe(...o, r, spin);
        const S = cam(SAT[0]),
          at = ringAt(SAT[0], REAL[0]),
          a = swing * Math.PI * 2;
        for (let i = 0; i < 24 * swing; i++) {
          const p = cam(at((i / 24) * Math.PI * 2));
          if (p[2] > 0 && z < 0.3) fx.line([S, p], '#e0a63a', 1.5, 1 - z * 3.3);
        }
        ring(fx, cam, SAT[0], REAL[0], { upto: swing, width: lerp(3, 4.6, z) });
        const p = cam(at(a));
        if (swing < 1 && z < 0.05 && p[2] > 0) fx.line([S, p], INK, 7).line([S, p], GOLD, 3.6);
        const y = cam(YOU);
        pin(fx, y[0], y[1], lerp(0.8, 1, z));
        if (S[1] > 268) craft(fx, S[0], S[1], lerp(0.62, 1, z), Math.atan2(o[1] - S[1], o[0] - S[0]) / R - 90);
      });
    }
    if (b.id === 'three') {
      const cam = globe(SPIN - 8 + 4 * T);
      ring(fx, cam, SAT[0], REAL[0]);
      ring(fx, cam, SAT[1], REAL[1], { upto: ease((T - 0.4) / 1) });
      ring(fx, cam, SAT[2], REAL[2], { upto: ease((T - 2) / 1) });
      const p = cam(YOU);
      pin(fx, p[0], p[1]);
    }
    if (b.id === 'miss') {
      const cam = globe(SPIN + 4 + 1.5 * T),
        g = ease((T - 0.25) / 0.7),
        K = REAL.map((x, i) => lerp(x, HEARD[i], g)),
        P = gap(cam, K.slice(0, 3));
      /* the clock's mistake makes every distance too long */ fx.fade(g, () => fx.poly(P, '#ff9d8f'));
      for (let i = 0; i < 3; i++) ring(fx, cam, SAT[i], K[i]);
      fx.fade(g, () => fx.pen(P, RED, 6, 4, 1, 0.4, true));
      const p = cam(YOU);
      pin(fx, p[0], p[1]);
    }
    if (b.id === 'miss' || b.id === 'meet') {
      const e = b.id === 'miss' ? (T > 1.3 ? WRONG : null) : WRONG - FIX.clock * ease((T - 1.7) / 2);
      if (e !== null) d.note(270, 280, `clock is off by ${Math.abs(e).toFixed(4)} s`, 27, e < 5e-5 ? '*' : undefined);
    }
    if (b.id === 'meet') {
      const w = ease((T - 1.7) / 2),
        done = T > 3.7,
        cam = globe(SPIN + 9 - 2.2 * T),
        K = loose(w),
        up = ease((T - 0.3) / 0.9),
        P = gap(cam, K.slice(0, up < 1 ? 3 : 4));
      if (!done) fx.poly(P, '#ff9d8f');
      K.forEach((km, i) => ring(fx, cam, SAT[i], km, { upto: i === 3 ? up : 1, color: i === 3 ? CREAM : GOLD }));
      if (!done) fx.pen(P, RED, 5, 4, 1, 0.4, true);
      const p = cam(PIN);
      if (done) fx.shine(p[0], p[1], 26, RED, T, { n: 14, long: 0.55, width: 3.4 });
      fx.burst(p[0], p[1], (T - 3.7) / 0.7, 130);
      pin(fx, p[0], p[1], done ? 1 + 0.35 * pop((T - 3.7) / 0.3) : 1);
    }
    if (b.id === 'name') {
      const k = ease(T / 0.8),
        r = WIDE * Math.exp(1.1 * k);
      if (k < 1)
        fx.fade(1 - k, () => {
          const cam = view(MID, WIDE, SPIN);
          fx.globe(...MID, WIDE, SPIN);
          SAT.forEach((s, i) => ring(fx, cam, s, REAL[i], { color: i === 3 ? CREAM : GOLD }));
        });
      fx.fade(k, () => {
        const s = lerp(0.5, 1.02, pop(T / 0.8)),
          at = [274, 512];
        phone(fx, 270, 494, s, { rings: ease((T - 0.9) / 1.4) });
        pin(fx, ...at, 1.5);
      });
    }
    if (b.id === 'loop') {
      const k = ease(T / 0.6);
      fx.fade(1 - k, () => {
        phone(fx, 270, 494, lerp(1.02, 0.3, k), { rings: 1 });
        pin(fx, 274, 512, 1.5 - 0.7 * k);
      });
      fx.fade(k, () => system(fx, T - b.len));
    }
  },
};
if (process.argv.includes('--facts')) {
  console.log(
    'found in',
    FIX.steps,
    'steps. off by',
    (far(FIX.at, size(YOU, EARTH)) * 1e6).toFixed(3),
    'mm. clock',
    (FIX.clock * 1e3).toFixed(6),
    'ms',
  );
  console.log(
    'km',
    REAL.map(Math.round),
    'delay s',
    REAL.map(x => (x / LIGHT).toFixed(4)),
    'ring radius deg',
    REAL.map(x => (reach(x) / R).toFixed(0)),
    '1 ms =',
    (LIGHT / 1000).toFixed(1),
    'km',
  );
}
