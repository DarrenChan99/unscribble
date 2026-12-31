#!/usr/bin/env node
// The README's own drawings, all made by the engine: node assets/src/readme.mjs [commands light swap yours words moat]   Needs cwebp.
// Wide ones are 1200 across, phone ones 600, so words stay readable when GitHub shrinks them.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { launch, render } from '../../engine/draw.mjs'; import { measure } from '../../engine/kit.mjs'; import { paper, slate, ink, chalk } from './marks.mjs';
import { NUM, EDIT } from './words.mjs';
import heart from '../../examples/heart.mjs'; import espresso from '../../examples/espresso-machine.mjs'; import dog from '../../examples/robot-dog.mjs';

/** An example's 3D without its title and notes. drop: what else to leave out. paint: { part: color }. */
const only = (d, example, vars, scene, { drop = ['label', 'tag', 'path', 'arrow', 'spin'], paint = {} } = {}) => {
  const tidy = v => v && typeof v === 'object' && !Array.isArray(v) ? { ...v, ...(drop.includes('label') && v.label ? { label: undefined, note: undefined } : {}), ...(paint[v.name] ? { fill: paint[v.name] } : {}) } : v;
  const s2 = s => new Proxy(s, { get: (o, k) => drop.includes(k) ? () => {} : k === 'label' ? (n, words, a) => o.label(n, words.replace(/^\d+\s+/, ''), { ...a, note: undefined }) : typeof o[k] === 'function' ? (...a) => o[k](...a.map(tidy)) : o[k] });
  example({ setup() {}, title() {}, notes() {}, text() {}, math() {}, scene3: (o, f) => d.scene3({ ...o, ...scene }, s => f(s2(s))) }, vars);
};
const kit = (d, dark) => {
  const C = { pen: dark ? '#7cc8ff' : '#1864ab', ink: dark ? chalk : ink, soft: dark ? '#b3b2ab' : '#5f5b52', me: dark ? '#1f3a4f' : '#d9ecfb', hot: dark ? '#ff9d5c' : '#c2500a', card: dark ? '#22252b' : '#fffdf8', line: dark ? '#4a4e57' : '#cfc4ae' };
  const T = (x, y, words, size, o = {}) => d.text(x, y, words, { size, color: C.ink, ...o });
  /** Words in a chat bubble. A command at the start gets its own color. Returns the height. */
  const say = (x, y, words, size, w) => {
    const [, cmd, rest] = words.match(/^(\/\w+ )?([^]*)$/), a = cmd ? measure(cmd, size) + size * .02 : 0, full = a + measure(rest, size), W = w ?? full + size * 1.7, H = size * 2.2, X = x + (W - full) / 2;
    d.poly(d.h.roundRect(x, y, W, H, 17), { fill: C.me, stroke: null, roughness: 0 }); if (cmd) T(X, y + size * .47, cmd.trim(), size, { color: C.pen }); T(X + a, y + size * .47, rest, size); return H;
  };
  const head = (x, y, words, note, size, o = {}) => { T(x, y, words, size, o); T(x, y + size * 1.4, note, size * .74, { ...o, color: C.soft }); };
  return { C, T, say, head };
};

const moon = (d, C, fit) => d.scene3({ yaw: 24, pitch: 34, fit, light: [-1, -.2, .5] }, s => {
  const spots = [25, 115, 205, 295], on = (a, r = 92) => [r * Math.cos(a * Math.PI / 180), r * Math.sin(a * Math.PI / 180), 0];
  s.ball(0, 0, 0, 30, { name: 'earth', fill: 'blue' });
  for (const a of spots) { // the orbit stops at each moon. The lit half is a hair bigger, so it covers its side
    s.line(Array.from({ length: 24 }, (_, i) => on(a + 13 + i * 64 / 23)), { color: 'mute', dash: true, width: 1.5 });
    s.ball(...on(a), 15, { name: 'dark' + a, fill: 'mute', plain: true });
    s.in({ at: on(a) }, () => s.lathe([...Array.from({ length: 13 }, (_, i) => { const t = i * Math.PI / 24; return [15.6 * Math.sin(t), -15.6 * Math.cos(t)]; }), [0, 0]], { axis: 'x', name: 'lit' + a, fill: 'yellow', plain: true }));
  }
  for (const y of [-60, 0, 60]) s.arrow([-215, y, 0], [-140, y, 0], { color: 'yellow', width: 3 });
});

