// One leg of a walking robot. leg() is shared with robot-dog.mjs. The leg hangs along -z.
import { linkOutline } from '../engine/kit.mjs';
export const L1 = 80,
  L2 = 80;
/** side: 1 or -1. th, kn: thigh and knee angles. mark: called at each joint, to add arrows and labels. */
export function leg(
  s,
  {
    at,
    side = -1,
    out = 0,
    th = 40,
    kn = -80,
    tag = '',
    C = { roll: 'green', thigh: 'blue', knee: 'yellow' },
    mark = () => {},
  },
) {
  s.in({ at, rot: ['x', out] }, () => {
    s.cyl('x', [0, 0], 15, -20, 14, { fill: C.roll, name: `roll${tag}` });
    mark('roll');
    s.in({ at: [0, side * 24, 0], rot: ['y', th] }, () => {
      const y = (a, b) => (side < 0 ? [-b, -a] : [a, b]);
      s.cyl('y', [0, 0], 19, ...y(-9, 8), { fill: C.thigh, name: `hip${tag}` });
      s.cyl('y', [0, 0], 16, ...y(16, 28), { fill: C.knee, name: `knee motor${tag}` });
      s.prism(linkOutline([0, 0], [0, -L1], 15, 9), 'y', ...y(8, 16), {
        fill: C.thigh,
        name: `thigh${tag}`,
        smooth: true,
      });
      mark('thigh');
      s.in({ at: [0, side * 12, -L1], rot: ['y', kn] }, () => {
        s.cyl('y', [0, 0], 7, ...y(-8, 9), { fill: C.knee, name: `shin${tag}` });
        s.limb([0, 0, 0], [0, 0, -L2 + 6], 6, 4, { fill: C.knee, name: `shin${tag}` });
        s.ball(0, 0, -L2 + 4, 8, { fill: 'gray', name: `foot${tag}` });
        mark('knee');
      });
    });
  });
}
export default d => {
  d.setup({
    message: 'Three motors move the foot in 3D. All three sit at the hip, so the part that swings is light and quick.',
  });
  d.title('One robot leg: three motors at the hip, one light foot');
  const P = {};
  const s = d.scene3({ yaw: 28, pitch: 14, ground: -132, fit: [40, 90, 1020, 540] }, s => {
    s.box(-62, -8, -18, 40, 40, 36, { fill: 'gray', name: 'body', label: 'Body' });
    leg(s, {
      at: [0, 0, 0],
      mark: j => {
        if (j === 'roll') {
          s.spin([18, 0, 0], 'x', 26, 20, 160, { color: 'green' });
          s.label('roll', '1  Hip roll', { note: 'swings the leg sideways', color: 'green' });
        }
        if (j === 'thigh') {
          P.hip = s.w(0, -29, 0);
          s.tag([0, -16, -44], 'L₁', { dx: -78, dy: -14, color: 'violet' });
          s.spin([0, -28, 0], 'y', 28, 210, 330, { color: 'blue' });
          s.label('thigh', '2  Hip pitch', { note: 'swings the thigh', color: 'blue' });
          s.label('knee motor', '3  Knee motor', {
            note: 'at the hip, drives the\nknee through a belt',
            color: 'yellow',
          });
        }
        if (j === 'knee') {
          P.foot = s.w(0, -8, -76);
          s.tag([0, 0, -40], 'L₂', { dx: -40, dy: 22, color: 'violet' });
          s.tag([0, -10, 0], 'β', { dx: 64, dy: 2, color: 'violet' });
          s.spin([0, -10, 0], 'y', 17, -90, 10, { color: 'violet', arrow: false });
          s.label('shin', 'Shin', { note: 'nothing heavy down here' });
          s.label('foot', 'Rubber foot');
        }
      },
    });
    for (const x of [-5, 5])
      s.in({ rot: ['y', 40], at: [0, -40.3, 0] }, () =>
        s.line(
          [
            [x * 1.6, 0, 0],
            [x, 0, -80],
          ],
          { strokeWidth: 1.5, color: 'yellow' },
        ),
      ); // belt
    s.line([P.hip, P.foot], { hidden: 'show', strokeStyle: 'dashed', color: 'violet' });
    s.tag(
      P.hip.map((v, i) => (v + P.foot[i]) / 2),
      'r',
      { dx: 14, color: 'violet' },
    );
  });
  d.notes([
    {
      head: 'Leg length is the knee angle',
      tex: '\\class{violet}{r}^2 = L_1^2 + L_2^2 - 2 L_1 L_2 \\cos\\beta',
      text: 'β is the angle inside the knee. Straighten the knee and the dashed line r gets longer.',
      color: 'violet',
    },
    {
      head: 'Direction is the hip',
      text: 'Hip pitch points that line forward or back. Hip roll points it left or right. Together: any foot spot in reach.',
      color: 'blue',
    },
    {
      head: 'Why the motors sit high',
      text: 'Weight near the hip is easy to swing. A motor at the knee would make every step slower and every landing harder.',
      color: 'yellow',
    },
  ]);
};
