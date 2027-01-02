// The page itself: turns a drawing (SVG) into pixels that look put down on paper. The background is drawn and textured once and kept; each frame only draws what moves and lays it on top.
import zlib from 'node:zlib';
const PAPER = [255, 250, 240],
  h = (x, y) => {
    let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
/** How much bare paper shows through the ink at each pixel, 0 to 255: bumps a few pixels wide, plus fine grain. */
const grain = (w, height, k) => {
  const g = new Uint8Array(w * height),
    soft = (x, y, s) => {
      x /= s;
      y /= s;
      const i = Math.floor(x),
        j = Math.floor(y),
        u = x - i,
        v = y - j;
      return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v;
    };
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < w; x++, i++) {
      const X = x * k,
        Y = y * k,
        n = 0.5 * soft(X, Y, 1.5) + 0.3 * soft(X + 90, Y, 3.4) + 0.2 * h(x, y);
      g[i] = Math.max(0, Math.min(80, 10 + (n - 0.5) * 200));
    }
  return g;
};
const kept = new Map(),
  once = (key, make) => {
    if (!kept.has(key)) kept.set(key, make());
    return kept.get(key);
  };
const tooth = (w, height, k) => once(`g${w}x${height}`, () => grain(w, height, k));
const lay = (img, w, height, under, k) => {
  const g = tooth(w, height, k),
    out = Buffer.from(under),
    a = img;
  for (let i = 0, p = 0; p < a.length; i++, p += 4) {
    const A = a[p + 3];
    if (!A) continue;
    const t = g[i],
      q = 255 - A;
    for (let c = 0; c < 3; c++)
      out[p + c] = Math.min(
        255,
        a[p + c] + ((((PAPER[c] * A) / 255 - a[p + c]) * t) >> 8) + (((under[p + c] * q) / 255) | 0),
      );
  }
  return out;
};
const bare = (w, height, k) =>
  once(`p${w}x${height}`, () => {
    const g = tooth(w, height, k),
      out = Buffer.alloc(w * height * 4);
    for (let i = 0; i < g.length; i++) {
      const d = (g[i] - 10) >> 3;
      for (let c = 0; c < 3; c++) out[i * 4 + c] = Math.min(255, PAPER[c] - 5 + d);
      out[i * 4 + 3] = 255;
    }
    return out;
  });
/** For video. back: [key, svg]. The key names a background, so it is only drawn the first time. */
export const paper =
  render =>
  ([key, back], front, scale) => {
    const w = Math.round(540 * scale),
      height = Math.round(960 * scale),
      k = 1 / scale,
      under = once(`b${w}${key}`, () => {
        for (const k of kept.keys())
          if (k[0] === 'b' && kept.size > 14) {
            kept.delete(k);
            break;
          }
        return lay(render(back(), scale), w, height, bare(w, height, k), k);
      }),
      pixels = lay(render(front, scale), w, height, under, k);
    return { pixels, asPng: () => png(pixels, w, height) };
  };
/** One still picture put on paper: layers of pixels, bottom first. unit: how many drawing units a pixel is. */
export const still = (layers, w, height, unit) =>
  png(
    layers.reduce((under, l) => lay(l, w, height, under, unit), bare(w, height, unit)),
    w,
    height,
  );
const png = (px, w, height) => {
  const raw = Buffer.alloc(height * (w * 4 + 1));
  for (let y = 0; y < height; y++) px.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const part = (t, d) => {
      const b = Buffer.concat([Buffer.from(t), d]),
        o = Buffer.alloc(b.length + 8);
      o.writeUInt32BE(d.length);
      b.copy(o, 4);
      o.writeUInt32BE(zlib.crc32(b), b.length + 4);
      return o;
    },
    head = Buffer.alloc(13);
  head.writeUInt32BE(w);
  head.writeUInt32BE(height, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    part('IHDR', head),
    part('IDAT', zlib.deflateSync(raw, { level: 3 })),
    part('IEND', Buffer.alloc(0)),
  ]);
};
