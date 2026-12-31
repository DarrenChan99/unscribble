import { ICONS } from '../../engine/props.mjs';
export default d => {
  d.setup({ message: 'Every icon and prop.', rules: { maxColors: 20 } });
  d.title('Things you can place');
  const c = ['yellow', 'blue', 'green', 'red', 'violet', 'gray'];
  Object.keys(ICONS).forEach((n, i) => {
    const x = 90 + (i % 7) * 145,
      y = 150 + Math.floor(i / 7) * 135;
    d.icon(n, x, y, 78, { fill: c[i % 6] });
    d.text(x, y + 48, n, { size: 18, align: 'center' });
  });
  ['rack', 'laptop', 'phone', 'disks'].forEach((n, i) => {
    d.scene3({ yaw: 26, pitch: 18, fit: [60 + i * 255, 620, 200, 200] }, s => s.prop(n));
    d.text(160 + i * 255, 830, n, { align: 'center' });
  });
};
