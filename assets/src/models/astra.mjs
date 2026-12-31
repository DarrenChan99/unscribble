// Example tabletop mill in mm: 88 mm body, 110 mm funnel, 48 mm burr set,
// 8 mm spindle, 125 mm crank throw, 60 mm catch cup.
import { linkOutline } from '../../../engine/kit.mjs';
export const vars = { open: { min: 0, max: 100, value: 0, step: 1, label: 'Pull apart', unit: ' %' } };
export default (d, v) => {
  d.setup({ message: 'Turning the crank crushes beans between a rotating cone and a fixed ring.' });
  d.title('How a hand grinder crushes coffee beans');
  const t = v.open / 100;
  d.scene3({ yaw: 22, pitch: 16, ground: -48 * t, cut: [0, -1, 0, 0], fit: [20, 80, 1060, 535] }, s => {
    const part = (name, fill, cut = false) => ({ name, fill, cut });
    const cup = part('cup', 'green', true),
      shell = part('hopper', 'gray', true);
    const ring = part('ring', 'violet', true),
      cone = part('cone', 'blue'),
      drive = part('drive', 'blue');
    const cyl = (r, a, b, o) => s.cyl('z', [0, 0], r, a, b, o);
    const layer = (z, f) => s.in({ at: [0, 0, z * t] }, f);
    layer(-48, () => {
      s.lathe(
        [
          [0, 0],
          [40, 0],
          [44, 4],
          [44, 60],
          [40, 60],
          [40, 6],
          [0, 6],
          [0, 0],
        ],
        cup,
      );
      cyl(45, 52, 58, { ...cup, bore: 44 });
      cyl(42, 0, 4, { ...part('foot', 'mute', true), bore: 37 });
      s.label('cup', '5  Grounds cup', { color: 'green', side: 'left' });
    });
    layer(32, () => {
      cyl(44, 60, 91, { ...part('housing', 'gray', true), bore: 24 });
      cyl(45, 61, 66, { ...shell, bore: 44, name: 'trim' });
      s.lathe(
        [
          [19, 62],
          [24, 62],
          [24, 91],
          [12, 91],
          [12, 83],
          [19, 62],
        ],
        ring,
      );
      s.label('ring', '4  Fixed ring', { color: 'violet', side: 'right', note: 'stays in the housing' });
    });
    layer(54, () => {
      s.lathe(
        [
          [44, 91],
          [44, 110],
          [55, 150],
          [55, 154],
          [51, 154],
          [40, 114],
          [21, 98],
          [21, 91],
          [44, 91],
        ],
        shell,
      );
      cyl(57, 150, 154, { ...shell, bore: 55 });
      s.label('hopper', '2  Bean hopper', { side: 'left', note: 'feeds the burrs' });
    });
    layer(0, () => {
      cyl(4, 59, 165, drive);
      s.lathe(
        [
          [4, 63],
          [17.5, 63],
          [9, 84],
          [6, 91],
          [4, 91],
          [4, 63],
        ],
        cone,
      );
      for (let i = 0; i < 12; i++)
        s.in({ rot: ['z', i * 30] }, () => {
          s.rod([17, 0, 64], [8, 4, 84], 1.1, cone);
        });
      cyl(7, 59, 63, drive);
      s.label('cone', '3  Rotating burr', { side: 'left', color: 'blue', note: 'grinds against the ring' });
      layer(80, () => {
        cyl(55, 154, 159, { ...part('lid', 'gray', true), bore: 9 });
        cyl(9, 145, 165, { ...part('bearing', 'mute', true), bore: 4 });
        s.prism(linkOutline([0, 0], [125, 0], 11, 7), 'z', 165, 171, drive);
        cyl(7, 171, 176, drive);
        s.cyl('z', [125, 0], 4, 171, 193, drive);
        s.in({ at: [125, 0, 0] }, () =>
          s.lathe(
            [
              [0, 178],
              [10, 178],
              [15, 183],
              [17, 197],
              [15, 206],
              [10, 210],
              [0, 211],
              [0, 178],
            ],
            part('knob', 'yellow'),
          ),
        );
        s.label('drive', '1  Hand crank', { side: 'right', color: 'blue', note: 'turns the shaft' });
      });
    });
    if (t > 0)
      for (const [a, b] of [
        [60 - 48 * t, 59],
        [165, 165 + 80 * t],
      ])
        if (b > a)
          s.path(
            [
              [0, 0, a],
              [0, 0, b],
            ],
            { dash: true, color: 'mute' },
          );
  });
};
