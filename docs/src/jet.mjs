/** The jet engine without its arrows, but with its center line at every setting: on this page that line is the first thing drawn. */
export const bareJet = (s, v) => {
  const t = v.open / 100;
  s.path([
    [-80 - 80 * t, 0, -70 * t],
    [240 + 135 * t, 0, -70 * t],
  ]);
};
