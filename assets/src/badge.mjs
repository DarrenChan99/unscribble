// node assets/src/badge.mjs   The Rust badge: Rust's own logo and its name, for wherever Rust is a headline. Needs hb-view.
// The logo is by the Rust project, CC BY, recolored. See the credit in README.md, and keep it there.
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const file = f => fileURLToPath(new URL(f, import.meta.url)), gear = fs.readFileSync(file('logos/rust.svg'), 'utf8').match(/ d="([^"]+)"/)[1];
const src = execFileSync('hb-view', ['--face-loader=ft', '--output-format=svg', '--background=none', '--ink', '--margin=0', '--font-size=100', file('../../docs/excalifont.woff2'), '--text=Rust'], { encoding: 'utf8' }), [, w, h] = src.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
const shape = Object.fromEntries([...src.matchAll(/<g id="([^"]+)">\s*(?:<path d="([^"]+)")?/g)].map(([, id, d]) => [id, d?.replace(/\d+\.\d+/g, n => String(Math.round(n * 10) / 10))])), word = [...src.matchAll(/<use xlink:href="#([^"]+)" x="([^"]+)" y="([^"]+)"/g)].map(([, id, x, y]) => shape[id] ? `<path transform="translate(${x} ${y})" d="${shape[id]}"/>` : '').join('');
const k = 25 / h, W = Math.round(48 + w * k + 13);
for (const [theme, ink, tag] of [['light', '#c2410c', '#fde4d6'], ['dark', '#ff8f55', '#3d2215']]) fs.writeFileSync(file(`../rust-badge-${theme}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="44" viewBox="0 0 ${W} 44" role="img" aria-label="Rust"><rect width="${W}" height="44" rx="12" fill="${tag}"/><g fill="${ink}"><path transform="translate(9 6) scale(1.3333)" d="${gear}"/><g stroke="${ink}" stroke-width="3" transform="translate(48 9.5) scale(${k.toFixed(4)})">${word}</g></g></svg>\n`);
console.log(`badge ${W} x 44`);
