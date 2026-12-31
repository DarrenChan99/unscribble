// The speed card. Every number comes from bench/results.json: node assets/src/speed-card.mjs.
import fs from 'node:fs';
const { rows, machine } = JSON.parse(fs.readFileSync(new URL('../../bench/results.json', import.meta.url)));
const show = [
  ['debug-flow', 'Flowchart', 'gray'],
  ['robot-arm', 'Robot arm', 'gray'],
  ['dna', 'DNA, unzipping', 'gray'],
  ['watch', 'Mechanical watch', 'gray'],
  ['jet-engine', 'Jet engine, cut open', 'blue'],
  ['heart', 'Human heart, cut open', 'gray'],
];
export default d => {
  const worst = Math.max(...Object.values(rows).map(r => r.median));
  if (!Number.isFinite(worst) || worst <= 0) throw Error('Missing benchmark medians');
  const seconds = Math.floor(worst / 1000) + 1;
  d.setup({
    message: `Every example has a median time below ${seconds} s.`,
    rules: { maxColors: 20, showWidth: 1600, minText: 10 },
  });
  d.text(40, 66, `<${seconds} s`, { size: 140 });
  d.text(48, 246, 'from file to picture', { size: 26 });
  d.text(
    48,
    292,
    `${Object.keys(rows).length} examples on ${machine.split(',')[0]},\nmiddle of 5 runs. The time your\nagent takes to write it is extra.`,
    { size: 19, color: 'mute' },
  );
  d.line(
    [
      [452, 40],
      [452, 392],
    ],
    { strokeColor: '#adb5bd', strokeWidth: 1 },
  );
  show.forEach(([k, words, fill], i) => {
    const y = 50 + i * 58,
      hot = fill === 'blue',
      L = (rows[k].median / (1000 * seconds)) * 440;
    d.text(492, y + 6, words, { size: 22, ...(hot ? { color: 'blue' } : {}) });
    d.poly(
      [
        [742, y],
        [742 + L, y],
        [742 + L, y + 34],
        [742, y + 34],
      ],
      { fill, ...(hot ? {} : { hatch: true }) },
    );
    d.text(1190, y + 6, `${(rows[k].median / 1000).toFixed(2)} s`, { size: 22, ...(hot ? { color: 'blue' } : {}) });
  });
};
