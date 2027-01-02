// Option names people guess. A near miss is used as meant, and the checker says the right name. One that means nothing is named too.
const SOLID = ['name', 'fill', 'stroke', 'back', 'label', 'note', 'side', 'color', 'cut', 'width', 'plain'],
  INK = [
    'color',
    'width',
    'dash',
    'hidden',
    'arrow',
    'smooth',
    'strokeColor',
    'strokeWidth',
    'strokeStyle',
    'roughness',
    'opacity',
    'seed',
  ],
  CYL = [...SOLID, 'bore', 'holes', 'smooth'];
export const OPTIONS = {
  scene3: ['at', 'scale', 'fit', 'yaw', 'pitch', 'light', 'persp', 'cut', 'flip', 'ground', 'shadow', 'labelSize'],
  box: CYL,
  prism: CYL,
  cyl: CYL,
  gear: [...CYL, 'turn', 'ring'],
  mesh: [...CYL, 'turn', 'ring'],
  rod: CYL,
  bolt: CYL,
  cycloid: [...CYL, 'pins', 'R', 'pinR', 'e', 'turn'],
  bearing: [...SOLID, 'n', 'balls'],
  lathe: [...SOLID, 'axis', 'at', 'n'],
  limb: [...SOLID, 'n'],
  tube: [...SOLID, 'n'],
  ball: [...SOLID, 'u', 'v', 'grid', 'gridColor', 'solid'],
  surf: [...SOLID, 'u', 'v', 'grid', 'gridColor', 'solid'],
  graph: [...SOLID, 'x', 'y', 'steps', 'grid', 'gridColor'],
  dots: ['r', 'name', 'color', 'fill'],
  vec: [...SOLID, 'r'],
  axes: ['names', 'color', 'r', 'at'],
  line: INK,
  path: INK,
  arrow: INK,
  spin: INK,
  spiral: INK,
  tag: ['dx', 'dy', 'color', 'size', 'hide'],
  label: ['note', 'color', 'side', 'size', 'part'],
  in: ['at', 'rot'],
};
const MEAN = {
  colour: 'color',
  colors: 'color',
  fillcolor: 'fill',
  fillcolour: 'fill',
  background: 'fill',
  backgroundcolor: 'fill',
  bg: 'fill',
  material: 'fill',
  linewidth: 'width',
  strokewidth: 'width',
  thickness: 'width',
  stroke_width: 'width',
  dashed: 'dash',
  id: 'name',
  part: 'name',
  title: 'label',
  text: 'label',
  caption: 'note',
  description: 'note',
  subtitle: 'note',
  sub: 'note',
  position: 'at',
  pos: 'at',
  origin: 'at',
  center: 'at',
  offset: 'at',
  translate: 'at',
  rotate: 'rot',
  rotation: 'rot',
  angle: 'turn',
  phase: 'turn',
  hole: 'bore',
  innerradius: 'bore',
  inner: 'bore',
  segments: 'n',
  count: 'n',
  azimuth: 'yaw',
  azim: 'yaw',
  elevation: 'pitch',
  elev: 'pitch',
  tilt: 'pitch',
  perspective: 'persp',
  cutaway: 'cut',
  clip: 'cut',
  section: 'cut',
  slice: 'cut',
  floor: 'ground',
  bounds: 'fit',
  area: 'fit',
  align: 'side',
  placement: 'side',
  fontsize: 'size',
  arrowhead: 'arrow',
  type: 'color',
};
/** The options as meant. Names that were wrong go to meta.tips if they were understood, else to meta.slips. */
export function options(call, o, meta) {
  const warn = w => (meta.tips ??= []).push(w),
    lost = w => (meta.slips ??= []).push(w);
  const can = OPTIONS[call];
  if (!can || !o || typeof o !== 'object') return o;
  let fixed = null;
  for (const k of Object.keys(o))
    if (!can.includes(k)) {
      const m = MEAN[k.toLowerCase()],
        to = can.includes(m) ? m : can.find(c => c.toLowerCase() === k.toLowerCase());
      fixed ??= { ...o };
      if (to) {
        delete fixed[k];
        if (!(to in fixed)) fixed[to] = o[k];
        warn(`${call}: write ${to}, not ${k}. It was used as ${to}.`);
      } else lost(`${call} has no option called ${k}, so it did nothing. It takes ${can.slice(0, 12).join(', ')}.`);
    }
  return fixed || o;
}
