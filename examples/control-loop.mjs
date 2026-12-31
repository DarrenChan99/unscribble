// Cascade control of a lift: the outer loop asks for a speed, the inner loop makes it happen.
export default d => {
  const c = d.setup({ message: 'The outer position loop asks for a speed. The inner speed loop turns that into motor power. The inner loop must be the faster one.' });
  d.title('Two loops: position asks, speed delivers');
  const y = 210, h = 80, sum = (id, x) => d.ellipse(id, x, y + 8, 64, 64, 'Σ', { size: 26, fill: c.bg });
  d.zone('inner', 456, 120, 504, 270, 'inner loop, fast', { strokeColor: c.accent });
  d.text(40, y + 28, 'target\nheight', { size: 18, color: c.mute });
  sum('s1', 150);
  d.box('pos', 262, y, 150, h, 'Position\ncontroller');
  sum('s2', 490);
  d.box('vel', 602, y, 130, h, 'Speed\ncontroller', { fill: c.accentSoft });
  d.box('motor', 800, y, 130, h, 'Motor');
  d.box('lift', 1010, y, 120, h, 'Lift');
  d.freeArrow([[106, y + 40], [142, y + 40]]);
  d.arrow('s1', 'pos', { sides: ['right', 'left'] });
  d.arrow('pos', 's2', { sides: ['right', 'left'] });
  d.arrow('s2', 'vel', { sides: ['right', 'left'] });
  d.arrow('vel', 'motor', { sides: ['right', 'left'] });
  d.arrow('motor', 'lift', { sides: ['right', 'left'] });
  d.arrow('motor', 's2', { sides: ['bottom', 'bottom'], via: [[865, 345], [522, 345]], strokeColor: c.accent });
  d.text(694, 352, 'measured speed', { size: 18, color: c.accent, align: 'center' });
  d.arrow('lift', 's1', { sides: ['bottom', 'bottom'], via: [[1070, 440], [182, 440]] });
  d.text(620, 448, 'measured height', { size: 18, align: 'center' });
  // signs sit beside the arrowhead they belong to
  for (const [x, yy, s] of [[128, 212, '+'], [194, 288, '−'], [468, 212, '+'], [534, 288, '−']]) d.text(x, yy, s, { size: 22 });
  d.math(337, 158, 'v^{*} = k_p\\,(h^{*}-h)', { size: 22 });
  d.math(667, 158, 'u = k_v\\,v^{*} + k_{p,v}\\,(v^{*}-v)', { size: 20, on: ['inner'] });
  d.text(40, 500, 'Tune the inner loop first. If it is slow, the outer loop waits on it and the lift swings.', { size: 20 });
};