const PROMPT = 'Hand-draw a plane engine exploded with clear gaps along one gently rising diagonal axis on white, with bold ink outlines, muted flat part colors (mostly gray, no gradients), light hatching only at edges, plain top-left rounded handwritten title without decoration and six unboxed colored labels split between side margins with small gray three-word notes, one line each, thin straight dot-ended leaders and generous whitespace.';
const words = { shots: phone => phone ? [[6, 200, 276], [6, 926, 276]] : [[6, 346, 280], [646, 346, 280]] }; // where the two pictures go: x, y, height
const DRAW = {
  commands: (phone, dark) => d => {
    const { C, T, say, head } = kit(d, dark), z = phone ? 27 : 24, W = phone ? 552 : 530;
    say(0, 0, '/draw how a heart works', z); only(d, heart, {}, { fit: [phone ? 60 : 50, 84, phone ? 430 : 430, 370] }, { drop: ['label', 'tag'] });
    head(0, 482, 'You get a 3D drawing', 'Turn it, cut it open, change any part.', z + 5);
    const [x, y] = phone ? [0, 640] : [630, 0]; say(x, y, '/explain the phases of the moon', z); moon(d, C, [x + 10, y + 74, W - 30, phone ? 250 : 236]);
    T(x + 6, y + 92, 'Sunlight', 19, { color: 'yellow' }); T(x, y + 330, 'What makes part of the Moon dark?', z - 1, {});
    [['Earth’s shadow', 0], ['It faces away from the Sun', 1]].reduce((X, [t]) => { const w = measure(t, 19) + 30; d.poly(d.h.roundRect(X, y + 376, w, 46, 12), { fill: C.card, stroke: C.ink, width: 1.6 }); T(X + 15, y + 387, t, 19); return X + w + 16; }, x);
    head(x, y + 482, 'You get a short lesson', 'You guess first. Then it shows you why.', z + 5);
  },
  // how light it is, how fast, and what it doesn't need. over: where the Rust badge goes, once the drawing is done
  light: Object.assign((phone, dark) => d => {
    const { C, T } = kit(d, dark), z = phone ? 27 : 24, big = phone ? 84 : 100, top = phone ? 96 : 88;
    d.line([[0, 0], [1, 0]], { color: 'mute', width: .1, opacity: 1 }); // keeps the corner for the badge
    [[NUM.kb + ' KB', 'is the whole 3D core', NUM.lines + ' lines, no libraries inside'], [NUM.quick + ' s', 'for a quick picture', 'of a whole jet engine']].forEach(([n, t, more], i) => { const x = phone ? 0 : i * 600, y = top + (phone ? i * 236 : 0); T(x, y, n, big, { color: C.hot }); T(x + 4, y + big * 1.28, t, z + 2); T(x + 4, y + big * 1.28 + z * 1.5, more, z - 3, { color: C.soft }); });
    const Y = phone ? 600 : 352, step = phone ? 280 : 300; [['cloud', 'No image model'], ['chip', 'No graphics card'], ['key', 'No extra API key'], ['browser', 'No browser', 'for quick pictures']].forEach(([n, t, more], i) => {
      const X = phone ? (i % 2) * step : i * step, V = Y + (phone ? Math.floor(i / 2) * 160 : 0); d.icon(n, X + 44, V + 40, 74, { fill: 'gray' }); d.line([[X + 4, V + 80], [X + 86, V + 2]], { color: 'red', width: 3.5 }); T(X, V + 94, t, z); if (more) T(X, V + 94 + z * 1.3, more, z - 4, { color: C.soft });
    });
  }, { over: (phone, theme) => [[`rust-badge-${theme}.svg`, 0, 0, phone ? 70 : 66]] }),
  // the same small change, asked of an image tool and of a drawing file. Bars are to scale
  swap: (phone, dark) => d => {
    const { C, T, say } = kit(d, dark), z = phone ? 27 : 24, full = phone ? 430 : 980; T(0, 0, 'Change one part', z + 8); say(phone ? 0 : 290, phone ? 58 : -6, `“${EDIT.ask}”`, z);
    [[EDIT.imageModelName, EDIT.imageModel], ['Unscribble', EDIT.unscribble]].forEach(([n, s], i) => { const y = (phone ? 158 : 92) + i * 112, w = Math.max(9, full * s / Math.max(EDIT.imageModel, EDIT.unscribble)); T(0, y, n, z - 1, { color: C.soft }); d.poly(d.h.roundRect(0, y + 40, w, 38, Math.min(7, w / 2.2)), { fill: i ? C.hot : 'gray', stroke: C.ink, width: 1.8 }); T(w + 16, y + 38, s + ' s', z + 8, { color: i ? C.hot : C.ink }); });
  },
  // three ways the drawing is yours
  yours: (phone, dark) => d => {
    const { C, T, say, head } = kit(d, dark), z = phone ? 27 : 23, at = i => phone ? [0, i * 480] : [i * 410, 0], o = phone ? 110 : 40;
    const machine = (x, y, paint) => only(d, espresso, { open: 0 }, { ground: undefined, fit: [x + o, y + 156, 270, 250] }, { paint });
    const name = (x, y, words, px, py, color, right) => { const w = measure(words, 21); T(x, y, words, 21, { color }); d.line([[right ? x - 8 : x + w + 8, y + 14], [px, py]], { color, width: 1.5 }); d.circle(px, py, 4, { fill: C.ink, stroke: C.ink }); };
    let [x, y] = at(0); head(x, y, 'Every part has a name', 'So your agent knows what you mean.', z + 4); machine(x, y); x += o - 40; y -= 6;
    name(x + 4, y + 262, 'Boiler', x + 122, y + 290, 'red'); name(x + 296, y + 232, 'Piston', x + 184, y + 218, 'yellow', true); name(x + 196, y + 102, 'Lever', x + 274, y + 168, 'mute');
    [x, y] = at(1); head(x, y, 'Change it by asking', 'One line changes. The rest stays put.', z + 4); say(x, y + 88, '“make the boiler green”', z - 1); machine(x, y, { boiler: 'green' });
    [x, y] = at(2); head(x, y, 'Or change it by hand', 'The file opens in Excalidraw.', z + 4); x += o; d.scene3({ yaw: 28, pitch: 16, fit: [x + 20, y + 154, 180, 220] }, s => { const c = (r, a, b, name, fill) => s.cyl('z', [0, 0], r, a, b, { name, fill }); c(55, 0, 198, 'boiler', 'yellow'); c(58, 3, 12, 'steel', 'gray'); c(58, 185, 194, 'steel', 'gray'); c(39, 198, 207, 'steel', 'gray'); c(23, 207, 224, 'cap', 'mute'); });
    const [X0, X1, Y0, Y1] = [x + 24, x + 196, y + 140, y + 388]; d.line([[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, Y0]], { color: 'blue', width: 1.6, roughness: 0 }); for (const a of [X0, X1]) for (const b of [Y0, Y1]) d.poly([[a - 6, b - 6], [a + 6, b - 6], [a + 6, b + 6], [a - 6, b + 6]], { fill: C.card, stroke: C.pen, width: 1.6, roughness: 0 });
    d.poly([[0, 0], [0, 30], [8, 23], [14, 35], [20, 32], [14, 21], [24, 20]].map(([a, b]) => [X1 + 8 + a, Y1 + 8 + b]), { fill: C.ink, stroke: C.ink, width: 1, roughness: 0 });
  },
  // two prompts for the same look. Both are real, word for word, and so are the pictures
  words: Object.assign((phone, dark) => d => {
    const { C, T, say } = kit(d, dark), z = phone ? 27 : 24, W = phone ? 552 : 560, by = phone ? 21 : 19, line = by * 1.36, lines = PROMPT.split(' ').reduce((L, w) => { const t = L.at(-1) + ' ' + w; if (measure(t, by) > W - 40) L.push(w); else L[L.length - 1] = t.trim(); return L; }, ['']);
    T(0, 0, phone ? 'The same look:' : 'The same look: 4 words or 64', z + 10); if (phone) T(0, 48, '4 words or 64', z + 10);
    const Y = phone ? 120 : 76, H = 34 + lines.length * line, [ours, theirs] = words.shots(phone), [x, y] = phone ? [0, Y + 480] : [640, Y];
    say(0, Y, '/draw a jet engine', z); d.poly(d.h.roundRect(x, y, W, H, 17), { fill: dark ? '#2b2e35' : '#ece8df', stroke: null, roughness: 0 }); lines.forEach((t, i) => T(x + 20, y + 16 + i * line, t, by, { color: C.soft }));
    [[ours, 'Drawn by Unscribble'], [theirs, 'Made by GPT Astra’s image tool']].forEach(([[X, V, tall], t]) => { d.poly(d.h.roundRect(X - 6, V - 6, W, tall + 12, 12), { fill: '#ffffff', stroke: C.line, width: 1.5 }); T(X - 6, V + tall + 18, t, z - 3, { color: C.soft }); });
  }, { over: phone => words.shots(phone).map((at, i) => [`src/compare/${i ? 'astra-64' : 'unscribble-4'}-words.webp`, ...at]) }),
  moat: (phone, dark) => d => {
    const { C, T, head } = kit(d, dark), z = phone ? 27 : 23, W = phone ? 540 : 560;
    const at = i => phone ? [0, i * 400] : [(i % 2) * 640, i > 1 ? 390 : 0], top = (i, h, n) => { const [x, y] = at(i); head(x, y + (phone ? 262 : 242), h, n, z + 4); return [x, y]; };
    let [x, y] = top(0, 'Change one part', 'Only that part changes.'); for (const i of [0, 1]) d.scene3({ yaw: 26, pitch: 34, fit: [x + i * W * .56, y + 20, W * .44, 190] }, s => { s.gear('z', [0, 0], 18, 4, 0, 16, { name: 'big', fill: 'gray', bore: 9 }); s.mesh('big', 20, 12, 0, 16, { name: 'small', fill: i ? 'red' : 'gray', bore: 7 }); }); d.freeArrow([[x + W * .455, y + 115], [x + W * .545, y + 115]], { width: 2.6 });
    [x, y] = top(1, 'You can turn it', 'It’s a real 3D model, front and back.'); for (const [i, yaw] of [[0, -35], [1, 70]]) only(d, dog, {}, { yaw, pitch: 18, ground: undefined, fit: [x + i * W * .53, y + 10, W * .47, 200] }, { paint: { head: 'red' } });
    [x, y] = top(2, 'It teaches too', 'You guess, drag and try. Then it explains.'); T(x, y + 16, 'What turns the big fan?', z + 2); let X = x; for (const [t, on] of [['Fuel pump', 0], ['Last turbines', 1], ['Nozzle', 0]]) { const w = measure(t, 20) + 30; d.poly(d.h.roundRect(X, y + 66, w, 48, 12), { fill: on ? C.me : C.card, stroke: on ? C.pen : C.ink, width: on ? 2.4 : 1.6 }); T(X + 15, y + 78, t, 20, on ? { color: C.pen } : {}); X += w + 16; } T(x, y + 158, 'Pull apart', 20, { color: C.soft }); d.line([[x + 116, y + 171], [x + 440, y + 171]], { color: 'mute', width: 3 }); d.line([[x + 116, y + 171], [x + 330, y + 171]], { color: 'blue', width: 5 }); d.circle(x + 330, y + 171, 12, { fill: C.pen, stroke: C.pen });
    [x, y] = top(3, 'The file is yours', 'Small, plain text, in a folder on your computer.'); d.poly([[x + 4, y + 14], [x + 116, y + 14], [x + 146, y + 44], [x + 146, y + 196], [x + 4, y + 196]], { fill: C.card, width: 2 }); d.line([[x + 116, y + 14], [x + 116, y + 44], [x + 146, y + 44]], { width: 1.8 }); T(x + 75, y + 60, 'engine.mjs', 21, { align: 'center', color: C.pen }); for (const [i, w] of [96, 72, 104, 58].entries()) d.line([[x + 24, y + 104 + i * 20], [x + 24 + w, y + 104 + i * 20]], { color: 'mute', width: 2.4 });
    ['Claude Code', 'Codex', 'Cursor and more'].forEach((t, i) => { const V = y + 32 + i * 62; d.freeArrow([[x + 164, y + 105 + (i - 1) * 20], [x + 262, V + 14]], { width: 2 }); T(x + 276, V, t, 22); });
  },
};

