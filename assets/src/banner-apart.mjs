// Banner 1: the thing itself, coming apart. No name in it, so the name can change.
import jet from '../../examples/jet-engine.mjs';
import { bare } from '../../engine/bare.mjs';
export default d => {
  d.setup({
    message: 'Ask how something works, and take the answer apart.',
    rules: { maxColors: 20, showWidth: 1600, minText: 10 },
  });
  bare(d, jet, { open: 45 }, { fit: [560, 10, 720, 420], yaw: 27, pitch: 17 });
  d.text(40, 96, 'Ask how\nanything works.', { size: 58 });
  d.text(42, 268, 'Get a hand-drawn 3D model\nyou can turn and take apart.', { size: 24, color: 'mute' });
};
