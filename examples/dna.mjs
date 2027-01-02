// DNA being copied. Real proportions: 10.5 pairs per turn, 3.4 A per pair, radius 10 A, right-handed.
export const vars = { open: { min: 0, max: 16, step: 1, value: 11, label: 'Unzip and copy', unit: ' pairs' } };

const SEQ = 'TACGGATCAGTCCATGACGTTAC'; // left old strand, bottom to top
const MATE = { A: 'T', T: 'A', G: 'C', C: 'G' };
const COL = { A: 'red', T: 'yellow', G: 'blue', C: 'green' };
const R = 10,
  RISE = 3.4,
  STEP = (2 * Math.PI) / 10.5,
  OFF = (144 * Math.PI) / 180,
  GAP = 3;
const N = SEQ.length;

export default (d, v) => {
  const fork = N - 1 - v.open;
  d.setup({ message: 'Each letter fits only one partner, so either strand alone is enough to rebuild the other.' });
  d.title('DNA: one strand is enough to rebuild the other');

  // The helix below the fork turns as it unzips, so the strands always part left and right.
  const ang = k => (-162 * Math.PI) / 180 + (k - fork) * STEP;
  const away = k => {
    const t = Math.min(1, Math.max(0, (k - fork) / 5));
    return 16 * t * t * (3 - 2 * t) + Math.max(0, k - fork - 5) * 0.4;
  };
  const at = (k, side, strand) => {
    // side -1 left copy, 1 right copy
    const a = ang(k) + (strand ? OFF : 0);
    return [side * away(k) + R * Math.cos(a), R * Math.sin(a), k * RISE];
  };
  const mix = (p, q, t) => p.map((c, i) => c + (q[i] - c) * t);
  const run = (from, to, side, strand) => {
    const n = Math.max(2, Math.round((to - from) * 4));
    return Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n, side, strand));
  };
  const first = fork + GAP,
    top = N - 0.5;

  d.scene3({ yaw: 0, pitch: 14, fit: [30, 95, 720, 690] }, s => {
    s.tube(run(-0.5, top, -1, 0), 1.35, { name: 'oldL', fill: 'gray' });
    s.tube(run(-0.5, top, 1, 1), 1.35, { name: 'oldR', fill: 'gray' });
    if (first < N) {
      s.tube(run(first - 0.4, top, -1, 1), 1.35, { name: 'newL', fill: 'violet' });
      s.tube(run(first - 0.4, top, 1, 0), 1.35, { name: 'newR', fill: 'violet' });
    }
    const rung = (k, side, l, r) => {
      // A and G are the bigger letters
      const p = at(k, side, 0),
        q = at(k, side, 1),
        a = SEQ[k],
        b = MATE[a];
      const m = 'AG'.includes(a) ? 0.58 : 0.42;
      if (l) s.rod(p, mix(p, q, m - 0.015), 1.0, { name: `l${k}${side}`, fill: COL[a] });
      if (r) s.rod(q, mix(p, q, m + 0.015), 1.0, { name: `r${k}${side}`, fill: COL[b] });
    };
    for (let k = 0; k < N; k++) {
      if (k <= fork) rung(k, 1, true, true);
      else {
        rung(k, -1, true, k >= first);
        rung(k, 1, k >= first, true);
      }
    }
    s.label('oldL', 'Old strand', { color: 'gray' });
    if (first < N) s.label('newR', 'New strand', { color: 'violet' });
    if (v.open > 1) s.label([away(fork + 1) + 7, 0, (fork + 1) * RISE], 'Unzips here', { color: 'ink' });
  });

  // Flat key: the two pairs, bumps matching sockets.
  const x = 800,
    half = (y, w, a, b, n) => {
      const h = 70,
        X = x + w,
        g = 26,
        W = 250 - w - g;
      d.box(a + y, x, y, w, h, a, { fill: COL[a], size: 32 });
      d.box(b + y, X + g, y, W, h, b, { fill: COL[b], size: 32 });
      for (let i = 0; i < n; i++) {
        const yy = y + h / 2 + (i - (n - 1) / 2) * 18;
        d.line(
          [
            [X + 3, yy],
            [X + g - 3, yy],
          ],
          { width: 3 },
        );
      }
    };
  d.text(x, 190, 'Only two pairs fit', { size: 24 });
  half(235, 130, 'A', 'T', 2);
  d.text(x, 312, 'held by 2 weak bonds', { size: 18, color: 'mute' });
  half(365, 130, 'G', 'C', 3);
  d.text(x, 442, 'held by 3 weak bonds', { size: 18, color: 'mute' });

  // Worked example: read the old letters, and the new ones are forced.
  d.text(x, 505, 'So one strand gives the other', { size: 24 });
  [...'TACG'].forEach((c, i) => {
    const X = x + i * 65;
    d.box('old' + i, X, 548, 48, 46, c, { fill: COL[c], size: 26 });
    d.line(
      [
        [X + 24, 597],
        [X + 24, 613],
      ],
      { width: 3 },
    );
    d.box('new' + i, X, 616, 48, 46, MATE[c], { fill: COL[MATE[c]], size: 26 });
  });
  d.text(x + 270, 560, 'old', { size: 20, color: 'gray' });
  d.text(x + 270, 628, 'new', { size: 20, color: 'violet' });

  d.notes([
    {
      head: 'Pair',
      text: 'A fits only T, and G fits only C. One big letter with one small one, so every rung is the same width.',
      color: 'blue',
    },
    {
      head: 'Unzip',
      text: 'The bonds between letters are weak, so the cell can pull the two strands apart without breaking either one.',
    },
    {
      head: 'Copy',
      text: 'Each old strand picks up matching letters. One helix becomes two, both the same as the first. (Simplified.)',
      color: 'violet',
    },
  ]);
};
