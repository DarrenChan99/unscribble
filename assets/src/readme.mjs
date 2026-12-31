#!/usr/bin/env node
// The README's own drawings, all made by the engine: node assets/src/readme.mjs [commands light yours moat]   Needs cwebp.
// Wide ones are 1200 across, phone ones 600, so words stay readable when GitHub shrinks them.
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
import { launch, render } from '../../engine/draw.mjs'; import { measure } from '../../engine/kit.mjs'; import { paper, slate, ink, chalk } from './marks.mjs';
import heart from '../../examples/heart.mjs'; import espresso from '../../examples/espresso-machine.mjs'; import dog from '../../examples/robot-dog.mjs';

// Every speed and size in the drawings. The first two come from `node bench/engine.mjs`. bench/README.md lists where the words repeat them.
const { rustLines, wasmBytes } = JSON.parse(fs.readFileSync(new URL('../../bench/engine.json', import.meta.url))).middle, NUM = { kb: Math.round(wasmBytes / 1000), lines: rustLines, fast: .34, slow: 2.2 };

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
  // what the core needs, and what it doesn't
  light: (phone, dark) => d => {
    const { C, T } = kit(d, dark), z = phone ? 27 : 23, big = phone ? 74 : 84;
    d.scene3({ yaw: 32, pitch: 24, fit: [0, 6, 120, 120] }, s => s.box(-1, -1, -1, 2, 2, 2, { name: 'core', fill: dark ? '#b3541a' : '#ffb27a' }));
    T(146, 0, NUM.kb + ' KB', big, { color: C.hot }); T(146, big * 1.28, 'is the whole 3D core', z);
    T(0, phone ? 176 : 190, NUM.lines + ' lines of Rust.\nNo libraries inside.', z + 2, { color: C.soft });
    const [x, y] = phone ? [0, 300] : [560, 4], full = phone ? 545 : 600, row = (i, t, name) => { const Y = y + 52 + i * 92, w = full * t / NUM.slow * .8; T(x, Y, name, z - 2, { color: C.soft }); d.poly(d.h.roundRect(x, Y + 34, w, 30, 6), { fill: i ? 'gray' : C.hot, stroke: C.ink, width: 1.8 }); T(x + w + 14, Y + 32, t + ' s', z + 3, { color: i ? C.ink : C.hot }); };
    T(x, y, 'A jet engine, from file to finished picture', z); row(0, NUM.fast, 'A fast Mac (M1 Max)'); row(1, NUM.slow, 'The same Mac, held to its slow cores');
    const Y = phone ? 590 : 318, step = phone ? 280 : 300; [['cloud', 'No image model'], ['chip', 'No graphics card'], ['key', 'No extra API key'], ['browser', 'No browser']].forEach(([n, t], i) => {
      const X = phone ? (i % 2) * step : i * step, V = Y + (phone ? Math.floor(i / 2) * 150 : 0); d.icon(n, X + 44, V + 40, 74, { fill: 'gray' }); d.line([[X + 4, V + 80], [X + 86, V + 2]], { color: 'red', width: 3.5 }); T(X, V + 96, t, z);
    });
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
  moat: (phone, dark) => d => {
    const { C, T, head } = kit(d, dark), z = phone ? 27 : 23, wide = phone ? 540 : 560, W = phone ? 540 : 350;
    const at = i => phone ? [0, i * 400] : i < 3 ? [i * 410, 0] : [(i - 3) * 630, 400], top = (i, h, n) => { const [x, y] = at(i); head(x, y + (phone ? 262 : i < 3 ? 252 : 232), h, n, z + 4); return [x, y]; };
    let [x, y] = top(0, 'Worked out, not guessed', 'The teeth fit. Hidden lines hide.');
    d.scene3({ yaw: 26, pitch: 34, fit: [x, y, W, 226] }, s => { s.gear('z', [0, 0], 18, 4, 0, 16, { name: 'big', fill: 'blue', bore: 9 }); s.mesh('big', 20, 12, 0, 16, { name: 'small', fill: 'yellow', bore: 7 }); });
    [x, y] = top(1, 'There’s a back to it', 'It’s solid, so you can walk around it.'); for (const [i, yaw] of [[0, -35], [1, 70]]) only(d, dog, {}, { yaw, pitch: 18, ground: undefined, fit: [x + i * W * .53, y + 20, W * .47, 190] }, { paint: { head: 'red' } });
    [x, y] = top(2, 'It checks its own work', 'It finds overlaps before you do.'); const k = phone ? 1.2 : 1; for (const [i, u] of [[0, 0], [1, 1]]) { const X = x + i * 190 * k, V = y + 96; d.scene3({ yaw: 30, pitch: 22, fit: [X + 10, y + 96, 100 * k, 110 * k] }, s => s.cyl('z', [0, 0], 1, 0, 1.9, { name: 'cup', fill: 'green', bore: .8 })); T(X + 14, V - (u ? 72 : 38), 'Steel cup', 20); T(X + (u ? 14 : 40), V - 30, 'Hot tea', 20, { color: 'red' }); if (!u) d.circle(X + 66, V - 22, 62, { ry: 30, fill: 'transparent', stroke: d.pen?.red?.[0] ?? '#c92a2a', width: 2.6 }); } d.freeArrow([[x + 136 * k, y + 150], [x + 178 * k, y + 150]], { width: 2.6 });
    [x, y] = top(3, 'It teaches by asking', 'You guess, drag and try. Then it explains.'); T(x, y + 16, 'What turns the big fan?', z + 2); let X = x; for (const [t, on] of [['Fuel pump', 0], ['Last turbines', 1], ['Nozzle', 0]]) { const w = measure(t, 20) + 30; d.poly(d.h.roundRect(X, y + 66, w, 48, 12), { fill: on ? C.me : C.card, stroke: on ? C.pen : C.ink, width: on ? 2.4 : 1.6 }); T(X + 15, y + 78, t, 20, on ? { color: C.pen } : {}); X += w + 16; } T(x, y + 158, 'Pull apart', 20, { color: C.soft }); d.line([[x + 116, y + 171], [x + 440, y + 171]], { color: 'mute', width: 3 }); d.line([[x + 116, y + 171], [x + 330, y + 171]], { color: 'blue', width: 5 }); d.circle(x + 330, y + 171, 12, { fill: C.pen, stroke: C.pen });
    [x, y] = top(4, 'It stays yours', 'One small text file, in a folder on your computer.'); d.poly([[x + 4, y + 14], [x + 116, y + 14], [x + 146, y + 44], [x + 146, y + 196], [x + 4, y + 196]], { fill: C.card, width: 2 }); d.line([[x + 116, y + 14], [x + 116, y + 44], [x + 146, y + 44]], { width: 1.8 }); T(x + 75, y + 60, 'heart.mjs', 21, { align: 'center', color: C.pen }); for (const [i, w] of [96, 72, 104, 58].entries()) d.line([[x + 24, y + 104 + i * 20], [x + 24 + w, y + 104 + i * 20]], { color: 'mute', width: 2.4 });
    ['Claude Code', 'Codex', 'Cursor and more'].forEach((t, i) => { const V = y + 32 + i * 62; d.freeArrow([[x + 164, y + 105 + (i - 1) * 20], [x + 262, V + 14]], { width: 2 }); T(x + 276, V, t, 22); });
  },
};

const pick = process.argv.slice(2), b = await launch(), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'readme-'));
try {
  await Promise.all(Object.entries(DRAW).filter(([n]) => !pick.length || pick.includes(n)).flatMap(([n, make]) => [false, true].flatMap(phone => ['light', 'dark'].map(async theme => {
    const dark = theme === 'dark', name = `${n}-${phone ? 'phone-' : ''}${theme}`, body = make(phone, dark);
    const r = await render(d => { d.setup({ theme, bg: dark ? slate : paper, pad: phone ? 24 : 40, message: 'A picture for the README.', rules: { showWidth: 2400, maxColors: 20 } }); body(d); }, { theme, browser: b, out: tmp, name });
    if (theme === 'light') r.problems.forEach(p => console.log(name, p.msg));
    execFileSync('cwebp', ['-quiet', '-q', '86', '-resize', phone ? '1000' : '2000', '0', r.file + '.png', '-o', fileURLToPath(new URL(`../${name}.webp`, import.meta.url))]);
  }))));
} finally { await b.close(); fs.rmSync(tmp, { recursive: true, force: true }); }
process.exit(0);
