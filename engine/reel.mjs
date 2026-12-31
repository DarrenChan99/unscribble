// A vertical video, 1080 x 1920, drawn on paper: one file in, the video, its cover and its caption out. No browser.
//   unscribble reel my.mjs --look    a sheet with the end of every step, and what to fix
//   unscribble reel my.mjs           the video, in out/my/
// How to write one: skills/explain/references/reel.md
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import module, { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { execFile, execFileSync, spawn, spawnSync } from 'node:child_process';
import { able, fonts } from './quick.mjs';
import { ready, RT, req } from './draw.mjs';
import { FX } from './fx.mjs';
import { backdrop } from './back.mjs';
import { paper } from './paper.mjs';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
const HERE = path.dirname(fileURLToPath(import.meta.url));
/** Lines of about the same length, so no word is left alone. */
let measure, wrap;
const even = (text, room, z) => {
  const n = wrap(text, room, z).split('\n').length;
  let w = room;
  while (n > 1 && w > 60 && wrap(text, w - 8, z).split('\n').length === n) w -= 8;
  return wrap(text, w, z).split('\n');
};
export const W = 540,
  H = 960,
  FPS = 30,
  SAFE = { top: 108, bottom: 770, left: 30, right: 480 }; // half of 1080 x 1920. Outside SAFE, Instagram puts its own buttons and words
const ease = u => u * u * (3 - 2 * u),
  clamp = x => Math.max(0, Math.min(1, x)),
  words = s => s.split(/\s+/).filter(Boolean);

/** What every variable is at time t. A beat's `from` is a cut. Its `to` runs over the whole beat, or over its first `dur` seconds. */
function at(reel, T, t) {
  const v = { ...reel.vars };
  let i = 0;
  for (; i < T.length; i++) {
    const b = reel.beats[i],
      u = clamp((t - T[i].from) / (b.dur || T[i].len));
    if (t >= T[i].from) Object.assign(v, b.from);
    for (const k in b.to) v[k] += (b.to[k] - v[k]) * (b.steady ? u : ease(u));
    if (t < T[i].from + T[i].len) break;
  }
  i = Math.min(i, T.length - 1);
  const name = n => (typeof n === 'number' ? n : reel.beats.findIndex(b => b.id === n));
  return {
    v,
    b: {
      i,
      id: reel.beats[i].id,
      t: t - T[i].from,
      len: T[i].len,
      since: n => clamp((t - T[name(n)].from) / 0.5),
      until: n => 1 - clamp((t - T[name(n)].from) / 0.3),
    },
  };
}
// ---- the words. One look for every reel: ink, a yellow marker, a red pen
const INK = '#1e1e1e',
  CREAM = '#fff8e8',
  MARK = '#ffd43b',
  PEN = '#e03131',
  esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'),
  out3 = u => 1 - (1 - clamp(u)) ** 3;
const type = (x, y, t, z, fill = INK, more = '', halo = false) =>
  (halo
    ? `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${z.toFixed(1)}" fill="${CREAM}" stroke="${CREAM}" stroke-width="${(z * 0.34).toFixed(1)}" stroke-linejoin="round" ${more}>${esc(t)}</text>`
    : '') +
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${z.toFixed(1)}" fill="${fill}" stroke="${fill}" stroke-width="${(z * 0.042).toFixed(2)}" stroke-linejoin="round" ${more}>${esc(t)}</text>`; // the outline makes the handwriting bold
/** A marker swipe behind a word, u of the way across. Slightly crooked, like a real one. */
const swipe = (x, y, w, z, u) => {
  if (u <= 0) return '';
  const a = x - z * 0.16,
    e = a + (w + z * 0.32) * u,
    k = z * 0.05;
  return `<path fill="${MARK}" d="M${a} ${y - z * 0.66}L${e} ${y - z * 0.72 - k}L${e + k * 2} ${y - z * 0.2}L${e - k} ${y + z * 0.2}L${a + k} ${y + z * 0.26}L${a - k * 2} ${y - z * 0.15}Z"/>`;
};
const strike = (x, y, w, z, u) =>
  u <= 0
    ? ''
    : `<path fill="none" stroke="${PEN}" stroke-width="${z * 0.11}" stroke-linecap="round" d="M${x - z * 0.12} ${y - z * 0.2}Q${x + w * u * 0.5} ${y - z * 0.42} ${x + (w + z * 0.24) * u - z * 0.12} ${y - z * 0.3}"/>`;
/** "*word*" gets the marker and "~word~" the red pen. Returns [{ t, how }] for each line. */
const parse = l =>
  l
    .split(/(\*[^*]+\*|~[^~]+~)/)
    .filter(Boolean)
    .map(t =>
      t[0] === '*' ? { t: t.slice(1, -1), how: '*' } : t[0] === '~' ? { t: t.slice(1, -1), how: '~' } : { t },
    );
function lettering(beat, b, T, first, last) {
  let svg = '',
    top = '';
  // the title: a few big words that make you want the next second
  if (beat.show) {
    const lines = beat.show.split('\n').map(parse),
      plain = lines.map(l => l.map(q => q.t).join('')),
      want = beat.size || (first ? 58 : 48),
      z = Math.min(want, ...plain.map(p => (want * 476) / measure(p, want)));
    lines.forEach((l, r) => {
      const y = SAFE.top + z * 0.95 + r * z * 1.17,
        come = first ? 1 : out3((b.t - r * 0.09) / 0.28);
      let x = W / 2 - measure(plain[r], z) / 2;
      for (const q of l) {
        const lead = q.t.length - q.t.trimStart().length,
          w = measure(q.t.trim(), z),
          X = x + measure(q.t.slice(0, lead), z),
          u = out3((b.t - (first ? 0 : 0.3) - r * 0.12) / 0.35);
        if (q.how === '*') top += swipe(X, y, w, z, first ? 1 : u);
        top += type(X, y + (1 - come) * 14, q.t.trim(), z, INK, `opacity="${come.toFixed(2)}"`, q.how !== '*');
        if (q.how === '~') top += strike(X, y, w, z, out3((b.t - 0.5) / 0.35));
        x += measure(q.t, z);
      }
    });
  }
  // the guess: two cards and a timer. No caption here, the cards say it
  if (beat.pick) {
    const z = 31,
      w = 208,
      h = 62,
      y = SAFE.bottom - h - 14,
      left = Math.max(0, T.len - T.voice),
      run = clamp((b.t - T.voice) / Math.max(0.1, left));
    beat.pick.forEach((t, i) => {
      const x = 40 + i * (w + 14),
        come = out3((b.t - T.voice * (i ? 0.55 : 0.1)) / 0.3),
        s = Math.min(z, (z * (w - 24)) / measure(t, z));
      if (come <= 0) return;
      svg += `<g opacity="${come.toFixed(2)}" transform="translate(0 ${((1 - come) * 16).toFixed(1)})"><path d="M${x + 7} ${y + 1}L${x + w - 6} ${y - 1}Q${x + w + 1} ${y} ${x + w} ${y + 8}L${x + w - 1} ${y + h - 7}Q${x + w} ${y + h} ${x + w - 8} ${y + h}L${x + 6} ${y + h + 1}Q${x - 1} ${y + h} ${x} ${y + h - 8}L${x + 1} ${y + 8}Q${x} ${y} ${x + 7} ${y + 1}Z" fill="#fff" stroke="${INK}" stroke-width="2.6"/>${type(x + w / 2 - measure(t, s) / 2, y + h / 2 + s * 0.32, t, s)}</g>`;
    });
    if (b.t > T.voice)
      svg += `<path d="M40 ${y - 16}H${40 + 430 * (1 - run)}" stroke="${MARK}" stroke-width="8" stroke-linecap="round"/>`;
  } else if (!first && !last) {
    // what is being said, a few words at a time, the marker on the word you hear
    const all = words(beat.say),
      z = 33,
      room = 436,
      groups = [];
    for (const w of all) {
      const g = groups.at(-1);
      if (g && g.length < 5 && measure([...g, w].join(' '), z) < room && !/[.?!,]$/.test(g.at(-1))) g.push(w);
      else groups.push([w]);
    }
    for (let i = groups.length - 1; i > 0; i--)
      if (groups[i].length === 1 && groups[i - 1].length > 2 && !/[.?!,]$/.test(groups[i - 1].at(-1)))
        groups[i].unshift(groups[i - 1].pop());
    // longer words take longer to say, and a stop takes a breath
    const cost = w => w.length + 2 + (/[.?!]$/.test(w) ? 5 : /,$/.test(w) ? 3 : 0),
      sum = all.reduce((s, w) => s + cost(w), 0),
      now = (b.t / T.voice) * sum;
    let c = 0;
    for (const g of groups) {
      const from = c,
        to = from + g.reduce((s, w) => s + cost(w), 0);
      c = to;
      if (now >= to && g !== groups.at(-1)) continue;
      const line = g.join(' '),
        y = SAFE.bottom - 22;
      let x = W / 2 - measure(line, z) / 2,
        at = from;
      for (const w of g) {
        const n = measure(w, z);
        const on = now >= at && now < at + cost(w);
        if (on) svg += swipe(x, y, n, z, 1);
        svg += type(x, y, w, z, INK, '', !on);
        at += cost(w);
        x += n + measure(' ', z);
      }
      break;
    }
  }
  return top + svg;
}
/** The camera on the finished drawing: every reel opens close and pulls back, and ends moving in again, so the loop joins. A beat can push in with zoom: 1.2 and look: [x, y]. */
function lens(reel, T, b) {
  const beats = reel.beats,
    near = reel.still ? 1 : 1.16,
    last = beats.length - 1,
    z = i => beats[i].zoom || 1,
    p = i => beats[i].look || reel.look || [255, 420],
    u = b.i === 0 ? ease(clamp(b.t / (b.len * 0.9))) : b.i === last ? ease(clamp(b.t / b.len)) : ease(clamp(b.t / 0.7));
  const mix = (a, c) => a + (c - a) * u,
    tall = Math.max(0, (beats[0].show || '').split('\n').length - 2) * 46,
    drop = reel.still ? 0 : b.i === 0 ? tall : b.i === 1 ? mix(tall, 0) : b.i === last ? mix(0, tall) : 0,
    /* room for a hook of three lines */ k =
      b.i === 0 ? mix(near, z(0)) : b.i === last ? mix(z(last - 1), near) : mix(z(b.i - 1), z(b.i)),
    q = b.i ? p(b.i - 1).map((v, i) => mix(v, p(b.i === last ? 0 : b.i)[i])) : p(0);
  return `translate(${(q[0] * (1 - k)).toFixed(2)} ${(q[1] * (1 - k) + drop).toFixed(2)}) scale(${k.toFixed(4)})`;
}
export async function painter(file) {
  module.registerHooks({
    resolve(s, c, next) {
      try {
        return next(s, c);
      } catch (e) {
        if (/^[./]|:/.test(s)) throw e;
        return next(s, { ...c, parentURL: pathToFileURL(path.join(RT, 'x.js')).href });
      }
    },
  });
  const [kit, { Stage }, { Space }, { drawing }, { default: reel }] = await Promise.all([
      ...['kit', 'stage', 'space', 'paint'].map(n => import(path.join(HERE, n + '.mjs'))),
      import(pathToFileURL(file)),
    ]),
    { Resvg } = req('@resvg/resvg-js');
  ({ measure, wrap } = kit);
  for (const b of reel.beats) b.show = b.show?.replace(/([*~])([^*~]+)\1([.,!?…]+)/g, '$1$2$3$1');
  const sheet = paper(
    (svg, scale) =>
      new Resvg(
        `<svg xmlns="http://www.w3.org/2000/svg" font-family="Excalifont" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${svg}</svg>`,
        {
          font: { fontDirs: [path.join(RT, 'ttf')], loadSystemFonts: false, defaultFontFamily: 'Excalifont' },
          fitTo: { mode: 'width', value: W * scale },
        },
      ).render().pixels,
  );
  return {
    reel,
    frame(T, t, { scale = 2, marks } = {}) {
      const d = new Stage('light'),
        { v, b } = at(reel, T, t),
        beat = reel.beats[b.i];
      // the lesson engine draws on a page 540 high, so each 3D picture is drawn there and then moved to its place
      d.space = (o, fn) => {
        const n = d.els.length,
          dy = o.at[1] - 270,
          w = new Space(d, { ...o, at: [o.at[0], 270] });
        fn(w);
        w.flush();
        for (const e of d.els.slice(n))
          if (e.points) e.points = e.points.map(p => [p[0], p[1] + dy]);
          else e.y += dy;
        w.at = [...o.at];
        /* so w.p() gives the final place */ return w;
      };
      let notes = '';
      /* bold words inside the drawing */ d.note = (x, y, t, z = 24, how) => {
        const w = measure(t, z);
        notes +=
          (how === '*' ? swipe(x - w / 2, y, w, z, 1) : '') +
          type(x - w / 2, y, t, z, how === 'cream' ? CREAM : INK, '', !how);
      };
      const fx = (d.fx = new FX(t));
      if (beat.name) {
        /* the proper word for what was just shown, once it makes sense */ const [word, when = 0.55] = [].concat(
            beat.name,
          ),
          u = (b.t - when * b.len) / 0.4,
          y = 262;
        if (u > 0) {
          const z = 34,
            w = measure(word, z),
            n = Math.ceil(word.length * clamp(u)),
            g = out3(u * 2),
            l = W / 2 - w / 2 - 14;
          if (beat.back ?? reel.back)
            notes += `<path d="M${l} ${y - 31}l${((w + 28) * g).toFixed(1)} -3l2 48l${(-(w + 28) * g - 3).toFixed(1)} 2z" fill="${CREAM}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;
          /* on a painting, a slip of paper to write on */ notes +=
            type(W / 2 - w / 2, y, word.slice(0, n), z, INK, '', true) +
            (u > 1
              ? `<path d="M${W / 2 - w / 2} ${y + 10}q${w / 2} -7 ${(w * clamp((u - 1) * 1.5)).toFixed(1)} 0" fill="none" stroke="${PEN}" stroke-width="3" stroke-linecap="round"/>`
              : '');
        }
      }
      reel.draw(d, v, b, t);
      const say = lettering(beat, b, T[b.i], b.i === 0, b.i === T.length - 1);
      const els = d.shown().map(e => (e.points ? { ...e, seed: 7 } : e)),
        grid = Array.from({ length: 28 }, (_, i) => `<path d="M${i * 40 - 10} 0V${H}M0 ${i * 40}H${W}"/>`).join('');
      const over = marks
        ? `<g fill="#e03131" opacity=".13"><path d="M0 0H${W}V${SAFE.top}H0zM0 ${SAFE.bottom}H${W}V${H}H0zM${SAFE.right + 20} ${SAFE.top}H${W}V${SAFE.bottom}H${SAFE.right + 20}z"/></g>`
        : '';
      const page = beat.back ?? reel.back,
        shift = `translate(${(fx.shake * Math.sin(t * 91)).toFixed(2)} ${(fx.shake * Math.cos(t * 113)).toFixed(2)})`;
      return sheet(
        [
          JSON.stringify(page ?? ''),
          () =>
            `<g stroke="#efe9d9" stroke-width="1">${grid}</g>${page ? backdrop(typeof page === 'string' ? { mood: page } : page) : ''}`,
        ],
        `<g transform="${shift}"><g transform="${lens(reel, T, b)}">${fx.back}${drawing(els, 'light')}${fx.front}${notes}</g></g>${say}${over}`,
        scale,
      );
    },
  };
}

if (!isMainThread) {
  try {
    os.setPriority(0, 10);
  } catch {}
  /* already lower, as in a background job */ const { file, T } = workerData,
    P = await painter(file);
  parentPort.on('message', n => {
    const px = P.frame(T, n / FPS).pixels,
      a = new Uint8Array(px);
    parentPort.postMessage([n, a], [a.buffer]);
  });
  parentPort.postMessage('ready');
} else if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2),
    has = k => args.includes(k),
    file = path.resolve(args.find((a, i) => a[0] !== '-' && args[i - 1] !== '--out') || '');
  if (!fs.existsSync(file) || !fs.statSync(file).isFile()) {
    console.error(
      'Usage: unscribble reel my.mjs [--look] [--silent] [--out folder]\n  --look    one sheet with the end of every step, and what to fix\n  --silent  no sound\nYour own voice: save it as my.m4a next to my.mjs, with a second of quiet between lines.\nStart from one: unscribble examples reels/ai-learns',
    );
    process.exit(2);
  }
  await ready();
  if (!able(RT, [])) {
    console.error(
      'Videos need Node 22.15 or newer and the newest drawing packages. To get the packages: unscribble doctor --fix',
    );
    process.exit(2);
  }
  await fonts(RT, req);
  if (spawnSync('ffmpeg', ['-version']).error) {
    console.error(
      'Making a video needs ffmpeg. On a Mac: brew install ffmpeg. Elsewhere: https://ffmpeg.org/download.html',
    );
    process.exit(2);
  }
  const name = path.basename(file, '.mjs'),
    out = path.resolve(has('--out') ? args[args.indexOf('--out') + 1] : 'out', name),
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'reel-'));
  fs.mkdirSync(out, { recursive: true });
  const ff = (...a) => execFileSync('nice', ['-n', '10', 'ffmpeg', '-y', '-v', 'error', ...a]),
    long = f => +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]);
  try {
    const P = await painter(file),
      { reel } = P,
      N = reel.beats.length,
      own = ['m4a', 'wav', 'mp3'].map(x => file.replace(/mjs$/, x)).find(f => fs.existsSync(f)),
      says = reel.beats.map(b => b.say);
    // ---- the voice, one piece per line
    let bits = [];
    if (own) {
      const log = spawnSync('ffmpeg', ['-i', own, '-af', 'silencedetect=noise=-35dB:d=0.35', '-f', 'null', '-'], {
          encoding: 'utf8',
        }).stderr,
        all = long(own),
        S = [...log.matchAll(/silence_start: (-?[\d.]+)/g)].map(m => Math.max(0, +m[1])),
        E = [...log.matchAll(/silence_end: ([\d.]+)/g)].map(m => +m[1]),
        gaps = S.map((s, i) => [s, E[i] ?? all]);
      const a = gaps[0]?.[0] < 0.05 ? gaps.shift()[1] : 0,
        z = gaps.length && gaps.at(-1)[1] > all - 0.05 ? gaps.pop()[0] : all,
        cuts = [...gaps]
          .sort((p, q) => q[1] - q[0] - p[1] + p[0])
          .slice(0, N - 1)
          .sort((p, q) => p[0] - q[0]);
      if (cuts.length < N - 1)
        throw Error(
          `The recording has ${cuts.length + 1} parts and the script has ${N} lines. Leave a full second of quiet between lines.`,
        );
      bits = says.map((_, i) => {
        const f = path.join(tmp, i + '.wav'),
          from = Math.max(0, (i ? cuts[i - 1][1] : a) - 0.06),
          to = (i < N - 1 ? cuts[i][0] : z) + 0.1;
        ff('-ss', String(from), '-to', String(to), '-i', own, '-ar', '48000', '-ac', '1', f);
        return f;
      });
    } else
      bits = await Promise.all(
        says.map(async (s, i) => {
          const f = path.join(tmp, i + '.wav');
          if (process.platform === 'darwin') {
            const speak = () =>
              promisify(execFile)('say', ['-r', '160', '--data-format=LEI16@48000', '-o', f, s], { timeout: 20000 });
            await speak().catch(speak); /* it hangs now and then: stop it and try once more */
          } else ff('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(0.3 + words(s).length / 2.7), f);
          /* no voice here: quiet, as long as reading it takes */ return f;
        }),
      );
    let t = 0;
    const T = reel.beats.map((b, i) => {
        const voice = long(bits[i]),
          len = Math.round((voice + (b.hold ?? 0.3)) * FPS) / FPS,
          r = { from: t, len, voice };
        t += len;
        return r;
      }),
      frames = Math.round(t * FPS);
    // ---- what the plan asks for
    const count = words(says.join(' ')).length,
      bad = [];
    reel.beats.forEach((b, i) => {
      if (words(b.show || '').length > (i ? 8 : 10)) bad.push(`Beat ${i + 1} shows too many big words.`);
      if (i && i < N - 1 && !/[*~]/.test(b.show || '') && !b.pick) bad.push(`Beat ${i + 1} has no word to highlight.`);
    });
    if (words(says[0]).length > 10) bad.push('The hook has more than 10 words.');
    if (T[0].len > 3) bad.push(`The hook takes ${T[0].len.toFixed(1)} s. Aim for 2.`);
    if (t < 28) bad.push(`${t.toFixed(0)} s is short. Under 30 did no better in the studies.`);
    if (t > 50) bad.push(`${t.toFixed(0)} s is long. Aim for 30 to 45.`);
    if (count > 100) bad.push(`${count} words. Aim for 95 at most.`);
    if (!reel.source) bad.push('No source for the main fact.');
    const small = i => {
        const p = P.frame(T, i / FPS, { scale: 0.25 }).pixels;
        return p;
      },
      A = small(0),
      Z = small(frames - 1),
      top = Math.round(480 * 0.25) * 135 * 4;
    let far = 0;
    for (let i = top; i < A.length; i += 4)
      if (Math.abs(A[i] - Z[i]) + Math.abs(A[i + 1] - Z[i + 1]) + Math.abs(A[i + 2] - Z[i + 2]) > 90) far++;
    far /= (A.length - top) / 4;
    if (far > 0.03)
      bad.push(
        `The last picture does not match the first (${(far * 100).toFixed(1)}% differs), so the loop will jump.`,
      );
    console.log(`${name}: ${t.toFixed(1)} s, ${count} words, ${N} beats, ${own ? 'your voice' : 'stand-in voice'}`);
    bad.forEach(b => console.log('  FIX ' + b));
    if (has('--look')) {
      T.forEach((q, i) =>
        fs.writeFileSync(
          path.join(tmp, `s${i}.png`),
          P.frame(T, q.from + q.len - 0.05, { scale: 0.75, marks: true }).asPng(),
        ),
      );
      const cols = Math.min(N, 5),
        rows = Math.ceil(N / cols);
      ff(
        '-framerate',
        '1',
        '-i',
        path.join(tmp, 's%d.png'),
        '-vf',
        `tile=${cols}x${rows}:padding=12:color=white`,
        '-frames:v',
        '1',
        path.join(out, 'look.png'),
      );
      console.log('  look at ' + path.join(out, 'look.png'));
    } else {
      const began = Date.now(),
        list = path.join(tmp, 'v.txt');
      bits.forEach((b, i) =>
        ff('-i', b, '-af', `apad=whole_dur=${T[i].len}`, '-t', String(T[i].len), path.join(tmp, `p${i}.wav`)),
      );
      fs.writeFileSync(list, bits.map((_, i) => `file '${path.join(tmp, `p${i}.wav`)}'`).join('\n'));
      const video = path.join(out, name + '.mp4'),
        sound = has('--silent') ? [] : ['-f', 'concat', '-safe', '0', '-i', list],
        enc = spawn(
          'nice',
          [
            '-n',
            '10',
            'ffmpeg',
            '-y',
            '-v',
            'error',
            '-f',
            'rawvideo',
            '-pix_fmt',
            'rgba',
            '-s',
            `${W * 2}x${H * 2}`,
            '-framerate',
            String(FPS),
            '-i',
            '-',
            ...sound,
            /* the Mac's own video chip: a third of the work, and no fan */ ...(process.platform === 'darwin'
              ? ['-c:v', 'h264_videotoolbox', '-b:v', '10M', '-maxrate', '16M', '-bufsize', '20M', '-profile:v', 'high']
              : ['-c:v', 'libx264', '-threads', '2', '-preset', 'medium', '-crf', '18']),
            '-pix_fmt',
            'yuv420p',
            ...(sound.length ? ['-af', 'loudnorm=I=-14:TP=-1.5', '-ar', '48000', '-c:a', 'aac', '-b:a', '192k'] : []),
            '-movflags',
            '+faststart',
            video,
          ],
          { stdio: ['pipe', 'inherit', 'inherit'] },
        ),
        closed = new Promise((ok, no) => enc.on('close', c => (c ? no(Error('ffmpeg ' + c)) : ok())));
      await new Promise((ok, no) => {
        let next = 0,
          wrote = 0,
          busy = false;
        const held = new Map(),
          idle = new Set(),
          crew = Array.from(
            { length: 2 },
            () => new Worker(fileURLToPath(import.meta.url), { workerData: { file, T } }),
          );
        enc.on('error', no);
        enc.stdin.on('error', no);
        const feed = () => {
            for (const w of [...idle])
              if (next < frames && next < wrote + 24) {
                idle.delete(w);
                w.postMessage(next++);
              }
          },
          flush = async () => {
            if (busy) return;
            busy = true;
            while (held.has(wrote)) {
              const px = held.get(wrote);
              held.delete(wrote);
              if (!enc.stdin.write(px)) await new Promise(r => enc.stdin.once('drain', r));
              wrote++;
            }
            busy = false;
            feed();
            if (wrote === frames) {
              crew.forEach(w => w.terminate());
              enc.stdin.end();
              ok();
            }
          };
        crew.forEach(w => {
          w.on('error', no);
          w.on('message', m => {
            idle.add(w);
            if (m !== 'ready') held.set(m[0], m[1]);
            flush();
          });
        });
      });
      await closed;
      fs.writeFileSync(path.join(out, 'cover.png'), P.frame(T, Math.min(T[0].len - 0.05, 0.1)).asPng());
      fs.writeFileSync(path.join(out, 'caption.txt'), `${reel.caption}\n\nSource: ${reel.source}\n`);
      fs.writeFileSync(path.join(out, 'read-aloud.txt'), says.join('\n\n') + '\n');
      console.log(`  ${video}  made in ${((Date.now() - began) / 1000).toFixed(0)} s`);
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}
