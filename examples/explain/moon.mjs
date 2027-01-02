// The short way: 3D, six steps, two guesses, a slider and a quick check. Copy this one for "explain X" and "explain X in 3D".
const sun = [-1, 0, 0],
  moon = a => [3 * Math.cos(((180 + a) * Math.PI) / 180), 3 * Math.sin(((180 + a) * Math.PI) / 180), 0];
const phase = a =>
  ['New moon', 'Crescent', 'First quarter', 'Gibbous', 'Full moon', 'Gibbous', 'Last quarter', 'Crescent'][
    Math.round((a % 360) / 45) % 8
  ];
export default {
  kind: 'explain',
  title: 'Why the Moon has phases',
  keep: 'Half the Moon is always lit. The phase is how much of that half faces us.',
  vars: { a: 50 },
  view: { yaw: 20, pitch: 32 },
  room: [40, 40, 660, 500],
  world: {
    light: w => {
      for (const y of [-2, 0, 2]) w.arrow([-4.9, y, 0], [-3.8, y, 0], { color: w.k.pen.yellow[0] });
      w.label('Sunlight', [-4.35, 2, 0], { color: w.k.pen.yellow[0] });
    },
    earth: w => w.ball([0, 0, 0], 0.8, { fill: w.k.pen.blue[1], lit: sun }).label('Earth', [0, 0, 0.8]),
    orbit: w => w.curve(t => moon(t * 360), { color: w.k.c.mute, width: 1.5, dash: true }),
    moon: (w, v) =>
      w.ball(moon(v.a), 0.42, { fill: w.k.pen.yellow[1], lit: sun }).label(
        'Moon',
        moon(v.a).map((x, i) => x + (i === 2 ? 0.42 : 0)),
      ),
    sight: (w, v) => {
      const m = moon(v.a);
      w.arrow(
        m.map(x => x * 0.27),
        m.map(x => x * 0.84),
        { color: w.k.pen.violet[0], width: 2 },
      );
    },
  },
  flat: {
    // what someone on Earth sees: the same ball, looked at along the violet arrow
    seen(k, v) {
      const a = (v.a * Math.PI) / 180,
        R = 80,
        x = 800,
        y = 240,
        right = Math.sin(a) >= 0 ? 1 : -1,
        dark = k.meta.theme === 'dark' ? '#33302a' : '#4a4a4a',
        arc = Array.from({ length: 25 }, (_, i) => -Math.PI / 2 + (i * Math.PI) / 24),
        limb = arc.map(t => [x + right * R * Math.cos(t), y + R * Math.sin(t)]),
        edge = [...arc].reverse().map(t => [x + right * R * Math.cos(a) * Math.cos(t), y + R * Math.sin(t)]);
      k.circle(x, y, R, { fill: dark, stroke: null });
      if (v.a % 360 > 2 && v.a % 360 < 358) k.poly([...limb, ...edge], { fill: k.pen.yellow[1], stroke: null });
      k.circle(x, y, R, { fill: 'transparent' });
      k.text(x, 110, 'Seen from Earth', { align: 'center', size: 22, color: k.pen.violet[0] });
      k.text(x, 340, phase(v.a), { align: 'center', size: 26 });
      k.text(x, 440, 'Not to scale. The real orbit is\ntilted 5°, so the Moon usually\nmisses Earth’s shadow.', {
        align: 'center',
        size: 18,
        color: k.c.mute,
      });
    },
  },
  steps: [
    { say: 'Night after night, the Moon shows us another shape. Why?', draw: ['light', 'earth', 'moon'] },
    {
      guess: {
        ask: 'Part of the Moon is dark. What makes it dark?',
        options: [
          { t: 'Earth’s shadow falls on it' },
          { t: 'It faces away from the Sun', ok: true },
          { t: 'Clouds on Earth cover it' },
        ],
      },
      say: 'Not Earth’s shadow. Sunlight comes from one side, so half of every ball is lit.',
    },
    { say: 'The Moon goes around us. Its lit half always faces the Sun.', draw: 'orbit', to: { a: 130 } },
    { say: 'We look along this line, so we see only part of the lit half.', draw: ['sight', 'seen'] },
    {
      guess: {
        ask: 'When will we see the whole lit half?',
        options: [
          { t: 'When Earth is in the middle', ok: true },
          { t: 'When the Moon is in the middle' },
          { t: 'When the Moon is off to the side' },
        ],
      },
      say: 'Far side from the Sun: the whole lit half faces us. *Full moon.*',
      to: { a: 180 },
    },
    {
      say: 'Between us and the Sun: the lit half faces away. *New moon.*',
      to: { a: 360 },
      look: { yaw: 0, pitch: 45 },
      dur: 3,
    },
  ],
  play: { of: 'a', min: 0, max: 360, step: 1, label: 'Moon', unit: '°', loop: 12 },
  check: [
    {
      to: { a: 270 },
      hide: 'seen',
      ask: 'The Moon is here now. What do we see from Earth?',
      hint: 'Look along the violet arrow. How much of the side facing us is lit?',
      options: [
        { t: 'A half moon', ok: true, why: 'Yes. We look at it from the side, so half of what we see is lit.' },
        { t: 'A full moon', why: 'For that the Moon must be on the far side from the Sun, with Earth in the middle.' },
        { t: 'A new moon', why: 'For that the Moon must be between us and the Sun, with its lit half turned away.' },
      ],
    },
  ],
};
