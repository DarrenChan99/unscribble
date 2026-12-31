// What people get wrong is understood or explained, a suggested fix really fixes, and the shapes that must fit do fit.
import { newKit } from '../engine/draw.mjs';
import { gearOutline, cycloidOutline } from '../engine/kit.mjs';
import { check } from '../engine/check.mjs';
import { plain } from '../engine/plain.mjs';
import { tidy } from '../engine/core.mjs';
const inside = (p, P) => {
    let c = false;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++)
      if (
        P[i][1] > p[1] !== P[j][1] > p[1] &&
        p[0] < ((P[j][0] - P[i][0]) * (p[1] - P[i][1])) / (P[j][1] - P[i][1]) + P[i][0]
      )
        c = !c;
    return c;
  },
  put = (P, a, x = 0, y = 0) =>
    P.map(([u, v]) => [u * Math.cos(a) - v * Math.sin(a) + x, u * Math.sin(a) + v * Math.cos(a) + y]);
export default function (ok) {
  const draw = f => {
      const d = newKit();
      d.setup({ message: 'm' });
      d.scene3({ yaw: 30 }, s => f(s, d));
      return d;
    },
    fail = f => {
      try {
        draw(f);
        return '';
      } catch (e) {
        return plain(e, 'x.mjs').msg;
      }
    },
    fill = (d, n) => d.spaces[0].byName[n].fill;
  const a = draw(s => s.box(0, 0, 0, 9, 9, 9, { id: 'a', colour: 'blue' }));
  ok('a near-miss option is used as meant, and said', fill(a, 'a') === a.pen.blue[1] && a.meta.tips.length === 3);
  ok(
    'orange becomes the nearest color, and said',
    (d => fill(d, 'b') === d.pen.yellow[1] && /orange/.test(d.meta.tips[0]))(
      draw(s => s.box(0, 0, 0, 9, 9, 9, { name: 'b', fill: 'orange' })),
    ),
  );
  ok(
    'an option that means nothing fails the check',
    check([], {}, draw(s => s.box(0, 0, 0, 9, 9, 9, { shiny: 1 })).meta).some(p => p.rule === 'unknown-option'),
  );
  ok(
    'a wrong call says how to write it',
    /\[y, z\]/.test(fail(s => s.cyl('x', [0, 0, 0], 9, 0, 20))) &&
      /s\.ball\(/.test(fail(s => s.sphere(0, 0, 0, 4))) &&
      /inside d\.scene3/.test(fail((s, d) => d.cyl('z', [0, 0], 3, 0, 3))) &&
      /There is: a/.test(
        fail(s => {
          s.box(0, 0, 0, 1, 1, 1, { name: 'a' });
          s.label('b', 'B');
        }),
      ),
  );
  {
    const t = (id, x, y) => ({
        id,
        type: 'text',
        text: id,
        x,
        y,
        width: 90,
        height: 25,
        fontSize: 20,
        strokeColor: '#1e1e1e',
      }),
      E = [t('one', 0, 0), t('two', 40, 10), t('three', 40, 40)],
      m = check(E, {}, { message: 'm' })
        .find(p => p.rule === 'text-overlap')
        .msg.match(/Move "(\w+)" (\w+) (\d+)px/),
      e = E.find(q => q.id === m[1]),
      k = +m[3];
    ({ up: () => (e.y -= k), down: () => (e.y += k), left: () => (e.x -= k), right: () => (e.x += k) })[m[2]]();
    ok(
      'moving words as told clears the overlap',
      !check(
        E.map(q => ({ ...q })),
        {},
        { message: 'm' },
      ).some(p => (/"one"/.test(p.msg) && m[1] === 'one') || (/"two"/.test(p.msg) && m[1] === 'two')),
    );
  }
  {
    let clash = 0;
    for (const [R, B] of [
      [60, 20],
      [38, 12],
    ])
      for (let k = 0; k < 12; k++) {
        const t = ((k / 6) * Math.PI) / R,
          g = put(gearOutline(R, 2, { ring: true }), t),
          h = put(gearOutline(B, 2), (t * R) / B, R - B);
        clash += h.filter(p => !inside(p, g)).length + g.filter(p => inside(p, h)).length;
      }
    ok('a planet rolls in its ring gear without cutting in', !clash);
  }
  {
    const N = 12,
      R = 40,
      r = 4,
      e = 1.8;
    let worst = 0;
    for (const turn of [0, 50, 200]) {
      const d = draw(s => s.cycloid('z', [0, 0], { pins: N, R, pinR: r, e, turn, name: 'disc' }, 0, 5)),
        P = d.spaces[0].faces[0].loops[0];
      for (let i = 0; i < N; i++) {
        const c = [R * Math.cos((i / N) * 2 * Math.PI), R * Math.sin((i / N) * 2 * Math.PI)];
        worst = Math.max(worst, Math.abs(Math.min(...P.map(q => Math.hypot(q[0] - c[0], q[1] - c[1]))) - r));
      }
    }
    ok('a cycloidal disc touches every pin at any crank angle', worst < 0.12);
    let m = '';
    try {
      cycloidOutline(12, 40, 4, 5);
    } catch (x) {
      m = x.message;
    }
    ok('a cycloid that can not be made says a value that works', /Try e = 2/.test(m));
  }
  {
    const L = (x0, x1, y = 0) => ({
        k: 2,
        part: 1,
        P: [
          [x0, y],
          [x1, y],
        ],
      }),
      T = tidy([L(0, 30), L(38, 70), L(80, 140), L(300, 306, 90)]);
    ok('crumbs of one fold become one line, and a lone crumb goes', T.length === 1 && T[0].P.at(-1)[0] === 140);
  }
  ok(
    'a cut by name goes through the middle',
    (c => Math.abs(c[3] + 10) < 1e-6 && c[1] === -1)(
      (() => {
        const d = newKit();
        d.setup({ message: 'm' });
        return d.scene3({ cut: 'front' }, s => s.box(0, 0, 0, 20, 20, 20)).cut;
      })(),
    ),
  );
}
