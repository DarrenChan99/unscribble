// Twelve joints, one leg function used four times. Diagonal pairs share a pose, so the drawing is caught in mid trot.
import { leg } from './robot-leg.mjs';
import { roundRect } from '../engine/kit.mjs';
export default d => {
  d.setup({
    message:
      'A robot dog has 12 motors, 3 per leg. In a trot, diagonal legs work as a pair: one pair holds the body while the other swings.',
  });
  d.title('Robot dog: 12 motors, and legs that work in diagonal pairs');
  const hold = { roll: 'blue', thigh: 'blue', knee: 'blue' },
    swing = { roll: 'yellow', thigh: 'yellow', knee: 'yellow' };
  d.scene3({ yaw: 32, pitch: 17, ground: -131, fit: [40, 90, 1020, 540] }, s => {
    s.prism(roundRect(-128, -30, 256, 60, 14), 'z', -17, 24, {
      fill: 'gray',
      name: 'body',
      label: 'Body',
      note: 'battery and computer',
    });
    s.prism(roundRect(-46, -20, 92, 40, 8), 'z', 24, 32, { fill: 'gray', name: 'pack' });
    s.box(128, -22, -10, 16, 44, 28, {
      fill: 'violet',
      name: 'head',
      label: 'Cameras',
      note: 'see the ground ahead',
      color: 'violet',
    });
    const stand = { th: 40, kn: -80, C: hold },
      lift = { th: 58, kn: -112, C: swing };
    leg(s, { at: [104, 32, 0], side: 1, tag: 'FL', ...stand });
    leg(s, { at: [-104, -32, 0], side: -1, tag: 'BR', ...stand });
    leg(s, { at: [104, -32, 0], side: -1, tag: 'FR', ...lift });
    leg(s, { at: [-104, 32, 0], side: 1, tag: 'BL', ...lift });
    s.label('footBR', 'Holding', { note: 'pushes on the ground', color: 'blue' });
    s.label('footFL', 'Holding', { color: 'blue' });
    s.label('footFR', 'Swinging', { note: 'moves to the next step', color: 'yellow' });
    s.label('footBL', 'Swinging', { color: 'yellow' });
    s.label('knee motorFR', '3 motors per leg', { note: 'hip roll, hip pitch, knee' });
  });
  d.notes([
    { head: 'One pair holds', text: 'Front left and back right push down and carry the whole weight.', color: 'blue' },
    {
      head: 'The other pair swings',
      text: 'Front right and back left fold, move forward and get ready to land.',
      color: 'yellow',
    },
    {
      head: 'Then they trade',
      text: 'Two feet make only a line to stand on, so the body starts to tip. The next pair must land in time to catch it.',
    },
  ]);
};
