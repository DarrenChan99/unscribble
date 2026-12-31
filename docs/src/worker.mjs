// Draws off the page's own thread, so scrolling never waits for a drawing.
import { artist } from './strokes.mjs';
import { MODS, KEEP } from 'drawings:all';
const made = {};
let slow = 0;
self.onmessage = ({ data: { id, name, pose, theme, fast } }) => {
  const t = performance.now();
  let frame = null;
  try {
    frame = (made[name] ??= artist(MODS[name], KEEP[name]))(theme, pose, fast);
  } catch (e) {
    console.error(`${name}: ${e.message}`);
  }
  slow = performance.now() - t;
  self.postMessage({ id, frame, ms: slow }, frame ? [frame.ops.buffer] : []);
};
