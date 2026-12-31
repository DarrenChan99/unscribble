import jet from '../../examples/jet-engine.mjs';
import { bare } from '../../engine/bare.mjs';
import { paper, ink, chalk, slate, svg } from './marks.mjs';

export function engine(theme) {
  return d => {
    d.setup({ theme, bg: theme === 'dark' ? slate : paper, pad: 8, message: 'A jet engine pulled apart.' });
    bare(d, jet, { open: 100 }, { fit: [0, 0, 760, 640], yaw: 38, pitch: 16 });
  };
}

export function banner(theme, jetSvg, word, social = false) {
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
    <path d="M2 469C38 462 92 460 150 463C112 466 72 470 40 476" fill="none" stroke="${dark ? '#ff9d5c' : '#e8590c'}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
  const jetWidth = social ? 615 : 590;
  return svg(
    w,
    h,
    `<rect width="100%" height="100%" fill="${dark ? slate : paper}"/>${title}
    <image x="${w - jetWidth - (social ? 52 : 32)}" y="${y}" width="${jetWidth}" height="512" href="data:image/svg+xml;base64,${jetSvg}"/>`,
    social ? w : w * 2,
    social ? h : h * 2,
  );
}
