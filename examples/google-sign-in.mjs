// Six moments of "Sign in with Google". Same three things in the same places, only the messages change.
// Arrow color = who sends it. Every message has a number, 1 to 10, in time order.
const APP = 'blue',
  GOO = 'violet',
  YOU = 'ink';
export default d => {
  const c = d.setup({
    message: 'Google checks your password, and the app only ever gets a signed note saying who you are.',
  });
  d.title('The app gets a signed note from Google, never your password');
  d.text(40, 66, 'Follow the numbers. An arrow has the color of whoever sends it:', { size: 20, color: 'mute' });
  let kx = 672;
  for (const [w, col, dx] of [
    ['your browser', YOU, 142],
    ['the app', APP, 92],
    ['Google', GOO, 0],
  ]) {
    d.text(kx, 66, w, { size: 20, color: col });
    kx += dx;
  }

  const W = 320,
    BH = 112,
    GAP = 126,
    RH = 118;
  const ticket = (x, y, k = 1) =>
    d.group('ticket', () => {
      d.poly(
        [
          [-22, -13],
          [22, -13],
          [22, -5],
          [17, 0],
          [22, 5],
          [22, 13],
          [-22, 13],
          [-22, 5],
          [-17, 0],
          [-22, -5],
        ].map(([a, b]) => [x + a * k, y + b * k]),
        { fill: 'yellow', stroke: 'ink', width: 1.4, roughness: 0.4 },
      );
      d.line(
        [
          [x + 7 * k, y - 11 * k],
          [x + 7 * k, y + 11 * k],
        ],
        { width: 1.2, dash: true },
      );
    });
  const cookie = (x, y, r) =>
    d.group('cookie', () => {
      d.circle(x, y, r, { fill: 'yellow', stroke: 'ink', roughness: 0.5 });
      for (const [a, b] of [
        [-0.4, -0.3],
        [0.3, -0.45],
        [0.05, 0.1],
        [-0.35, 0.45],
        [0.5, 0.3],
      ])
        d.circle(x + a * r, y + b * r, r * 0.11, { fill: 'ink', stroke: 'ink' });
    });
  const badge = (n, x, y, col) => {
    d.circle(x, y, 14, { fill: c.bg, stroke: col, strokeWidth: 1.6, roughness: 0.4 });
    d.text(x, y - 12, String(n), { size: 18, color: col, align: 'center' });
  };

  // the rack prop always paints some units blue. Blue means "the app" here, so every unit gets its rack's own color
  const recolor = (s, fill) => {
    const box = s.box.bind(s);
    s.box = (...a) => {
      const o = a.pop();
      return box(...a, { ...o, fill });
    };
  };
  // an arrow with its number sitting in a gap in the line
  const numbered = (n, [px, py], [qx, qy], mx, my, col) => {
    const L = Math.hypot(qx - px, qy - py),
      ux = (qx - px) / L,
      uy = (qy - py) / L,
      o = { color: col, width: 2.4 };
    d.line(
      [
        [px, py],
        [mx - ux * 16, my - uy * 16],
      ],
      o,
    );
    d.freeArrow(
      [
        [mx + ux * 16, my + uy * 16],
        [qx, qy],
      ],
      o,
    );
    badge(n, mx, my, col);
  };
  const panel = (i, head, caption, { url, urlColor = 'mute', app = true, google = true, screen }, msgs) => {
    const x = 40 + (i % 3) * 350,
      y = 118 + Math.floor(i / 3) * 490,
      by = y + 36,
      bot = by + BH,
      ry = bot + GAP,
      L = x + 48,
      R = x + W - 48;
    d.text(x, y, head, { size: 22 });
    // the browser window, showing what you see at that moment
    d.poly(
      [
        [x, by],
        [x + W, by],
        [x + W, bot],
        [x, bot],
      ],
      { fill: 'bg', stroke: 'ink', width: 1.6, roughness: 0.5 },
    );
    d.poly(
      [
        [x, by],
        [x + W, by],
        [x + W, by + 30],
        [x, by + 30],
      ],
      { fill: 'gray', stroke: 'ink', width: 1.6, roughness: 0.5 },
    );
    for (const k of [14, 27, 40]) d.circle(x + k, by + 15, 3.4, { fill: 'ink', stroke: 'ink' });
    d.poly(
      [
        [x + 52, by + 2],
        [x + W - 8, by + 2],
        [x + W - 8, by + 28],
        [x + 52, by + 28],
      ],
      { fill: 'bg', stroke: 'gray', width: 1, roughness: 0 },
    );
    d.text(x + 60, by + 4, url, { size: 18, color: urlColor });
    screen(x + W / 2, by + 71);
    for (const [cx, on, col, name] of [
      [L, app, APP, 'The app'],
      [R, google, GOO, 'Google'],
    ]) {
      d.scene3({ yaw: 24, pitch: 14, fit: [cx - 48, ry, 96, RH] }, s => {
        recolor(s, on ? col : 'gray');
        s.prop('rack', {
          units: 5,
          name: name + i,
          fill: on ? col : 'gray',
          lights: on ? ['green', 'green', 'yellow'] : ['gray'],
        });
      });
      d.text(cx, ry + RH + 6, name, { size: 20, color: on ? col : 'mute', align: 'center' });
    }
    msgs({ x, L, R, top: bot + 6, low: ry - 8, bot, ry, mid: x + W / 2 });
    d.text(x, ry + RH + 38, caption, { size: 18, color: 'mute' });
  };
  // a message between the browser and a rack. row 0 is the upper label, row 1 the lower one
  const post = (g, n, side, up, col, words, pic, { row = 0, off = 0, only, under } = {}) => {
    const k = side === 'app' ? 1 : -1,
      ax = (side === 'app' ? g.L : g.R) + off * k,
      ly = only ? (g.top + g.low) / 2 : g.top + 28 + row * 56;
    numbered(n, [ax, up ? g.low : g.top], [ax, up ? g.top : g.low], ax, ly, col);
    const px = (side === 'app' ? g.L : g.R) + k * (only ? 44 : 64);
    if (under) {
      pic(px + k * 18, ly - 12);
      d.text(px + k * 18, ly + 6, words, { size: 18, color: col, align: 'center' });
      return;
    }
    pic(px, ly);
    d.text(px + k * 30, ly - 11.5 * words.split('\n').length, words, {
      size: 18,
      color: col,
      align: k > 0 ? 'left' : 'right',
    });
  };
  const icon =
    (name, fill, size = 42) =>
    (x, y) =>
      d.icon(name, x, y, size, { fill });
  const button = (words, x, y, w, fill) => {
    d.poly(
      [
        [x - w / 2, y - 18],
        [x + w / 2, y - 18],
        [x + w / 2, y + 18],
        [x - w / 2, y + 18],
      ],
      { fill, stroke: 'ink', width: 1.5, roughness: 0.5 },
    );
    d.text(x, y - 11, words, { size: 18, align: 'center' });
  };
  const cursor = (x, y) =>
    d.poly(
      [
        [0, 0],
        [0, 24],
        [6, 18],
        [10, 27],
        [15, 25],
        [11, 16],
        [19, 16],
      ].map(([a, b]) => [x + a, y + b]),
      { fill: 'bg', stroke: 'ink', width: 1.6, roughness: 0.2 },
    );

  panel(
    0,
    'You click the button',
    'The app does not sign you in itself.\nIt sends your browser to Google.',
    {
      url: 'the-app.com',
      urlColor: APP,
      google: false,
      screen: (x, y) => {
        button('Sign in with Google', x, y, 196, 'yellow');
        cursor(x + 88, y + 9);
      },
    },
    g => {
      post(g, 1, 'app', false, YOU, '“sign me in”', icon('envelope', 'gray'), { off: -22 });
      post(g, 2, 'app', true, APP, '“go to Google,\nshow this request”', icon('page', APP), { row: 1, off: 22 });
    },
  );
  panel(
    1,
    'Google asks who you are',
    'It says which app is asking, and what\nit wants: your name and email.',
    {
      url: 'accounts.google.com',
      urlColor: GOO,
      app: false,
      screen: (x, y) => {
        d.text(x - 130, y - 12, 'Email', { size: 18 });
        d.poly(
          [
            [x - 74, y - 18],
            [x + 130, y - 18],
            [x + 130, y + 18],
            [x - 74, y + 18],
          ],
          { fill: 'bg', stroke: 'ink', width: 1.4, roughness: 0.5 },
        );
        d.line(
          [
            [x - 62, y - 10],
            [x - 62, y + 10],
          ],
          { width: 1.6 },
        );
      },
    },
    g => {
      post(g, 3, 'google', false, YOU, 'the app’s request', icon('page', APP), { off: -22 });
      post(g, 4, 'google', true, GOO, 'Google’s own\nsign-in page', icon('browser', GOO), { row: 1, off: 22 });
    },
  );
  panel(
    2,
    'You prove it, and say yes',
    'This goes to Google and nowhere else.\nAlready signed in? Just pick yourself.',
    {
      url: 'accounts.google.com',
      urlColor: GOO,
      app: false,
      screen: (x, y) => {
        d.poly(
          [
            [x - 134, y - 18],
            [x + 26, y - 18],
            [x + 26, y + 18],
            [x - 134, y + 18],
          ],
          { fill: 'bg', stroke: 'ink', width: 1.4, roughness: 0.5 },
        );
        for (let k = 0; k < 8; k++) d.circle(x - 116 + k * 15, y, 3.6, { fill: 'ink', stroke: 'ink' });
        button('Allow', x + 88, y, 88, GOO);
      },
    },
    g => {
      post(g, 5, 'google', false, YOU, 'your password,\nand your OK', icon('lock', 'red', 50), { only: true });
    },
  );
  panel(
    3,
    'Google sends a one-time code',
    'It comes back through your browser.\nOn its own, the code is useless.',
    {
      url: 'the-app.com/?code=4/0Ab…',
      urlColor: APP,
      screen: (x, y) => d.text(x, y - 12, 'one moment…', { size: 18, color: 'mute', align: 'center' }),
    },
    g => {
      post(g, 6, 'google', true, GOO, 'code', (x, y) => ticket(x, y), { only: true, under: true });
      post(g, 7, 'app', false, YOU, 'same code', (x, y) => ticket(x, y), { only: true, under: true });
    },
  );
  panel(
    4,
    'The app trades the code in',
    'Server to server, not through you.\nThe key proves it is really the app.',
    {
      url: 'the-app.com',
      screen: (x, y) => d.text(x, y - 12, 'one moment…', { size: 18, color: 'mute', align: 'center' }),
    },
    g => {
      const a = g.L + 50,
        b = g.R - 50,
        y1 = g.ry + 18,
        y2 = g.ry + 100;
      numbered(8, [a, y1], [b, y1], g.mid, y1, APP);
      ticket(g.mid - 34, y1 - 44);
      d.text(g.mid, y1 - 57, '+', { size: 20, align: 'center' });
      d.icon('key', g.mid + 36, y1 - 44, 48, { fill: APP });
      d.text(g.mid, y1 - 96, 'code + the app’s secret key', { size: 18, color: APP, align: 'center' });
      numbered(9, [b, y2], [a, y2], g.mid, y2, GOO);
      d.icon('certificate', g.mid, y2 - 41, 40, { fill: GOO });
      d.text(g.mid, y2 + 20, 'signed note', { size: 18, color: GOO, align: 'center' });
    },
  );
  panel(
    5,
    'You are in',
    'The app checks Google’s signature,\nthen remembers you with a cookie.',
    {
      url: 'the-app.com',
      urlColor: APP,
      google: false,
      screen: (x, y) => {
        d.icon('check', x - 56, y, 42, { fill: 'green' });
        d.text(x - 24, y - 14, 'Hi, Ana!', { size: 22 });
      },
    },
    g => {
      post(g, 10, 'app', true, APP, 'the app’s own cookie', (x, y) => cookie(x, y, 20), { only: true });
    },
  );

  const y = 1110;
  d.line(
    [
      [40, y - 14],
      [1060, y - 14],
    ],
    { width: 1, color: 'mute', roughness: 0 },
  );
  d.text(40, y, 'What was sent, and who ever holds it', { size: 22 });
  [
    ['Password', 'you and\nGoogle only', (a, b) => d.icon('lock', a, b, 46, { fill: 'red' })],
    ['One-time code', 'you, Google\nand the app', (a, b) => ticket(a, b)],
    ['Client secret', 'the app\nand Google', (a, b) => d.icon('key', a, b, 46, { fill: APP })],
    ['ID token', 'the signed note:\nGoogle, the app', (a, b) => d.icon('certificate', a, b, 46, { fill: GOO })],
    ['Session cookie', 'you and\nthe app', (a, b) => cookie(a, b, 20)],
  ].forEach(([h, t, pic], i) => {
    const x = 40 + i * 207;
    pic(x + 24, y + 76);
    d.text(x + 56, y + 42, h, { size: 20 });
    d.text(x + 56, y + 68, t, { size: 18, color: 'mute' });
  });
  d.text(
    40,
    y + 132,
    'This is the standard web sign-in (authorization code flow). Some apps use a pop-up that skips the code\nand hands the ID token to your browser, which passes it to the app.',
    { size: 18, color: 'mute' },
  );
};
