// A system story as four pictures of the same two machines. Only what changed is new in each one.
const W = 500,
  H = 296;
export default d => {
  d.setup({
    message:
      'Your browser finds the server, checks that it answers, agrees on a secret key with it, and only then asks for the page.',
    rules: { maxColors: 16 },
  });
  d.title('What happens before a web page opens');
  const panel = (col, row, n, head, note, color, { other = 'rack', to = 'Web server' } = {}) => {
    const x = 40 + col * (W + 40),
      y = 96 + row * (H + 34);
    d.text(x, y, `${n}  ${head}`, { size: 24, color });
    d.text(x, y + 32, note, { size: 18, color: 'mute' });
    d.scene3({ yaw: 24, pitch: 16, fit: [x, y + 96, 128, 128] }, s => s.prop('laptop'));
    d.scene3({ yaw: -24, pitch: 14, fit: [x + W - 122, y + 66, 118, 190] }, s =>
      s.prop('rack', other === 'dns' ? { units: 4, lights: ['yellow'] } : {}),
    );
    d.text(x + 62, y + 262, 'Your browser', { align: 'center' });
    d.text(x + W - 63, y + 262, to, { align: 'center' });
    const send = (dir, yy, words, o = {}) => {
      const a = x + 146,
        b = x + W - 140;
      if (words) d.text((a + b) / 2, y + yy - 33, words, { align: 'center', color: o.color });
      d.freeArrow(
        dir > 0
          ? [
              [a, y + yy],
              [b, y + yy],
            ]
          : [
              [b, y + yy],
              [a, y + yy],
            ],
        o,
      );
    };
    return { x, y, mid: x + W / 2 + 3, send };
  };
  let p = panel(0, 0, 1, 'Find it', 'Look the name up, like in a phone book', 'ink', {
    other: 'dns',
    to: 'DNS server',
  });
  p.send(1, 118, 'example.com?');
  d.icon('book', p.mid, p.y + 162, 58, { fill: 'yellow' });
  p.send(-1, 230, '203.0.113.7');
  p = panel(1, 0, 2, 'Say hello', 'TCP: do we hear each other?', 'ink');
  p.send(1, 118, 'Hear me? (SYN)');
  p.send(-1, 174, 'Yes. You? (SYN-ACK)');
  p.send(1, 230, 'Yes! (ACK)');
  p = panel(0, 1, 3, 'Agree on a key', 'TLS 1.3: swap halves, prove who you are', 'green');
  d.icon('piece', p.mid - 42, p.y + 96, 46, { fill: 'blue' });
  d.icon('piece', p.mid + 42, p.y + 96, 46, { fill: 'yellow' });
  d.freeArrow(
    [
      [p.x + 146, p.y + 134],
      [p.x + W - 140, p.y + 134],
    ],
    { startArrowhead: 'arrow' },
  );
  d.text(p.mid, p.y + 142, 'key shares cross', { size: 18, align: 'center' });
  d.icon('certificate', p.mid, p.y + 206, 62, { fill: 'green' });
  p.send(-1, 246, '', { color: 'green' });
  d.text(p.mid, p.y + 254, '"I am example.com"', { size: 18, align: 'center', color: 'green' });
  for (const kx of [p.x + 62, p.x + W - 63]) d.icon('key', kx, p.y + 311, 50, { fill: 'green' });
  d.text(p.mid, p.y + 298, 'same key, never sent', { size: 18, align: 'center', color: 'green' });
  p = panel(1, 1, 4, 'Ask for the page', 'HTTP, locked with that key', 'green');
  p.send(1, 146, '');
  d.icon('envelope', p.mid - 24, p.y + 110, 58, { fill: 'green' });
  d.icon('lock', p.mid + 36, p.y + 108, 44, { fill: 'green' });
  d.text(p.mid, p.y + 152, 'GET /', { size: 18, align: 'center' });
  p.send(-1, 250, '');
  d.icon('page', p.mid - 22, p.y + 210, 60, { fill: 'green' });
  d.icon('lock', p.mid + 36, p.y + 212, 44, { fill: 'green' });
  d.text(p.mid, p.y + 256, '200 OK + page', { size: 18, align: 'center' });
  d.notes(
    [
      {
        head: 'Steps 1 and 2 are open',
        text: 'Anyone on the path can usually read them. The first TLS message still shows the site name.',
      },
      {
        head: 'After the key, all is locked',
        text: 'Each side mixes the other half with its own secret and gets the same key. A listener can’t.',
        color: 'green',
      },
    ],
    { y: 96 + 2 * (H + 34) + 36 },
  );
};
