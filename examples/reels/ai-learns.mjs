// A real small neural network, trained for real when this file loads: 2 inputs, two layers of 6, 1 answer. 54 lines and 13 offsets make 67 numbers.
// Everything on screen is read from it: line color and width are its weights, the red is its real gradient, the shape is its real answer after that many steps.
import { CREAM, INK, camera, clamp, ease, lerp, mix, pop, rnd } from '../../engine/fx.mjs';
const SIZE = [2, 6, 6, 1],
  DOTS = Array.from({ length: 120 }, (_, i) => {
    const gold = i % 2 === 0,
      q = rnd(i, 1) * 6.2832,
      r = gold ? 0.44 * Math.sqrt(rnd(i, 2)) : 0.72 + 0.3 * rnd(i, 2);
    return [Math.cos(q) * r, Math.sin(q) * r, gold ? 1 : 0];
  });
const run = (N, x, y) => {
  let a = [x, y];
  const all = [a];
  N.forEach((L, k) => {
    a = L.w.map((w, j) => {
      const s = w.reduce((t, v, i) => t + v * a[i], L.b[j]);
      return k === 2 ? 1 / (1 + Math.exp(-s)) : Math.tanh(s);
    });
    all.push(a);
  });
  return all;
};
const slope = N => {
  const G = N.map(L => ({ w: L.w.map(r => r.map(() => 0)), b: L.b.map(() => 0) }));
  for (const [x, y, want] of DOTS) {
    const A = run(N, x, y);
    let e = [(A[3][0] - want) / DOTS.length];
    for (let k = 2; k >= 0; k--) {
      e.forEach((v, j) => {
        G[k].b[j] += v;
        A[k].forEach((a, i) => {
          G[k].w[j][i] += v * a;
        });
      });
      if (k) e = A[k].map((a, i) => (1 - a * a) * e.reduce((s, v, j) => s + v * N[k].w[j][i], 0));
    }
  }
  return G;
};
export const right = N => DOTS.filter(([x, y, want]) => run(N, x, y)[3][0] > 0.5 === (want === 1)).length;
const START = SIZE.slice(1).map((n, k) => ({
  w: Array.from({ length: n }, (_, j) =>
    Array.from({ length: SIZE[k] }, (_, i) => (rnd(i + j * 7 + k * 50, 5) - 0.5) * 1.8),
  ),
  b: Array.from({ length: n }, (_, j) => (rnd(j + k * 9, 6) - 0.5) * 0.8),
}));
export const STEPS = [START];
for (let s = 0; s < 1000; s++) {
  const N = STEPS[s],
    G = slope(N);
  STEPS.push(
    N.map((L, k) => ({
      w: L.w.map((r, j) => r.map((v, i) => v - 0.3 * G[k].w[j][i])),
      b: L.b.map((v, j) => v - 0.3 * G[k].b[j]),
    })),
  );
}
const BLAME = slope(START),
  GOLD = '#f5a300',
  BLUE = '#2f86d6',
  RED = '#e03131',
  PALE = { [GOLD]: '#ffc83d', [BLUE]: '#74b9f0' };

const ring = (n, k) =>
  k === 0
    ? [
        [-0.62, 0],
        [0.62, 0],
      ]
    : k === 3
      ? [[0, 0]]
      : Array.from({ length: n }, (_, i) => {
          const q = ((i + (k === 2 ? 0.5 : 0)) / n) * 6.2832;
          return [Math.cos(q) * 1.28, Math.sin(q) * 1.28];
        });
const NODES = SIZE.map((n, k) => ring(n, k).map(p => [...p, [0, 1.15, 2.35, 3.4][k]])),
  EDGES = [0, 1, 2].flatMap(k => NODES[k].flatMap((a, i) => NODES[k + 1].map((b, j) => ({ k, i, j, a, b })))),
  biggest = Math.max(...BLAME.flatMap(L => L.w.flat().map(Math.abs)));
