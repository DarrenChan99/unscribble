// Writing files without losing someone's work. Every file we make carries a hash of itself. A file without one, or with a wrong one, is somebody's: it is moved to name.yours.ext first.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const sha = b => crypto.createHash('sha1').update(b).digest('hex'),
  NOTE = /<!-- drawn ([0-9a-f]{40}) -->/,
  KEY = Buffer.from('tEXtdrawn\0');
const crc = b => {
  let c = ~0;
  for (const x of b) {
    c ^= x;
    for (let k = 0; k < 8; k++) c = c & 1 ? (c >>> 1) ^ 0xedb88320 : c >>> 1;
  }
  return ~c >>> 0;
};
const KINDS = {
  // all that is in the file counts: words, pictures and page settings
  excalidraw: {
    mark: s => {
      const o = JSON.parse(s);
      delete o.asDrawn;
      return String(s).replace('{', `{\n  "asDrawn": "${sha(JSON.stringify(o))}",`);
    },
    ours: b => {
      try {
        const { asDrawn, ...o } = JSON.parse(b);
        return asDrawn === sha(JSON.stringify(o));
      } catch {
        return false;
      }
    },
  },
  text: {
    mark: s => {
      s = String(s);
      return `${s}${/\n$/.test(s) ? '' : '\n'}<!-- drawn ${sha(s.trimEnd())} -->\n`;
    },
    ours: b => {
      const s = String(b),
        m = s.match(NOTE);
      return !!m && m[1] === sha(s.replace(m[0], '').trimEnd());
    },
  },
  // a text chunk just before the last 12 bytes, where a PNG ends
  png: {
    mark: b => {
      const body = Buffer.concat([KEY, Buffer.from(sha(b))]),
        n = Buffer.alloc(4),
        c = Buffer.alloc(4);
      n.writeUInt32BE(body.length - 4);
      c.writeUInt32BE(crc(body));
      return Buffer.concat([b.subarray(0, -12), n, body, c, b.subarray(-12)]);
    },
    ours: b => {
      const i = b.lastIndexOf(KEY) - 4;
      return i > 0 && String(b.subarray(i + 14, i + 54)) === sha(Buffer.concat([b.subarray(0, i), b.subarray(i + 58)]));
    },
  },
};
/** Write a file we made. Returns where someone's file that was there went, or null. */
export function put(to, what) {
  const kind = KINDS[path.extname(to).slice(1)] || KINDS.text;
  let kept = null;
  if (fs.existsSync(to) && !kind.ours(fs.readFileSync(to))) {
    const ext = to.match(/((\.view|\.turns|\.crop|\.compare)?\.\w+)$/)[0],
      base = to.slice(0, -ext.length);
    let n = 1;
    do kept = `${base}.yours${n > 1 ? '-' + n : ''}${ext}`;
    while (n++ && fs.existsSync(kept));
    fs.renameSync(to, kept);
  }
  swap(to, kind.mark(what));
  return kept;
}
/** Replace a file in one step, so a crash or a full disk never leaves half of one. */
export function swap(to, what, mode) {
  const tmp = `${to}.${process.pid}.tmp`;
  try {
    fs.writeFileSync(tmp, what, mode ? { mode } : {});
    fs.renameSync(tmp, to);
  } catch (e) {
    fs.rmSync(tmp, { force: true });
    throw e;
  }
}
