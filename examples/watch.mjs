// A mechanical watch, pulled apart. Every place, angle and speed comes from the tooth counts.
// Each wheel drives the pinion on the next arbor, one level up: 72/12, then 80/10 x 75/10 = 60, then 80/8 = 10.
import { arc, circle, spokes, linkOutline } from '../engine/kit.mjs';
const go = ([x, y], r, a) => [x + r * Math.cos((a * Math.PI) / 180), y + r * Math.sin((a * Math.PI) / 180)];
const turned = (outline, [x, y], a) =>
  outline.map(([u, w]) => go([x, y], Math.hypot(u, w), a + (Math.atan2(w, u) * 180) / Math.PI));
const BEAT = 0.2,
  START = 10 * 3600 + 9 * 60; // 5 swings a second; the hands start at 10:09:00
export const vars = {
  open: { min: 0, max: 100, value: 100, label: 'Pull apart', unit: ' %' },
  time: { min: 0, max: 60, value: 35, step: BEAT, label: 'Let it run', unit: ' s' },
};
export default (d, { open = 100, time = 35 } = {}) => {
  d.setup({
    message:
      'The mainspring pushes a chain of gears that turns the hands. The balance lets the last gear move one tooth at a time, and that sets the speed.',
  });
  d.title('A mechanical watch: a spring pushes, a balance counts');
  const beat = Math.round(time / BEAT),
    now = START + beat * BEAT,
    odd = beat % 2;
  // Turns in degrees, counterclockwise seen from the dial. Neighbors go opposite ways.
  const minute = -now / 10,
    turn = { barrel: now / 60, center: minute, third: -minute * 8, fourth: minute * 60, escape: beat * 12 };
  // Heights: one level per wheel. Closed they pack into the case, open they spread.
  const k = open / 100,
    step = 3.4 + 5.6 * k,
    [L0, L1, L2, L3] = [0, 1, 2, 3].map(i => 9 + i * step),
    B = L3 + 5.5 + 5 * k,
    top = B + 5,
    D = 32 + 96 * k,
    Z = 262 * k;
  const steel = 'gray',
    brass = 'yellow',
    pace = 'blue',
    C = [0, 0],
    at = { center: C };
  d.scene3({ yaw: 18, pitch: 34, fit: [40, 90, 1020, 900] }, s => {
    const wheel = (name, teeth, m, z) => {
      const c = at[name],
        R = (m * teeth) / 2;
      s.gear('z', c, teeth, m, z, z + 2.5, {
        fill: brass,
        name,
        turn: turn[name],
        width: 1.2,
        holes: spokes(C, R * 0.22, R * 0.8, 5, 3).map(h => turned(h, c, turn[name])),
      });
    };
    const pinion = (from, name, angle, teeth, z, z1) => {
      at[name] = s.mesh(from, angle, teeth, z, z1, { fill: steel, name: `${name} pinion`, width: 1 });
    };
    const arbor = (name, top) => s.cyl('z', at[name], 1.4, 0, top, { fill: steel, name: `${name} arbor`, width: 1 });
    // gear train
    const barrel = (at.barrel = go(C, (0.9 * (72 + 12)) / 2, 140));
    s.gear('z', barrel, 72, 0.9, 0, 8, {
      fill: 'red',
      name: 'barrel',
      turn: turn.barrel,
      width: 1.2,
      holes: [circle(26, 40, ...barrel)],
    });
    s.cyl('z', barrel, 27, 0, 1.5, { fill: 'red', name: 'barrel' });
    s.cyl('z', barrel, 4, 0, 8.5, { fill: steel, name: 'barrel core', width: 1 });
    s.spiral('z', barrel, 5, 25, 5, 8, { color: 'red' });
    pinion('barrel', 'center', 140 - 180, 12, 1, L0);
    wheel('center', 80, 0.85, L0);
    arbor('center', top);
    pinion('center', 'third', -136.5, 10, L0 - 0.5, L1);
    wheel('third', 75, 0.8, L1);
    arbor('third', L1 + 5);
    pinion('third', 'fourth', -35, 10, L1 - 0.5, L2);
    wheel('fourth', 80, 0.7, L2);
    arbor('fourth', top);
    pinion('fourth', 'escape', 25, 8, L2 - 0.5, L3);
    arbor('escape', L3 + 5);
    // Escapement. The fork's two stones sit 60 degrees apart on the escape wheel, which is 2.5 teeth: one holds a tooth while the other is clear.
    const esc = at.escape,
      up = 70,
      r = 13,
      reach = r / Math.cos(Math.PI / 6),
      rock = odd ? 5 : -5,
      swing = odd ? -130 : 130,
      fork = go(esc, reach, up),
      bal = go(fork, 19, up);
    const teeth = Array.from({ length: 15 }, (_, i) =>
      [
        [0.72, -17],
        [0.97, -3],
        [1, 0],
        [0.74, -5],
      ].map(([q, a]) => go(C, q * r, a + i * 24)),
    ).flat();
    s.prism(turned(teeth, esc, up - 34.5 + turn.escape), 'z', L3, L3 + 2.5, {
      fill: pace,
      name: 'escape',
      width: 1.5,
      holes: spokes(C, 3, 7.6, 4, 2).map(h => turned(h, esc, turn.escape)),
    });
    const stone = a =>
      [
        [r + 0.1, a - 4],
        [r + 3.5, a - 4],
        [r + 3.5, a + 4],
        [r + 0.1, a + 4],
      ].map(([q, b]) => go([-reach, 0], q, b));
    const horns = [
      [13, -1],
      [14, -2.2],
      [17, -2],
      [17, -0.8],
      [15.5, -0.8],
      [15.5, 0.8],
      [17, 0.8],
      [17, 2],
      [14, 2.2],
      [13, 1],
    ];
    for (const o of [stone(-30), stone(30), linkOutline([0, -8], [0, 8], 1.2), linkOutline(C, [14, 0], 1.5, 1), horns])
      s.prism(turned(o, fork, up + rock), 'z', L3, L3 + 2.5, { fill: pace, name: 'fork', width: 1.5 });
    s.cyl('z', fork, 0.8, L3 - 2, L3 + 4.5, { fill: steel, name: 'fork arbor', width: 1 });
    // The pin under the balance flips the fork each time it swings through.
    s.cyl('z', go(bal, 2.6, up + 180 + swing), 0.6, L3, L3 + 3, { fill: steel, name: 'balance staff', width: 1 });
    s.cyl('z', bal, 3.4, L3 + 3, L3 + 4, { fill: steel, name: 'balance staff', width: 1 });
    s.cyl('z', bal, 19, B, B + 3, {
      fill: pace,
      name: 'balance',
      width: 1.5,
      holes: spokes(C, 3, 15.5, 3, 3).map(h => turned(h, bal, swing)),
    });
    s.cyl('z', bal, 1.4, L3 - 2, B + 6, { fill: steel, name: 'balance staff', width: 1 });
    s.spiral('z', bal, 2.5, 11.5, 4, B + 4.5, { color: pace, width: 1 });
    // dial, hands, case
    const fourth = at.fourth;
    s.cyl('z', C, 78, D, D + 2.5, { fill: 'bg', name: 'dial', plain: true });
    for (let h = 0; h < 12; h++)
      s.line(
        [
          [...go(C, h % 3 ? 70 : 64, h * 30), D + 2.6],
          [...go(C, 75, h * 30), D + 2.6],
        ],
        { strokeWidth: h % 3 ? 2 : 4 },
      );
    s.line(
      arc(...fourth, 17, 17, 0, 360, 40).map(p => [...p, D + 2.6]),
      { strokeWidth: 1 },
    );
    if (open) {
      s.path([
        [...C, top],
        [...C, D],
      ]);
      s.path([
        [...fourth, top],
        [...fourth, D],
      ]);
    }
    const hand = (name, c, a, L, w, z, fill) =>
      s.prism(linkOutline(c, go(c, L, a), w, w * 0.4), 'z', z, z + 1.5, { fill, name, width: 1.5 });
    hand('hour', C, 90 + minute / 12, 42, 4, D + 7, brass);
    hand('minute', C, 90 + minute, 66, 3, D + 11, brass);
    hand('second', fourth, 90 + turn.fourth, 14, 1.5, D + 5, brass);
    s.path([
      [...C, D + 2.5],
      [...C, D + 11],
    ]);
    s.cyl('z', C, 90, Z, Z + 34, { fill: steel, name: 'case', bore: 80 });
    for (const [x, y] of [
      [-34, 92],
      [34, 92],
      [-34, -92],
      [34, -92],
    ])
      s.box(x - 5, y - 9, Z + 3, 10, 18, 10, { fill: steel, name: 'case' });
    s.gear('x', [0, Z + 17], 16, 0.9, 93, 103, { fill: 'red', name: 'crown', width: 1.5 });
    s.cyl('x', [0, Z + 17], 2.5, 89, 93, { fill: steel, name: 'stem' });
    s.label('crown', 'Crown', { note: 'turn it to wind the spring', color: 'red' });
    s.label('case', 'Case');
    s.label('minute', 'Minute hand', { note: 'rides on the center wheel' });
    s.label('hour', 'Hour hand', { note: '12 times slower\n(its gears aren’t shown)' });
    s.label('second', 'Seconds hand', { note: 'rides on the fourth wheel' });
    s.label('barrel', '1  Mainspring', { note: 'pushes. 1 turn in 6 hours', color: 'red' });
    s.label('center', '2  Center wheel', { note: '1 turn an hour', color: brass });
    s.label('third', '3  Third wheel', { note: '8 times faster', color: brass });
    s.label('fourth', '4  Fourth wheel', { note: '7.5 times faster again:\n1 turn a minute', color: brass });
    s.label('escape', '5  Escape wheel', { note: '15 teeth, 1 turn in 6 s', color: pace });
    s.label('fork', '6  Pallet fork', { note: 'stops, then frees, a tooth', color: pace });
    s.label('balance', '7  Balance and hairspring', { note: 'swings 5 times a second', color: pace });
  });
  d.notes([
    {
      head: 'The spring pushes',
      text: 'It wants to unwind all at once. Each wheel drives the small pinion of the next, faster and weaker.',
      color: 'red',
    },
    {
      head: 'The gears count',
      tex: '{80 \\over 10} \\times {75 \\over 10} = 60',
      text: 'So the seconds hand goes around 60 times for each turn of the minute hand.',
      color: brass,
    },
    {
      head: 'The balance sets the pace',
      text: 'Each swing frees half a tooth. 5 swings a second is 2.5 teeth a second: 15 teeth in 6 seconds.',
      color: pace,
    },
  ]);
};
