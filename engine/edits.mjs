// Small changes on top of a drawing, saved in the drawing file as `export const edits = { fan: { color: 'blue' } }`. Runs in the page too.
/** A drawing file as { fn, vars }, with its edits in place. */
export function opened(mod) {
  const E = mod.edits,
    S = E?.sliders || {};
  if (typeof mod.default !== 'function') throw Error('A drawing file needs `export default d => { ... }`.');
  return {
    fn: E
      ? (d, v) => {
          d.edits = E;
          return mod.default(d, v);
        }
      : mod.default,
    vars:
      mod.vars && Object.fromEntries(Object.entries(mod.vars).map(([k, o]) => [k, k in S ? { ...o, value: S[k] } : o])),
  };
}
/** What each kind of thing lets you change. `parts` lists the names, `edit` checks against this. */
export const CAN = {
  part: ['color', 'fill', 'text', 'note', 'side', 'labelcolor', 'stroke', 'move', 'cut', 'hide', 'dx', 'dy'],
  label: ['text', 'note', 'color', 'side', 'size', 'hide', 'dx', 'dy'],
  view: ['yaw', 'pitch', 'cut', 'fit', 'ground', 'shadow', 'light', 'persp', 'labelSize', 'flip'],
  shape: ['text', 'color', 'fill', 'size', 'x', 'y', 'w', 'h', 'dx', 'dy', 'hide'],
  words: ['text', 'color', 'size', 'side', 'dx', 'dy', 'hide'],
  note: ['head', 'text', 'tex', 'color', 'hide'],
  arrow: ['text', 'color', 'width', 'dash', 'sides', 'route', 'via', 'hide'],
  dots: ['color', 'fill', 'hide'],
  icon: ['color', 'fill', 'dx', 'dy', 'hide'],
};
const HALF = {
  front: [0, -1, 0],
  back: [0, 1, 0],
  left: [-1, 0, 0],
  right: [1, 0, 0],
  top: [0, 0, 1],
  bottom: [0, 0, -1],
};
/** cut: 'front' takes off that half of the model, through its middle. */
export function halfCut(cut, middle) {
  if (typeof cut !== 'string') return cut || undefined;
  if (cut === 'none') return undefined;
  const n = HALF[cut];
  if (!n) throw Error(`cut takes ${Object.keys(HALF).join(', ')}, none, or [nx, ny, nz, k]. Got "${cut}".`);
  const m = middle();
  return [...n, n[0] * m[0] + n[1] * m[1] + n[2] * m[2]];
}
