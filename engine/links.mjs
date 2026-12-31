// Where arrows start, turn and end. Pure, so the drawing script and the animation player place them the same way.
const mid = (b, s) =>
  ({
    left: [b.x, b.y + b.height / 2],
    right: [b.x + b.width, b.y + b.height / 2],
    top: [b.x + b.width / 2, b.y],
    bottom: [b.x + b.width / 2, b.y + b.height],
  })[s];
const facing = (a, b) => {
  const dx = b[0] - a.x - a.width / 2,
    dy = b[1] - a.y - a.height / 2;
  return Math.abs(dx) / a.width > Math.abs(dy) / a.height ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'bottom' : 'top';
};
const OFF = { left: [-8, 0], right: [8, 0], top: [0, -8], bottom: [0, 8] },
  flat = s => s === 'left' || s === 'right';
/** Right-angle path between two side points: one corner if the sides are perpendicular, two if they are parallel. */
export function elbow(a, s, b, t) {
  if (flat(s) !== flat(t)) return [flat(s) ? [b[0], a[1]] : [a[0], b[1]]];
  if (flat(s)) {
    if (Math.abs(a[1] - b[1]) < 1) return [];
    const x = (a[0] + b[0]) / 2;
    return [
      [x, a[1]],
      [x, b[1]],
    ];
  }
  if (Math.abs(a[0] - b[0]) < 1) return [];
  const y = (a[1] + b[1]) / 2;
  return [
    [a[0], y],
    [b[0], y],
  ];
}
/** All the points of an attached arrow. by: elements by id. */
export function linkPoints({ id, from, to, via, sides, route }, by) {
  const A = by[from],
    B = by[to];
  if (!A || !B) throw Error(`${id}: no element called "${A ? to : from}"`);
  const V = via || [],
    c = z => [z.x + z.width / 2, z.y + z.height / 2],
    s = sides?.[0] || facing(A, V[0] || c(B)),
    t = sides?.[1] || facing(B, V.at(-1) || c(A)),
    out = (z, k) => {
      const m = mid(z, k);
      return [m[0] + OFF[k][0], m[1] + OFF[k][1]];
    },
    a = out(A, s),
    b = out(B, t);
  return [a, ...(route === 'elbow' ? elbow(a, s, b, t) : V), b];
}