/** The network, in pen. go: how far a signal has climbed, back: how far the blame has come down (both 0 to 1, or null). plain: a quick sketch, for when it is small. */
const net = (fx, cam, N, { go = null, back = null, a = 1, x = 0.5, y = -0.3, plain = false } = {}) =>
  fx.fade(a, () => {
    const A = run(N, x, y),
      S = cam([0, 0, 1.7])[3] / 100,
      P = NODES.map(L => L.map(cam)),
      E = EDGES.map(e => ({ ...e, p: P[e.k][e.i], q: P[e.k + 1][e.j], w: N[e.k].w[e.j][e.i] })).sort(
        (m, n) => n.p[2] + n.q[2] - m.p[2] - m.q[2],
      );
    for (const e of E) {
      const c = e.w > 0 ? GOLD : BLUE,
        m = Math.min(1.7, Math.abs(e.w)),
        near = clamp(0.8 - (e.p[2] + e.q[2]) * 0.11, 0.35, 1),
        w = (0.9 + 3.6 * m) * S;
      if (back !== null) fx.line([e.p, e.q], '#b9bec6', w * 0.7, near * 0.7);
      else if (plain) fx.line([e.p, e.q], c, w, near);
      else fx.pen([e.p, e.q], mix(CREAM, c, near), w, e.k * 50 + e.i * 7 + e.j, 1, 1.3 * S);
    }
    if (back !== null)
      for (const e of E) {
        const u = back * 3.3 - (2 - e.k);
        if (u <= 0) continue;
        const s = Math.sqrt(Math.abs(BLAME[e.k].w[e.j][e.i]) / biggest),
          h = Math.min(1, u),
          end = [lerp(e.q[0], e.p[0], h), lerp(e.q[1], e.p[1], h)];
        fx.pen(
          [[e.q[0], e.q[1]], end],
          mix('#ffb3ab', RED, 0.25 + 0.75 * s),
          (1 + 6 * s) * S,
          e.k * 50 + e.i * 7 + e.j,
          1,
          1.6 * S,
        );
        if (u < 1 && s > 0.25) {
          const q = Math.atan2(e.p[1] - e.q[1], e.p[0] - e.q[0]),
            l = (9 + 9 * s) * S;
          fx.line(
            [-2.6, 0, 2.6].map(o => (o ? [end[0] + Math.cos(q + o) * l, end[1] + Math.sin(q + o) * l] : end)),
            RED,
            3.4 * S,
          );
        }
      }
    if (go !== null)
      for (const e of E) {
        const u = go * 3.3 - e.k;
        if (u <= 0 || u >= 1) continue;
        const at = w => [lerp(e.p[0], e.q[0], w), lerp(e.p[1], e.q[1], w)],
          s = clamp(Math.abs(e.w * A[e.k][e.i]) * 1.5, 0.2, 1),
          c = PALE[e.w > 0 ? GOLD : BLUE];
        if (plain) fx.dot(...at(u), 5 * S * s, INK);
        else
          fx.line([at(Math.max(0, u - 0.2)), at(u)], INK, 2.6 * S * s)
            .dot(...at(u), (3 + 6 * s) * S, INK)
            .dot(...at(u), (1.4 + 5 * s) * S, c);
      }
    P.flatMap((L, k) => L.map((p, i) => [p, k, i]))
      .sort((m, n) => n[0][2] - m[0][2])
      .forEach(([p, k, i]) => {
        const v = A[k][i],
          c = PALE[v > 0 ? GOLD : BLUE],
          hit = go === null ? 0 : clamp(1 - Math.abs(go * 3.3 - k - 0.08) * 5),
          r = (((k === 3 ? 19 : 14) * p[3]) / 100) * (1 + 0.22 * hit);
        if (plain) fx.dot(p[0], p[1], r * 1.15, INK).dot(p[0], p[1], r * 0.85, c);
        else {
          if (hit > 0.1) fx.shine(p[0], p[1], r * 1.4, INK, 0, { n: 9, long: 0.45 * hit, width: 2 });
          fx.ball(p[0], p[1], r, c, k * 9 + i);
        }
      });
  });
