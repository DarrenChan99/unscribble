// Trace a primary ray and a mirror ray. The shadow is the projection of
// the circle of tangency from the point light to the ball.
import { roundRect } from '../engine/kit.mjs';
const add = (a, b, k = 1) => a.map((v, i) => v + k * b[i]),
  sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0),
  unit = a => a.map(v => v / Math.hypot(...a));
export const vars = { lamp: { min: 185, max: 480, step: 1, value: 272, label: 'Move light' } };

export default (d, { lamp }) => {
  const eye = [0, 0, 175],
    ball = [420, 0, 80],
    r = 80,
    light = [lamp, 160, 395],
    wall = 640;
  const pixel = [130, 0, 169.7],
    dir = unit(sub(pixel, eye));
  const m = sub(eye, ball),
    b = dot(m, dir),
    hit = add(eye, dir, -b - Math.sqrt(b * b - dot(m, m) + r * r));
  const n = unit(sub(hit, ball)),
    out = add(dir, n, -2 * dot(dir, n)),
    end = add(hit, out, (wall - hit[0]) / out[0]);
  if (end[2] < 0 || end[2] > 310 || dot(n, sub(light, hit)) <= 0)
    throw Error('Check the reflected ray and the light path');
  const axis = unit(sub(light, ball)),
    u = unit([axis[1], -axis[0], 0]);
  const v = [-axis[2] * u[1], axis[2] * u[0], axis[0] * u[1] - axis[1] * u[0]];
  const h = (r * r) / Math.hypot(...sub(light, ball)),
    radius = Math.sqrt(r * r - h * h);
  const shadow = Array.from({ length: 64 }, (_, i) => {
    const a = (i * Math.PI) / 32,
      q = add(add(add(ball, axis, h), u, radius * Math.cos(a)), v, radius * Math.sin(a));
    return add(light, sub(q, light), light[2] / (light[2] - q[2])).slice(0, 2);
  });

  d.setup({
    message:
      'Trace a pixel back from the camera to the sphere. Shoot one ray toward the light and follow a reflection to the green box.',
  });
  d.title('Ray tracing follows light backward, one pixel at a time');
  d.scene3({ yaw: 26, pitch: 20, fit: [24, 110, 1052, 535] }, s => {
    s.box(225, -235, -8, 545, 400, 8, { fill: 'soft', name: 'floor', width: 1 });
    s.prism(shadow, 'z', 0.1, 0.4, { name: 'shadow', fill: 'gray', smooth: true, width: 1 });
    s.ball(...ball, r, { fill: 'blue', name: 'sphere' });
    s.box(wall, -70, 0, 90, 140, 310, { fill: 'green', name: 'box' });

    // Camera, image plane and the chosen pixel.
    s.prism(roundRect(-55, 136, 110, 78, 8), 'x', -80, -38, { name: 'camera' });
    s.box(-72, -21, 214, 28, 42, 12, { name: 'camera' });
    for (const x of [-38, -22, -10]) s.cyl('x', [0, 175], 32, x, x + (x === -38 ? 16 : 10), { name: 'camera' });
    s.cyl('x', [0, 175], 24, -1, 0, { name: 'lens', fill: 'blue' });
    for (let i = -2.5; i <= 2.5; i++) {
      const y = 34 * i,
        z = pixel[2];
      s.line(
        [
          [130, y, z - 85],
          [130, y, z + 85],
        ],
        { width: 1.3 },
      );
      s.line(
        [
          [130, -85, z + y],
          [130, 85, z + y],
        ],
        { width: 1.3 },
      );
    }
    s.box(129, -17, pixel[2] - 17, 2, 34, 34, { fill: 'red', name: 'pixel' });
    s.ball(...light, 21, { name: 'light', fill: 'yellow' });
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        w = [Math.cos(a), 0, Math.sin(a)];
      s.line([add(light, w, 30), add(light, w, 45)], { color: 'yellow', width: 2 });
    }
    s.ball(...hit, 6, { fill: 'red', name: 'hit' });
    s.line([eye, hit], { color: 'red', width: 3, arrow: true, hidden: 'dash' });
    s.line([hit, add(light, unit(sub(hit, light)), 29)], { color: 'yellow', dash: true, width: 3, arrow: true });
    s.line([hit, end], { color: 'green', width: 3, arrow: true, hidden: 'dash' });
    s.line([hit, add(hit, n, 80)], { color: 'gray', arrow: true, width: 1.5 });
    s.label('camera', '1  Camera', { color: 'red' });
    s.label('light', '2  Point light', { color: 'yellow' });
    s.label('box', '3  Green box', { color: 'green' });
    s.label('shadow', 'Ball’s shadow');
  });
  d.notes([
    {
      head: 'Find the surface',
      color: 'red',
      text: 'A ray through the center of the marked pixel hits the blue sphere. The short gray arrow is perpendicular to the surface.',
    },
    {
      head: 'Test for light',
      color: 'yellow',
      text: 'The hit has a clear path to the lamp. On the floor, the sphere blocks that path. Move the lamp to move the shadow.',
    },
    {
      head: 'Follow a bounce',
      color: 'green',
      text: 'The reflected ray leaves at the same angle to the gray arrow. It finds the green box, which adds green to the pixel.',
    },
  ]);
};
