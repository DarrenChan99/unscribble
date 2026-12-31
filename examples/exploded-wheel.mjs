// A rotating shaft in a fixed bearing. Offsets are measured from the assembled position.
import { circle, roundRect, spokes } from '../engine/kit.mjs';
export const vars = { open: { min: 0, max: 100, value: 93, label: 'Pull apart', unit: ' %' } };
export default (d, { open }) => {
  const O = [0, 0],
    t = open / 100,
    bolts = [
      [20, 0],
      [0, 20],
      [-20, 0],
      [0, -20],
    ];
  d.setup({ message: 'A short sleeve on the shaft holds the spinning wheel clear of the fixed frame.' });
  d.title('A small spacer keeps the wheel off the frame');
  d.scene3({ yaw: -36, pitch: 23, fit: [24, 105, 1052, 595] }, s => {
    const slide = (x, f) => s.in({ at: [x * t, 0, 0] }, f);
    slide(-88, () => {
      s.prism(roundRect(-42, -56, 84, 112, 10), 'x', 0, 14, {
        name: 'frame',
        holes: [circle(22, 48), ...[-30, 30].flatMap(y => [-43, 43].map(z => circle(4, 18, y, z)))],
      });
    });
    s.cyl('x', O, 8, -28, 82, { name: 'shaft' });
    s.cyl('x', O, 11.5, -8, 0, { name: 'shaft' });
    s.cyl('x', O, 22, 0, 14, { name: 'bearing', bore: 18 });
    s.cyl('x', O, 12, 0, 14, { name: 'bearing', bore: 8 });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5;
      s.ball(7, 15 * Math.cos(a), 15 * Math.sin(a), 3, { name: 'balls', fill: 'yellow', width: 1 });
    }
    slide(41, () => s.cyl('x', O, 11.5, 14, 28, { name: 'spacer', fill: 'red', bore: 8 }));
    slide(108, () => {
      s.cyl('x', O, 53, 28, 54, {
        name: 'wheel',
        fill: 'blue',
        bore: 14,
        holes: [...spokes(O, 27, 47, 6, 8), ...bolts.map(p => circle(2.5, 16, ...p))],
      });
      s.lathe(
        [
          [53, 28],
          [57, 28],
          [62, 31],
          [62, 51],
          [57, 56],
          [53, 56],
          [53, 28],
        ],
        { axis: 'x', name: 'tire' },
      );
    });
    slide(190, () => {
      const hub = { name: 'hub', fill: 'yellow', bore: 8 };
      s.cyl('x', O, 14, 28, 54, hub);
      s.cyl('x', O, 26, 54, 62, { ...hub, holes: bolts.map(p => circle(2.5, 16, ...p)) });
      for (const p of bolts) {
        s.cyl('x', p, 2.5, 38, 62, { name: 'screws' });
        s.prism(circle(4, 6, ...p), 'x', 62, 65, { name: 'screws', width: 1 });
      }
    });
    slide(243, () => {
      s.cyl('x', O, 14, 62, 74, { name: 'collar', bore: 8 });
      s.prism(circle(3.5, 6, 68, 0), 'z', 13.5, 18, { name: 'screw', fill: 'gray' });
    });
    if (open > 5)
      s.path([
        [-88 * t, 0, 0],
        [74 + 243 * t, 0, 0],
      ]);
    s.label('frame', 'Frame');
    s.label('bearing', '1  Bearing');
    s.label('spacer', '2  Spacer', { color: 'red' });
    s.label('wheel', '3  Wheel', { color: 'blue' });
    s.label('hub', '4  Hub', { color: 'yellow' });
    s.label('collar', '5  Collar');
  });
  d.notes([
    { head: 'Seat the bearing', text: 'The outer ring fits the frame. The shaft turns with the inner ring.' },
    {
      head: 'Leave a gap',
      color: 'red',
      text: 'The spacer rests on the inner ring. Its 14 mm length sets the distance from the frame to the wheel.',
    },
    {
      head: 'Hold it together',
      color: 'yellow',
      text: 'Four screws fasten the hub to the wheel. The collar stops the hub from sliding off the shaft.',
    },
  ]);
};