/** Numbers to hang on lines, picked so that none sits on another. */
const tags = (cam, count) => {
  const got = [];
  for (const i of EDGES.map((_, i) => i).sort((a, b) => rnd(a, 77) - rnd(b, 77))) {
    const e = EDGES[i],
      p = cam(e.a),
      q = cam(e.b),
      at = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (
      Math.abs(START[e.k].w[e.j][e.i]) > 0.1 &&
      at[0] > 60 &&
      at[0] < 480 &&
      got.every(g => Math.abs(g.at[0] - at[0]) > 84 || Math.abs(g.at[1] - at[1]) > 34)
    )
      got.push({ e, at });
    if (got.length === count) break;
  }
  return got.map(g => g.e);
};
const between = s => {
  const i = Math.min(999, Math.floor(s)),
    u = s - i,
    A = STEPS[i],
    B = STEPS[i + 1];
  return A.map((L, k) => ({
    w: L.w.map((r, j) => r.map((v, q) => lerp(v, B[k].w[j][q], u))),
    b: L.b.map((v, j) => lerp(v, B[k].b[j], u)),
  }));
};
const BANDS = ['#3f8fd6', '#6fb6e6', '#a9dcd8', '#ffe08a', '#ffc83d'];
/** The network's answer for every place on the floor, as a height: flat bands of marker, a pen grid, hatching where it turns away. The real dots stand on it, and those it gets wrong are circled in red pen. */
const land = (fx, cam, N, { rise = 1, a = 1, dots = 1, wrong = true, sheet = 1, n = 28 } = {}) =>
  fx.fade(a, () => {
    const H = 1.25,
      at = i => (i / n - 0.5) * 2.5,
      Z = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => run(N, at(i), at(j))[3][0])),
      items = [],
      P = Z.map((r, i) => r.map((z, j) => cam([at(i), at(j), z * H * rise])));
    if (sheet > 0)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < n; j++) {
          const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]],
            z = (Z[i][j] + Z[i + 1][j + 1] + Z[i + 1][j] + Z[i][j + 1]) / 4,
            c = BANDS[Math.min(4, Math.floor(z * 5))],
            turn = (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]),
            flat = Math.abs(Z[i + 1][j] - Z[i][j]) + Math.abs(Z[i][j + 1] - Z[i][j]) < 0.05,
            mx = (q[0][0] + q[2][0]) / 2,
            side = mx > cam([0, 0, 0])[0] + 8;
          items.push([
            (q[0][2] + q[2][2]) / 2,
            () => {
              fx.poly(q, c, `stroke="${mix(c, INK, 0.5)}" stroke-width=".8" stroke-linejoin="round"`);
              if (side && !flat)
                fx.line(
                  [
                    [lerp(q[0][0], q[1][0], 0.5), lerp(q[0][1], q[1][1], 0.5)],
                    [lerp(q[3][0], q[2][0], 0.5), lerp(q[3][1], q[2][1], 0.5)],
                  ],
                  INK,
                  1.1,
                  0.75,
                ).line([q[0], q[2]], INK, 0.9, 0.55);
            },
          ]);
        }
    DOTS.forEach(([x, y, w], i) => {
      const k = pop(dots * 2.2 - rnd(i, 9) * 1.2);
      if (k <= 0) return;
      const z = run(N, x, y)[3][0],
        p = cam([x, y, z * H * rise * (sheet > 0 ? 1 : 0) + 0.05 + (1 - k) * 1.4]),
        r = 0.054 * p[3] * Math.min(1, k * 1.5),
        bad = wrong && z > 0.5 !== (w === 1);
      items.push([
        p[2] - 0.12,
        () => {
          fx.dot(p[0], p[1], r * 1.25, INK)
            .dot(p[0], p[1], r, w ? '#ffc83d' : '#5aa9ec')
            .dot(p[0] - r * 0.3, p[1] - r * 0.3, r * 0.28, '#fff');
          if (bad)
            fx.pen(
              Array.from({ length: 9 }, (_, m) => [
                p[0] + Math.cos(m * 0.785 + i) * r * 1.9,
                p[1] + Math.sin(m * 0.785 + i) * r * 1.7,
              ]),
              RED,
              2.2,
              i,
              1,
              0.8,
            );
        },
      ]);
    });
    items.sort((p, q) => q[0] - p[0]).forEach(i => i[1]());
  });
