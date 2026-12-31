// Hand-crank coffee grinder, cut open, pulled apart by a slider.
// Units: mm. x right, y away from you, z up.

export const vars = {
  open: { min: 0, max: 60, value: 0, label: 'Pull apart', unit: ' mm', step: 1 },
};

export default (d, v) => {
  d.setup({ message: 'Turn the crank to grind beans between two cones. Slide to pull it apart.' });
  d.title('A hand-crank grinder, cut open');

  d.scene3({ yaw: 30, pitch: 16, cut: [0, -1, 0, 0] }, s => {
    // Base: fixed catch cup. Ground coffee drops into it.
    s.cyl('z', [0, 0], 52, 0, 30, { name: 'base', bore: 46, fill: 'gray' });

    // Upper group: moves up by the slider amount.
    s.in({ at: [0, 0, v.open] }, () => {
      s.cyl('z', [0, 0], 46, 30, 110, { name: 'body', bore: 40, fill: 'blue' });
      s.cyl('z', [0, 0], 40, 40, 80, { name: 'ring', bore: 26, fill: 'red' });
      s.cyl('z', [0, 0], 30, 40, 80, { name: 'burr', fill: 'violet' });
      s.cyl('z', [0, 0], 54, 110, 150, { name: 'hopper', bore: 46, fill: 'gray' });
      s.cyl('z', [0, 0], 6, 20, 170, { name: 'shaft', fill: 'gray' });
      s.limb([0, 0, 170], [60, 0, 170], 6, 6, { name: 'crank', fill: 'gray' });
      s.ball(60, 0, 170, 9, { name: 'crank', fill: 'gray' });
      s.spin([0, 0, 170], 'z', 70, 0, 300, { color: 'red' });
      s.label('hopper', 'Hopper', { note: 'beans go in', color: 'blue' });
      s.label('crank', 'Crank', { note: 'turns the burr', color: 'red' });
    });
    s.label('base', 'Catch cup', { note: 'grounds drop here', color: 'gray' });
  });

};
