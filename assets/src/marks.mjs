// The mark is a drawing like any other: a ball on a cube on a drum, by the engine itself.
export const paper = '#fffaf0',
  ink = '#202124',
  chalk = '#fff9e9',
  slate = '#191b20';
export const svg = (w, h, body, width = w, height = h) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${width}" height="${height}">${body}</svg>`;
/** width: 3 to look at, 9 to survive a browser tab. */
export const stack =
  (theme = 'light', width = 3) =>
  d => {
    d.setup({ theme, bg: theme === 'dark' ? slate : paper, pad: 6, message: 'Simple solids, stacked.' });
    d.scene3({ yaw: 38, pitch: 24, fit: [40, 40, 520, 520] }, s => {
      const o = (fill, name) => ({ fill, name, width });
      s.cyl('z', [0, 0], 2.4, 0, 1.3, o('#5aa9f8', 'drum'));
      s.box(-1.45, -1.45, 1.3, 2.9, 2.9, 2.2, o('#ffcf46', 'cube'));
      s.ball(0, 0, 4.85, 1.35, o('#ff7b7b', 'ball'));
    });
  };
