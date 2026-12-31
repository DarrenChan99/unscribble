// Exploded brushless motor, all parts coaxial on the x axis (mm).
// Stations (x range), 16 mm gap between each:
//   end cap 0-6 | bearing 22-30 | shaft 46-90 | rotor 106-128 | stator 144-166 | housing 182-212
const COPPER = '#b87333';

export default d => {
  d.setup({ message: 'Each part slides straight out along the motor axis.' });
  d.title('Six parts, one axis: every part slides straight out');
  d.scene3({ yaw: 36, pitch: 28 }, s => {
    // END CAP: disc with a bearing seat, 6 bolts through it
    s.cyl('x', [0, 0], 36, 0, 6, { name: 'end cap', fill: 'gray', bore: 17, cut: false });
    s.around(6, 'x', () => s.bolt([-3, 0, 30], [9, 0, 30], 1.8));

    // BEARING: two races, 10 steel balls between them
    s.cyl('x', [0, 0], 17, 22, 30, { name: 'bearing', fill: 'gray', bore: 15.4, cut: false });
    s.cyl('x', [0, 0], 9.6, 22, 30, { name: 'bearing', fill: 'gray', bore: 5.5, cut: false });
    s.around(10, 'x', () => s.ball(26, 0, 12.5, 2.7, { name: 'ball', fill: 'ink', cut: false }));

    // SHAFT: rod with a collar at each end
    s.cyl('x', [0, 0], 5.5, 46, 90, { name: 'shaft', fill: 'gray', cut: false });
    s.cyl('x', [0, 0], 7.5, 46, 50, { name: 'shaft', fill: 'gray', cut: false });
    s.cyl('x', [0, 0], 7.5, 86, 90, { name: 'shaft', fill: 'gray', cut: false });
    // turning arrow on the open middle of the shaft: it turns with the rotor
    s.spin([68, 0, 0], 'x', 13, 60, 230, { color: 'green' });

    // ROTOR: steel core with 14 magnets, alternating red N and blue S
    s.cyl('x', [0, 0], 17, 106, 128, { name: 'rotor core', fill: 'gray', bore: 5.5, cut: false });
    s.around(14, 'x', i => {
      const north = i % 2 === 0;
      s.box(107, -3.1, 17, 20, 6.2, 2.5, {
        name: north ? 'N magnet' : 'S magnet',
        fill: north ? 'red' : 'blue',
        cut: false,
      });
    });

    // STATOR: iron yoke, 12 teeth, 12 copper coils
    s.cyl('x', [0, 0], 30, 144, 166, { name: 'stator', fill: 'gray', bore: 27, cut: false });
    s.around(12, 'x', () => s.box(144, -1.8, 21.5, 22, 3.6, 6, { name: 'stator', fill: 'gray', cut: false }));
    s.around(12, 'x', () => s.box(145, -3.8, 21.8, 20, 7.6, 4.8, { name: 'coil', fill: COPPER, cut: false }));

    // HOUSING: tube with 16 cooling fins
    s.cyl('x', [0, 0], 40, 182, 212, { name: 'housing', fill: 'mute', bore: 36, cut: false });
    s.around(16, 'x', () => s.box(184, -1.2, 40, 26, 2.4, 5, { name: 'housing', fill: 'mute', cut: false }));

    s.label('end cap', 'End cap', { note: '6 bolts hold it', color: 'gray' });
    s.label('bearing', 'Bearing', { note: '10 steel balls', color: 'gray' });
    s.label('shaft', 'Shaft', { note: 'turns with the rotor', color: 'gray' });
    s.label('N magnet', 'Magnets', { note: '14 poles: red N, blue S', color: 'red' });
    s.label('coil', 'Copper coils', { note: 'on 12 stator teeth', color: 'yellow' });
    s.label('housing', 'Housing', { note: '16 fins shed heat', color: 'gray' });
  });
};
