// A chain of joints: each s.in() is one joint, and everything inside it moves with that joint.
export default d => {
  d.setup({
    message:
      'Joints 1 to 3 put the wrist in place. Joints 4 to 6 meet at the wrist and turn the tool without moving it.',
  });
  d.title('Six joints: three to get there, three to aim');
  const A = 'blue',
    B = 'yellow',
    q = [-24, 24, 74, 0, 48, 90]; // change the pose here
  d.scene3({ yaw: 28, pitch: 18, ground: 0, fit: [40, 90, 1020, 560] }, s => {
    s.cyl('z', [0, 0], 34, 0, 8, { fill: 'gray', name: 'foot' });
    s.cyl('z', [0, 0], 25, 8, 26, { fill: 'gray', name: 'foot' });
    s.in({ at: [0, 0, 26], rot: ['z', q[0]] }, () => {
      s.cyl('z', [0, 0], 27, 0, 14, { fill: A, name: 'turret' });
      s.box(-15, -13, 14, 30, 26, 24, { fill: A, name: 'turret' });
      s.spin([0, 0, 7], 'z', 37, 200, 330, { color: A });
      s.label([0, -27, 7], '1  Swing around', { color: A });
      s.in({ at: [0, 0, 40], rot: ['y', q[1]] }, () => {
        s.cyl('y', [0, 0], 17, -20, 20, { fill: A, name: 'shoulder' });
        s.limb([0, 0, 0], [0, 0, 95], 15, 11, { fill: A, name: 'upper arm' });
        s.spin([0, -21, 0], 'y', 25, 60, 200, { color: A });
        s.label([0, -20, 0], '2  Reach forward', { color: A });
        s.in({ at: [0, 0, 95], rot: ['y', q[2]] }, () => {
          s.cyl('y', [0, 0], 14, -17, 17, { fill: A, name: 'elbow' });
          s.spin([0, -18, 0], 'y', 21, 60, 200, { color: A });
          s.label([0, -17, 0], '3  Raise the forearm', { color: A });
          s.cyl('z', [0, 0], 11, 10, 34, { fill: A, name: 'elbow' });
          s.in({ at: [0, 0, 34], rot: ['z', q[3]] }, () => {
            s.lathe(
              [
                [0, 0],
                [10, 0],
                [7, 48],
                [0, 48],
              ],
              { fill: B, name: 'forearm' },
            );
            s.spin([0, 0, 20], 'z', 18, 130, 330, { color: B });
            s.label([0, -9, 22], '4  Roll the forearm', { color: B });
            s.in({ at: [0, 0, 56], rot: ['y', q[4]] }, () => {
              s.cyl('y', [0, 0], 9, -10, 10, { fill: B, name: 'wrist' });
              s.spin([0, -11, 0], 'y', 21, 200, 320, { color: B });
              s.label([0, -10, 0], '5  Bend the wrist', { color: B });
              s.in({ rot: ['z', q[5]] }, () => {
                s.cyl('z', [0, 0], 7, 8, 30, { fill: B, name: 'flange' });
                s.box(-7, -16, 30, 14, 32, 7, { fill: 'gray', name: 'gripper' });
                s.box(-5, -16, 37, 10, 6, 22, { fill: 'gray', name: 'gripper' });
                s.box(-5, 10, 37, 10, 6, 22, { fill: 'gray', name: 'gripper' });
                s.spin([0, 0, 24], 'z', 15, 150, 330, { color: B });
                s.label([7, 0, 24], '6  Spin the tool', { color: B });
              });
            });
          });
        });
      });
    });
  });
  d.notes([
    {
      head: 'Place the wrist',
      text: 'Joints 1, 2 and 3 are big and strong. They carry the wrist to any point in reach.',
      color: A,
    },
    {
      head: 'Aim the tool',
      text: 'The axes of joints 4, 5 and 6 cross at one point in the wrist. Turning them aims the tool and leaves that point where it is.',
      color: B,
    },
    {
      head: 'Why it matters',
      text: 'The controller can solve the two halves one after the other, instead of six unknowns at once.',
    },
  ]);
};
