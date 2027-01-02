import network from '../../examples/neural-network.mjs';
import { paper, ink, chalk, slate, svg } from './marks.mjs';

/** The neural network example, signal all the way through, without its title, notes and layer names. */
export function picture(theme) {
  return d => {
    d.setup({ theme, bg: theme === 'dark' ? slate : paper, pad: 8, message: 'A neural network reading a 3.' });
    const over = (o, own) =>
      new Proxy(o, { get: (t, k) => own[k] ?? (typeof t[k] === 'function' ? t[k].bind(t) : t[k]) });
    const skip = () => {};
    network(
      over(d, {
        setup: skip,
        title: skip,
        notes: skip,
        scene3: (o, f) =>
          d.scene3({ ...o, fit: [0, 0, 760, 640], yaw: 53, pitch: 13 }, s =>
            f(over(s, { tag: (at, words, o) => / /.test(words) || s.tag(at, words, o) })),
          ),
      }),
      { signal: 3, digit: 3 },
    );
  };
}

export function banner(theme, artSvg, word, social = false) {
  const dark = theme === 'dark',
    color = dark ? chalk : ink,
    blue = dark ? '#81c7ff' : '#1967ac';
  const w = social ? 1280 : 1191,
    h = social ? 640 : 552,
    x = social ? 64 : 44,
    y = social ? 64 : 20;
  const lines = ['Stop reading', 'AI responses.', 'Make it', 'draw instead.'];
  const title = `<g transform="translate(${x} ${y})">
    <g transform="translate(-2 24)">${word.mark}</g>
    <svg x="109" y="48" width="430" height="98" viewBox="0 0 ${word.width} ${word.height}" preserveAspectRatio="xMinYMin meet">${word.svg}</svg>
    ${lines.map((line, i) => `<text x="0" y="${228 + i * 70 + (i > 1 ? 14 : 0)}" font-size="66" fill="${i > 1 ? blue : color}">${line}</text>`).join('')}
    <path d="M3 469C42 464 105 463 148 466" fill="none" stroke="${dark ? '#ff9d5c' : '#e8590c'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
  const artWidth = social ? 660 : 640;
  return svg(
    w,
    h,
    `<rect width="100%" height="100%" fill="${dark ? slate : paper}"/>
    <image x="${w - artWidth - (social ? 52 : 32)}" y="${y}" width="${artWidth}" height="512" href="data:image/svg+xml;base64,${artSvg}"/>
    ${title}`,
    social ? w : w * 2,
    social ? h : h * 2,
  );
}
