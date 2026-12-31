// Banner 3: what you type, and what you get.
import watch from '../../examples/watch.mjs';
import heart from '../../examples/heart.mjs';
import dog from '../../examples/robot-dog.mjs';
import { bare } from '../../engine/bare.mjs';
export default d => {
  d.setup({
    message: 'One sentence in, a hand-drawn 3D picture out.',
    rules: { maxColors: 20, showWidth: 1600, minText: 10 },
  });
  [
    ['/draw a robot dog mid-step', dog, 0, {}],
    ['/draw a heart, cut open', heart, 430, {}],
    ['/draw a watch, pulled apart', watch, 860, {}],
  ].forEach(([say, ex, x], i) => {
    bare(d, ex, {}, { fit: [x + 40, 20, 350, 300] });
    d.box(`say${i}`, x + 40, 346, 350, 54, say, { fill: 'bg', size: 21 });
  });
};
