// Errors and slips in plain words: which line, what is wrong, what to write instead.
import path from 'node:path';
import * as HELP from './kit.mjs';
import { Scene3 } from './scene.mjs';
const { Kit } = HELP,
  OPT = '{ name, fill, label }';
export const CALLS = {
  // the calls people get wrong, as they should be written
  box: `s.box(x, y, z, width, depth, height, ${OPT}) in 3D, or d.box('id', x, y, width, height, 'words') in 2D`,
  cyl: `s.cyl('z', [x, y], radius, from, to, ${OPT})`,
  ball: `s.ball(x, y, z, radius, ${OPT})`,
  rod: `s.rod([x, y, z], [x, y, z], radius, ${OPT})`,
  limb: `s.limb([x, y, z], [x, y, z], r1, r2, ${OPT})`,
  tube: `s.tube([[x, y, z], ...], radius, ${OPT})`,
  lathe: `s.lathe([[radius, height], ...], { axis: 'z', at: [x, y, z], name, fill })`,
  prism: `s.prism([[x, y], ...], 'z', from, to, ${OPT})`,
  gear: `s.gear('z', [x, y], teeth, module, from, to, ${OPT})`,
  surf: `s.surf((u, v) => [x, y, z], { u: [from, to, steps], v: [from, to, steps], name, fill })`,
  label: `s.label('part name', 'Words', { note, color, side })`,
  tag: `s.tag([x, y, z], 'words')`,
  line: `s.line([[x, y, z], ...], { color })`,
  arrow: `s.arrow([x, y, z], [x, y, z], { color }) in 3D, or d.arrow('id a', 'id b') in 2D`,
  in: `s.in({ at: [x, y, z], rot: ['z', 30] }, () => { ... })`,
  scene3: `d.scene3({ yaw: 28, pitch: 18 }, s => { ... })`,
  text: `d.text(x, y, 'words')`,
  callout: `d.callout('Words', [x, y], [x, y])`,
  circle: `d.circle(x, y, radius, { fill })`,
  freeArrow: `d.freeArrow([[x, y], [x, y]])`,
  ellipse: `d.ellipse('id', x, y, width, height, 'words')`,
  poly: `d.poly([[x, y], ...], { fill })`,
};
const MEANT = {
  sphere: 'ball',
  cylinder: 'cyl',
  tube3: 'tube',
  pipe: 'tube',
  cube: 'box',
  cuboid: 'box',
  block: 'box',
  cone: 'lathe',
  revolve: 'lathe',
  extrude: 'prism',
  polygon: 'poly',
  surface: 'surf',
  plot: 'surf',
  mesh3: 'surf',
  annotate: 'label',
  rect: 'box',
  rectangle: 'box',
  roundRect: 'box',
  group3: 'in',
  transform: 'in',
  push: 'in',
  translate: 'in',
  rotate: 'in',
  scene: 'scene3',
  bar: 'rod',
  stick: 'rod',
  capsule: 'limb',
  vector: 'arrow',
  note: 'text',
  notes3: 'notes',
  curve: 'line',
  spline: 'line',
  polyline: 'line',
  moment: 'spin',
  torque: 'spin',
};
/** Letters to change to get from a to b. */
export const far = (a, b) => {
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1]));
    p = q;
  }
  return p[b.length];
};
/** The names most like this one, best first. */
export const like = (w, names, n = 3) => {
  const a = String(w).toLowerCase(),
    of = x => {
      const b = x.toLowerCase();
      return b.includes(a) || a.includes(b) ? 0.5 : far(a, b);
    };
  return [...new Set(names)]
    .map(x => [of(x), x])
    .filter(([k, x]) => k <= Math.max(2, Math.min(a.length, x.length) * 0.4))
    .sort((p, q) => p[0] - q[0])
    .slice(0, n)
    .map(q => q[1]);
};
const own = C => Object.getOwnPropertyNames(C.prototype).filter(n => n !== 'constructor');
function noCall(word) {
  const flat = own(Kit),
    solid = own(Scene3),
    as = MEANT[word] || (flat.includes(word) || solid.includes(word) ? word : like(word, [...flat, ...solid], 1)[0]);
  if (!as) return `There is no call named ${word}.`;
  const where = solid.includes(as) && !flat.includes(as) ? 's' : 'd',
    use = CALLS[as] || `${where}.${as}(...)`;
  return as === word
    ? `${word} is called on the wrong thing. 3D calls go on s, inside d.scene3; 2D calls go on d. Write ${use}.`
    : `There is no call named ${word}. Write ${use}.`;
}
/** An error as { line, msg }. */
export function plain(e, file) {
  const name = path.basename(file),
    text = e.message || String(e),
    bad = e.errors?.[0];
  if (bad?.location)
    return { line: bad.location.line, msg: `${bad.text}, near: ${bad.location.lineText.trim().slice(0, 80)}` };
  const at = String(e.stack || '')
      .split('\n')
      .find(l => l.includes(name + ':') || l.includes(name + '?')),
    line = +at?.slice(at.lastIndexOf(name)).match(/^[^:]*:(\d+)/)?.[1] || 0,
    call = text.match(/\.?(\w+) is not a function/);
  if (call) return { line, msg: noCall(call[1]) };
  const gone = text.match(/Cannot find module '([^']+)'/);
  if (gone)
    return {
      line,
      msg: `It imports ${gone[1]}, which is not there. Helpers such as circle and linkOutline need no import: const { circle } = d.h;`,
    };
  const free = text.match(/^(\w+) is not defined/);
  if (free && free[1] in HELP)
    return { line, msg: `${free[1]} is a helper. Put this first inside the drawing: const { ${free[1]} } = d.h;` };
  return { line, msg: text };
}
export const where = (file, line) => `${path.basename(file)}${line ? ':' + line : ''}`;
