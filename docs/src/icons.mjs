// The small line icons on the page. <!--icon:name--> in page.html puts one there.
const GITHUB =
  'M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8z';
const PATHS = {
  // the steps
  solid: '<path d="M16 4 27 10v12L16 28 5 22V10zM5 10l11 6 11-6M16 16v12"/>',
  hides: '<path d="M4 12h16v16H4zM12 8V4h16v16h-4"/>',
  trace: '<path d="M4 28l2-7L22 5l5 5L11 26zM18 9l5 5M17 28h11"/>',
  join: '<path d="M4 23c3-9 6-13 9-11M18 18c3 5 7 1 10-9"/><path d="M13 12c2 1 3 4 5 6" stroke-dasharray="0.1 4"/>',
  asks: '<path d="M4 5h24v17H15l-7 6v-6H4zM13 11c0-4 7-3 6 0-.5 1.6-3 1.6-3 4M16 18.4v.1"/>',
  eye: '<path d="M3 16c7-11 19-11 26 0-7 11-19 11-26 0z"/><circle cx="16" cy="16" r="4"/>',
  sliders: '<path d="M4 9h9M21 9h7M4 23h3M15 23h13"/><circle cx="17" cy="9" r="4"/><circle cx="11" cy="23" r="4"/>',
  check: '<path d="M5 5h22v22H5zM10 16l5 5 8-10"/>',
  // the headings and links
  laptop: '<path d="M6 6h20v15H6zM2 26h28l-4-5H6z"/>',
  gear: '<circle cx="16" cy="16" r="4"/><circle cx="16" cy="16" r="9"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l2.6 2.6M22.4 22.4 25 25M25 7l-2.6 2.6M9.6 22.4 7 25"/>',
  boxes: '<path d="M3 5h10v8H3zM19 19h10v8H19zM19 5h10v8H19zM13 9h6M24 13v6"/>',
  bolt: '<path d="M18 3 6 18h9l-2 11 13-16h-9z"/>',
  pencil: '<path d="M4 28l2-7L22 5l5 5L11 26zM18 9l5 5"/>',
  bulb: '<path d="M11 21c-7-6-3-17 5-17s12 11 5 17v3H11zM12 28h8"/>',
  play: '<path d="M4 6h24v20H4zM13 11v10l8-5z"/>',
  book: '<path d="M16 8C12 5 8 5 3 6v19c5-1 9-1 13 2 4-3 8-3 13-2V6c-5-1-9-1-13 2zM16 8v19"/>',
  better: '<path d="M4 25l8-8 5 5L28 9M20 8h8v8"/>',
  plug: '<path d="M10 4v7M22 4v7M7 11h18v4c0 11-18 11-18 0zM16 23v6"/>',
  install: '<path d="M16 4v16M9 14l7 7 7-7M4 27h24"/>',
  sheet: '<path d="M4 4h10v10H4zM18 4h10v10H18zM4 18h10v10H4zM18 18h10v10H18z"/>',
  star: '<path d="m16 3 4 9 9 1-7 6 2 10-8-5-8 5 2-10-7-6 9-1z"/>',
};
// the narrow ones: where their ink starts, and how wide it is. The rest fill the square. check.mjs measures them
const TRIM = {
  bulb: [6.2, 19.6],
  bolt: [4.6, 22.8],
  laptop: [0.6, 30.8],
  install: [2.8, 26.4],
  pencil: [2.8, 25.4],
  star: [1.8, 28.4],
};
export const icon = n => {
  if (n === 'github')
    return `<svg class="icon solid" viewBox="0 0 16 16" aria-hidden="true"><path d="${GITHUB}"/></svg>`;
  if (!PATHS[n]) throw new Error(`There is no icon called ${n}.`);
  const [x, w] = TRIM[n] || [2, 28];
  return `<svg class="icon" viewBox="${x} 2 ${w} 28" aria-hidden="true">${PATHS[n]}</svg>`;
};