const NAMED = yaw => camera({ at: [270, 682], scale: 90, yaw, pitch: 17, persp: 9 }),
  glide = (A, B, k) => p => {
    const x = A(p),
      y = B(p);
    return x.map((q, i) => lerp(q, y[i], k));
  }; // NAMED leaves room for a word above
const TRAINED = STEPS[1000];
const BIG = yaw => camera({ at: [270, 678], scale: 107, yaw, pitch: 17, persp: 9 }),
  LOW = yaw => camera({ at: [270, 712], scale: 43, yaw, pitch: 17, persp: 9 }),
  FLOOR = (yaw, s = 132, y = 500) => camera({ at: [270, y], scale: s, yaw, pitch: 33, persp: 9 });

export default {
  still: true,
  title: 'How does an AI actually learn?',
  source: 'https://www.nature.com/articles/323533a0',
  caption:
    'How does an AI actually learn?\n\nThis is a real neural network, not a cartoon of one. It has 67 numbers: 54 lines, plus 13 offsets you can\'t see. We trained it for 1,000 steps and drew what it was thinking at each one. The red is backpropagation: the error travels backward, and every weight learns which way to move. Doing that again and again is called gradient descent. The mountain is its answer. High means "gold", low means "blue". Chatbots train on the same idea, with billions of numbers and text in place of dots.\n\nWhat should we open up next?',
  vars: { yaw: 0 },
  beats: [
    {
      id: 'hook',
      say: 'How does an AI actually learn?',
      show: 'How does an AI\nactually *learn?*',
      size: 50,
      to: { yaw: 26 },
      steady: true,
      hold: 0.15,
    },
    {
      id: 'random',
      say: "Every line is a number, called a weight. At first, they're all random junk.",
      show: 'Every line is\na number: a *weight*',
      to: { yaw: 82 },
      steady: true,
      hold: 0.1,
    },
    {
      id: 'job',
      say: 'Its job is to tell gold dots from blue ones.',
      show: '*Gold* or blue?',
      to: { yaw: 112 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'mess',
      say: 'Its first try is hopeless!',
      show: 'First answer:\n*hopeless*',
      to: { yaw: 138 },
      steady: true,
      hold: 0.7,
    },
    {
      id: 'blame',
      say: "So you send the blame backward, through every line. That's called backpropagation.",
      name: ['backpropagation', 0.62],
      show: 'Send the *blame*\nbackward',
      to: { yaw: 186 },
      steady: true,
      hold: 0.2,
    },
    {
      id: 'nudge',
      say: 'Every number moves a tiny bit. Then it tries again.',
      show: 'Nudge every\nnumber a *tiny* bit',
      to: { yaw: 222 },
      steady: true,
      hold: 0.1,
    },
    {
      id: 'train',
      say: 'It does that again and again, a thousand times!',
      show: 'Now do it\n*1,000 times*',
      to: { yaw: 290 },
      steady: true,
      hold: 2,
    },
    {
      id: 'found',
      say: 'Look at that mountain. Nobody drew it. The AI found it by itself!',
      show: 'Nobody drew this.\nIt *found* it',
      to: { yaw: 326 },
      steady: true,
      hold: 0.7,
    },
    {
      id: 'billions',
      say: 'So training is just guess, blame, nudge, and repeat. Chatbots start out the same way, with billions of numbers.',
      show: 'Guess, blame,\nnudge, *repeat*',
      to: { yaw: 342 },
      steady: true,
      hold: 0.4,
    },
    {
      id: 'loop',
      say: 'So when your friend asks,',
      show: 'So when your\nfriend *asks...*',
      to: { yaw: 360 },
      steady: true,
      hold: 0.1,
    },
  ],
  draw(d, v, b, t) {
    const fx = d.fx,
      T = b.t,
      u = T / b.len,
      yaw = 20 + v.yaw,
      wave = (s, r = 0.62) => (((s * r) % 1) + 1) % 1;
    const score = (N, step) => {
      d.note(118, 262, `try ${step.toLocaleString('en-US')}`, 30);
      d.note(345, 262, `${right(N)} of 120 right`, 30, right(N) > 114 ? '*' : undefined);
    };
    if (b.id === 'hook') net(fx, BIG(yaw), TRAINED, { go: wave(T) });
    if (b.id === 'random') {
      // the trained numbers are thrown away, and you see a few of the new ones
      const k = ease((T - 1.7) / 0.9),
        N = START.map((L, q) => ({
          w: L.w.map((r, j) =>
            r.map(
              (w, i) => lerp(TRAINED[q].w[j][i], w, k) + (k > 0 && k < 1 ? Math.sin(T * 40 + i * 5 + j * 3) * 0.9 : 0),
            ),
          ),
          b: L.b,
        })),
        cam = BIG(yaw);
      net(fx, cam, N, { a: 1 });
      if (k > 0 && k < 1) fx.shake = 2.5;
      tags(BIG(82), 9).forEach((e, i) => {
        const g = pop((T - 0.9 - i * 0.07) / 0.25);
        if (g <= 0) return;
        const p = cam(e.a),
          q = cam(e.b),
          m = 0.5;
        d.note(lerp(p[0], q[0], m), lerp(p[1], q[1], m), N[e.k].w[e.j][e.i].toFixed(2).replace('-', '−'), 21 * g);
      });
    }
    if (b.id === 'job') {
      fx.fade(1 - ease(T / 0.35), () => net(fx, BIG(yaw), START));
      const cam = FLOOR(yaw, 138, 480),
        g = ease(T / 0.4);
      for (let i = 0; i <= 10; i++) {
        const c = (i / 10 - 0.5) * 2.5;
        fx.line([cam([c, -1.25, 0]), cam([c, 1.25, 0])], '#9fb0c4', 1.3, g).line(
          [cam([-1.25, c, 0]), cam([1.25, c, 0])],
          '#9fb0c4',
          1.3,
          g,
        );
      }
      land(fx, cam, START, { sheet: 0, dots: clamp((T - 0.15) / 1.1), wrong: false });
    }
    if (b.id === 'mess') {
      const k = ease(T / 0.6);
      land(fx, FLOOR(yaw, lerp(138, 132, k), lerp(480, 505, k)), START, { rise: k, sheet: k, wrong: T > 0.8 });
      net(fx, LOW(yaw), START, { go: wave(T, 0.9), a: k });
      if (T > 0.8) score(START, 0);
    }
    if (b.id === 'blame') {
      const k = ease(T / 0.5),
        cam = glide(LOW(yaw), NAMED(yaw), k);
      fx.fade(1 - k, () => land(fx, FLOOR(yaw, 132, 505), START));
      const top = cam(NODES[3][0]),
        h = clamp((T - 0.6) / 0.5),
        w = clamp((T - 1.5) / (b.len - 1.9));
      net(fx, cam, START, { back: w > 0 ? w : null });
      if (h > 0) {
        fx.shine(top[0], top[1], 30, RED, T, { n: 16, long: 0.55 * pop(h), width: 3 }).ball(
          top[0],
          top[1],
          23 * pop(h),
          '#ff6b5e',
          4,
        );
        if (T < b.len * 0.6) d.note(top[0] + 118, top[1] + 8, 'mistake', 30);
      }
      fx.burst(top[0], top[1], (T - 1.35) / 0.7, 130);
    }
    if (b.id === 'nudge') {
      const cam = glide(NAMED(yaw), BIG(yaw), ease(T / 0.7)),
        k = ease((T - 0.2) / 1),
        s = lerp(0, 60, k);
      net(fx, cam, between(s), { go: T > 1.5 ? clamp((T - 1.5) / 1.2) : null });
      fx.fade(1 - ease(T / 0.7), () => net(fx, cam, START, { back: 1 }));
      tags(BIG(226), 5).forEach((e, i) => {
        const g = pop((T - i * 0.06) / 0.25),
          p = cam(e.a),
          q = cam(e.b),
          m = 0.5,
          w = between(s)[e.k].w[e.j][e.i];
        d.note(
          lerp(p[0], q[0], m),
          lerp(p[1], q[1], m),
          w.toFixed(3).replace('-', '−'),
          23 * g,
          k > 0 && k < 1 ? '*' : undefined,
        );
      });
    }
    if (b.id === 'train') {
      const k = ease(T / 0.4),
        g = clamp((T - 0.5) / (b.len - 1.1)),
        s = 1000 * g ** 1.5,
        N = between(Math.min(999.99, s));
      land(fx, FLOOR(yaw, 132, 505), N, { a: k });
      net(fx, LOW(yaw), N, { go: wave(T, 2.2), a: k });
      score(N, Math.round(s));
      fx.burst(270, 400, (T - (b.len - 0.6)) / 0.6, 170);
    }
    if (b.id === 'found') {
      const k = ease(T / 0.8);
      fx.shine(270, 440, 196, GOLD, T, { n: 34, long: 0.16, width: 3.4 });
      land(fx, FLOOR(yaw, lerp(132, 142, k), lerp(505, 545, k)), TRAINED);
      fx.fade(1 - ease(T / 0.3), () => net(fx, LOW(yaw), TRAINED));
    }
    if (b.id === 'billions' || b.id === 'loop') {
      // one network becomes a field of them, then we fall back into one
      const far = b.id === 'loop' ? 1 - ease(u * 1.02) : ease((T - 0.1) / 1.6),
        s = 107 * Math.exp(-far * 1.25),
        all = [];
      for (let i = -5; i <= 5; i++) for (let j = -5; j <= 9; j++) if (i || j) all.push([i, j]);
      const q = ((yaw - 380) * Math.PI) / 180,
        tt = b.id === 'loop' ? T - b.len : T,
        base = camera({
          at: [270, lerp(678, 585, far)],
          scale: s,
          yaw,
          pitch: lerp(17, 30, far),
          persp: lerp(9, 16, far),
        });
      if (far > 0.02)
        for (const [i, j] of all.sort((m, n) => n[1] - m[1])) {
          const X = i * 3.7,
            Y = j * 3.7,
            c = Math.cos(q),
            z = Math.sin(q),
            off = [X * c + Y * z, -X * z + Y * c, 0],
            o = base([off[0], off[1], 1.7]);
          if (
            o[0] < 4 ||
            o[0] > 536 ||
            o[2] < base([0, 0, 1.7])[2] + 1 ||
            o[0] < -60 ||
            o[0] > 600 ||
            o[1] < 225 ||
            o[1] > 1000 ||
            o[3] <= 0 ||
            o[3] > 60
          )
            continue;
          const cam = p => base([p[0] + off[0], p[1] + off[1], p[2]]);
          net(fx, cam, TRAINED, {
            a: clamp(far * 1.5) * clamp(1 - (o[2] - 6) / 34, 0.2, 1) * clamp(Math.min(o[0], 540 - o[0]) / 60),
            plain: true,
            go: wave(tt + rnd(i + 20, j + 20) * 2),
          });
        }
      fx.fade(b.id === 'billions' ? ease(T / 0.35) : 1, () =>
        net(fx, base, TRAINED, { go: wave(tt), plain: far > 0.7 }),
      );
    }
  },
};