const pick = process.argv.slice(2), b = await launch(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-'));
try {
  for (const [n, make] of Object.entries(DRAW)) if (!pick.length || pick.includes(n)) for (const phone of [false, true]) for (const theme of ['light', 'dark']) { // one at a time, to be kind to the computer
    const dark = theme === 'dark', name = `${n}-${phone ? 'phone-' : ''}${theme}`, body = make(phone, dark), pad = phone ? 24 : 40; let png;
    const r = await render(d => { d.setup({ theme, bg: dark ? slate : paper, pad, message: 'A picture for the README.', rules: { showWidth: 2400, maxColors: 20 } }); body(d); }, { theme, browser: b, out: tmp, name });
    if (theme === 'light') r.problems.forEach(p => console.log(name, p.msg));
    png = r.file + '.png'; if (make.over) { // the drawing, with another picture laid on it
      const [, w, h] = fs.readFileSync(r.file + '.svg', 'utf8').match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/), uri = f => `data:image/${{ '.svg': 'svg+xml', '.webp': 'webp', '.png': 'png' }[path.extname(f)]};base64,${fs.readFileSync(f).toString('base64')}`, p = await b.newPage({ viewport: { width: Math.ceil(w), height: Math.ceil(h) }, deviceScaleFactor: 2 });
      await p.setContent(`<body style="margin:0"><img style="display:block;width:${w}px" src="${uri(png)}">${make.over(phone, theme).map(([f, x, y, tall]) => `<img style="position:absolute;left:${pad + x}px;top:${pad + y}px;height:${tall}px" src="${uri(fileURLToPath(new URL('../' + f, import.meta.url)))}">`).join('')}`); await p.evaluate(() => Promise.all([...document.images].map(i => i.decode()))); png = path.join(tmp, 'over.png'); await p.screenshot({ path: png }); await p.close();
    }
    execFileSync('cwebp', ['-quiet', '-q', '86', '-resize', phone ? '1000' : '2000', '0', png, '-o', fileURLToPath(new URL(`../${name}.webp`, import.meta.url))]);
  }
} finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
