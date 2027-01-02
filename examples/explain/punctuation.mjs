// "; however," ", however," ". However,": clauses are planks on legs. Two legs (who, does what) and it stands by itself. All sentences are original.
// Blue is the first piece, green the second, yellow is however, violet a mark that works, red anything that breaks.
const G = 345,
  CW = 0.5; // the ground, and an average letter width
/** A plank with words. legs: [where, label], where is a word in it or a place from 0 to 1 along it. */
function plank(k, x, y, w, text, col, { h = 60, size = 26, legs = [], only } = {}) {
  const at = legs.map(([p, label]) => {
      const i = typeof p === 'number' ? -1 : text.indexOf(p);
      return [i < 0 ? x + w * p : x + w / 2 + (i + p.length / 2 - text.length / 2) * size * CW, label];
    }),
    tight = at.length > 1 && at[1][0] - at[0][0] < 90;
  at.forEach(([lx, label], n) => {
    k.line(
      [
        [lx, y + h + 3],
        [lx, G],
      ],
      { strokeWidth: 6, strokeColor: k.pen[col][0], roughness: 0.6 },
    );
    k.line(
      [
        [lx - 13, G],
        [lx + 13, G],
      ],
      { strokeWidth: 6, strokeColor: k.pen[col][0], roughness: 0.6 },
    );
    if (label)
      k.text(tight ? lx + (n ? -12 : 14) : lx, G + 9, label, {
        size: 20,
        align: tight ? (n ? 'left' : 'right') : 'center',
        color: k.pen[col][0],
      });
  });
  if (!only) k.box(undefined, x, y, w, h, text, { size, fill: k.pen[col][1], strokeColor: k.pen[col][0], hatch: true });
}
const floor = k =>
  k.line(
    [
      [30, G + 4],
      [930, G + 4],
    ],
    { strokeColor: k.c.mute, strokeWidth: 2 },
  );
const tag = (k, x, y, text = 'however', w = 128) =>
  k.box(undefined, x, y, w, 46, text, { size: 24, fill: k.pen.yellow[1], strokeColor: k.pen.yellow[0] });
const mark = (k, x, y, m, col = 'violet', r = 34) => {
  k.circle(x, y, r, { fill: k.c.bg, stroke: k.pen[col][0], width: 3 });
  k.text(x, y - (m === ';' ? 38 : 46), m, { size: 56, align: 'center', color: k.pen[col][0], overArt: true });
};
const three = [
  [';', 'however,'],
  [',', 'however,'],
  ['.', 'However,'],
];

/** A question figure: two planks with a gap to fill. The answer grows the legs and fills the gap. */
const gap = (L, R) => k => {
  floor(k);
  plank(k, ...side(L, 0), L.t, 'blue', { ...L, legs: [] });
  plank(k, ...side(R, 1), R.t, 'green', { ...R, legs: [] });
  k.text(480, 178, '?', { size: 60, align: 'center', color: k.pen.violet[0] });
  k.line(
    [
      [404, 262],
      [556, 262],
    ],
    { strokeStyle: 'dashed', strokeColor: k.pen.violet[0] },
  );
};
const side = (p, right) => {
  const n = p.t.split('\n'),
    w = Math.max(...n.map(l => l.length)) * 24 * 0.53 + 40;
  p.h = 34 + n.length * 30;
  p.size = 24;
  return [right ? 572 : 388 - w, 250 - p.h, w];
};
/** Two words are two legs. One word is a piece on one leg. */
const feet = p =>
  p.legs.length === 1
    ? [[0.5, p.legs[0]]]
    : [
        [0.24, p.legs[0]],
        [0.76, p.legs[1]],
      ];
const fill = (L, R, m) => k => {
  for (const [p, i, col] of [
    [L, 0, 'blue'],
    [R, 1, 'green'],
  ]) {
    const [x, y, w] = side(p, i);
    plank(k, x, y, w, p.t, col, { ...p, legs: feet(p) });
    k.text(x + w / 2, G + 48, p.falls || 'stands alone', {
      size: 22,
      align: 'center',
      color: k.pen[p.falls ? 'red' : 'green'][0],
    });
  }
  k.poly(
    [
      [402, 170],
      [558, 170],
      [558, 268],
      [402, 268],
    ],
    { fill: k.c.bg, stroke: null },
  );
  k.text(480, 200, m, { size: 30, align: 'center', color: k.pen.violet[0] });
};
const item = (L, R, m, rest) => ({ show: gap(L, R), reveal: fill(L, R, m), ...rest });

export default {
  title: 'However: which mark?',
  keep: 'Cover “however”. Two pieces that stand get a semicolon or a period. One piece gets two commas.',
  scenes: [
    {
      name: 'puzzle',
      title: 'A puzzle',
      build(s) {
        three.forEach(([m, how], i) =>
          s.part('row' + i, k => {
            const y = 110 + i * 120;
            k.text(26, y + 2, 'ABC'[i], { size: 26, color: k.c.mute });
            k.text(424, y, 'The bridge looked weak', { size: 30, align: 'right' });
            mark(k, 466, y + 20, m, 'violet', 30);
            k.text(510, y, `${how} it held the truck.`, { size: 30 });
          }),
        );
        s.say('Three sentences. Same words, same meaning. Only one mark is different.');
        for (let i = 0; i < 3; i++) s.draw('row' + i, { dur: 1 });
        s.ask({
          id: 'guess',
          kind: 'pick',
          predict: true,
          ask: 'One of them is broken. Which one?',
          options: [{ t: 'A, with ;' }, { t: 'B, with ,', ok: true }, { t: 'C, with .' }],
        });
        s.say(v => (v.guess === 1 ? 'B it is. But can you say why?' : 'It’s B, the one with the comma.'));
        s.focus('row1');
        s.wait(0.3);
        s.say('Out loud you pause in all three, so your ear can’t decide. Let’s build them instead.');
        s.unfocus();
        s.wait(0.3);
      },
    },
    {
      name: 'stand',
      title: 'What stands',
      build(s) {
        s.part('floor', floor);
        s.part('whole', k =>
          plank(k, 90, 190, 330, 'The bridge held', 'blue', {
            size: 30,
            h: 66,
            legs: [
              ['The bridge', 'who'],
              ['held', 'does what'],
            ],
          }),
        );
        s.part('who', k => plank(k, 540, 190, 170, 'The bridge', 'red', { legs: [['The bridge', '']] }), {
          pivot: [625, G],
        });
        s.part('does', k => plank(k, 770, 190, 130, 'held it', 'red', { legs: [['held it', '']] }), {
          pivot: [835, G],
        });
        s.part(
          'lean',
          k =>
            plank(k, 540, 190, 330, 'although it held', 'red', {
              size: 28,
              legs: [
                ['it', ''],
                ['held', ''],
              ],
            }),
          { pivot: [778, G] },
        );
        s.part('however', k => tag(k, 640, 295), { pivot: [704, 341] });
        s.say('Almost every sentence stands on two legs: *who*, and *what they do*.');
        s.draw('floor', { dur: 0.6 });
        s.draw('whole', { dur: 1.6 });
        s.say('Take one leg away and it can’t stand by itself.');
        s.together(() => {
          s.draw('who', { dur: 0.9 });
          s.draw('does', { dur: 0.9, delay: 0.3 });
        });
        s.wait(0.2);
        s.together(() => {
          s.move('who', { rot: -17 }, { dur: 0.5 });
          s.move('does', { rot: 19 }, { dur: 0.5, delay: 0.15 });
        });
        s.ask({
          id: 'pick',
          kind: 'pick',
          ask: 'Which of these can’t stand by itself?',
          options: [
            { t: 'Trucks stop there', why: 'Short, but it has both legs: trucks (who) and stop (what they do).' },
            { t: 'Crossed the river', ok: true, why: 'Right. Who crossed? That leg is missing.' },
            { t: 'It held for years', why: '“It” counts as the who. Even “it held” is a whole sentence.' },
          ],
        });
        s.say('Words like *although*, *when* or *if* make a piece lean, even with both legs. It waits for the rest.');
        s.together(() => {
          s.hide('who');
          s.hide('does');
        });
        s.draw('lean', { dur: 1 });
        s.move('lean', { rot: 9 }, { dur: 0.6 });
        s.say('And *however*? No who, no doing. It can’t hold anything up.');
        s.hide('lean');
        s.move('however', { dy: -150, rot: -20 }, { dur: 0 });
        s.show('however', { dur: 0.3 });
        s.move('however', { dy: 0, rot: 0 }, { dur: 0.7 });
      },
    },
    {
      name: 'join',
      title: 'What joins',
      rules: { gap: 0 },
      build(s) {
        const A = k =>
            plank(k, 50, 190, 320, 'The bridge looked weak', 'blue', {
              size: 25,
              legs: [
                ['The bridge', 'who'],
                ['looked', 'does what'],
              ],
            }),
          B = (k, big) =>
            plank(k, 560, 190, 330, 'it held the truck', 'green', {
              size: 25,
              legs: [
                ['it', 'who'],
                ['held', 'does what'],
              ],
            });
        const X = v => 560 + v.ride * 202,
          spot = v => (v.ride < 0.3 ? 0 : v.ride < 0.75 ? 1 : 2),
          say = [
            'The bridge looked weak; however, it held the truck.',
            'The bridge looked weak; it, however, held the truck.',
            'The bridge looked weak; it held the truck, however.',
          ];
        s.vars({ ride: 0 });
        s.part('floor', floor);
        s.part('A', A);
        s.part('B', B, { pivot: [668, G] });
        s.part('tape', k => {
          k.poly(
            [
              [360, 200],
              [578, 200],
              [578, 238],
              [360, 238],
            ],
            { fill: k.pen.gray[1], stroke: k.c.mute, hatch: true },
          );
          mark(k, 465, 219, ',', 'violet', 30);
        });
        s.part('torn', k => {
          k.poly(
            [
              [360, 200],
              [412, 200],
              [400, 212],
              [414, 224],
              [402, 238],
              [360, 238],
            ],
            { fill: k.pen.gray[1], stroke: k.c.mute, hatch: true },
          );
          mark(k, 465, 219, ',', 'red', 30);
          k.text(465, 120, 'comma splice', { size: 26, align: 'center', color: k.pen.red[0] });
        });
        s.part('bolt', k => {
          for (const y of [207, 231])
            k.line(
              [
                [370, y],
                [560, y],
              ],
              { strokeWidth: 7, strokeColor: k.pen.violet[0], roughness: 0.5 },
            );
          mark(k, 465, 219, ';', 'violet', 40);
        });
        s.part('stop', k => mark(k, 465, 219, '.', 'violet', 34));
        s.part('rider', (k, v) => tag(k, X(v), 142));
        s.part('line', (k, v) => k.text(480, 425, say[spot(v)], { size: 32, align: 'center' }));
        const read = (n, t, col = 'ink') =>
          s.part(n, k =>
            k.text(480, 425, t, { size: 32, align: 'center', color: col in k.pen ? k.pen[col][0] : k.c.ink }),
          );
        read('r1', 'The bridge looked weak, it held the truck.', 'red');
        read('r2', 'The bridge looked weak; it held the truck.');
        read('r3', 'The bridge looked weak. It held the truck.');
        s.say('Here are two pieces. Each one stands by itself.');
        s.draw('floor', { dur: 0.4 });
        s.together(() => {
          s.draw('A', { dur: 1.3 });
          s.draw('B', { dur: 1.3, delay: 0.5 });
        });
        s.say('A comma is only tape.');
        s.draw('tape', { dur: 0.9 });
        s.draw('r1', { dur: 1 });
        s.say('It can’t hold two full sentences. On the SAT, this is an error.');
        s.together(() => {
          s.hide('tape', { dur: 0.1 });
          s.show('torn', { dur: 0.1 });
          s.move('B', { rot: 7, dx: 14 }, { dur: 0.6 });
        });
        s.wait(0.4);
        s.say('A semicolon is a real joint.');
        s.together(() => {
          s.hide('torn');
          s.move('B', { rot: 0, dx: 0 }, { dur: 0.6 });
        });
        s.hide('r1', { dur: 0.2 });
        s.draw('bolt', { dur: 1 });
        s.draw('r2', { dur: 1 });
        s.say('A period leaves two sentences, each on its own legs.');
        s.together(() => {
          s.hide('bolt');
          s.hide('r2');
        });
        s.draw('stop', { dur: 0.6 });
        s.draw('r3', { dur: 1 });
        s.say('So where is *however*? It just rides on the second piece.');
        s.together(() => {
          s.hide('stop');
          s.hide('r3');
          s.draw('bolt', { dur: 0.7, delay: 0.3 });
        });
        s.move('rider', { dy: -90 }, { dur: 0 });
        s.show('rider', { dur: 0.3 });
        s.move('rider', { dy: 0 }, { dur: 0.6 });
        s.draw('line', { dur: 1 });
        s.ask({
          id: 'slide',
          kind: 'drag',
          ask: 'Drag *however* along the second piece. Watch the semicolon.',
          demo: { ride: 1 },
          goal: v => v.ride > 0.75 || 'Keep going, all the way to the end.',
          done: '*However* moved. The semicolon stayed at the joint, because the joint needs it.',
          handles: [
            {
              label: 'However',
              color: 'yellow',
              at: v => [X(v) + 64, 130],
              set: x => ({ ride: Math.max(0, Math.min(1, (x - 624) / 202)) }),
              step: 60,
              say: v => say[spot(v)],
            },
          ],
        });
        s.wait(0.3);
      },
    },
    {
      name: 'inside',
      title: 'In the middle',
      build(s) {
        const L = k => plank(k, 150, 190, 190, 'The bridge', 'blue', { size: 28, legs: [['The bridge', 'who']] }),
          R = k => plank(k, 560, 190, 250, 'held the truck', 'blue', { size: 28, legs: [['held', 'does what']] });
        s.part('floor', floor);
        s.part('beam', k =>
          k.line(
            [
              [150, 256],
              [810, 256],
            ],
            { strokeWidth: 9, strokeColor: k.pen.blue[0], roughness: 0.5 },
          ),
        );
        s.part('L', L, { pivot: [245, G] });
        s.part('R', R, { pivot: [610, G] });
        s.part('tag', k => tag(k, 386, 197));
        s.part('cut', k => mark(k, 450, 120, ';', 'red'));
        s.part('commas', k => {
          for (const x of [362, 538]) k.text(x, 170, ',', { size: 60, align: 'center', color: k.pen.violet[0] });
        });
        for (const [n, t, col] of [
          ['r1', 'The bridge; however, held the truck.', 'red'],
          ['r2', 'The bridge, however, held the truck.', 'ink'],
          ['r3', 'The bridge held the truck.', 'ink'],
        ])
          s.part(n, k =>
            k.text(480, 425, t, { size: 32, align: 'center', color: col in k.pen ? k.pen[col][0] : k.c.ink }),
          );
        s.part('short', k =>
          k.line(
            [
              [150, 256],
              [600, 256],
            ],
            { strokeWidth: 9, strokeColor: k.pen.blue[0], roughness: 0.5 },
          ),
        );
        s.say('Now put *however* somewhere else: inside a single sentence.');
        s.show('floor');
        s.together(() => {
          s.draw('L');
          s.draw('R', { delay: 0.3 });
          s.draw('beam', { delay: 0.8 });
        });
        s.move('tag', { dy: -120 }, { dur: 0 });
        s.show('tag', { dur: 0.3 });
        s.move('tag', { dy: 0 }, { dur: 0.6 });
        s.ask({
          id: 'marks',
          kind: 'pick',
          predict: true,
          ask: 'The bridge  ?  held the truck. Which marks go around *however*?',
          options: [{ t: '; however,' }, { t: ', however,', ok: true }, { t: '. However,' }],
        });
        s.say('Try cutting it with a semicolon…');
        s.draw('cut', { dur: 0.6 });
        s.draw('r1', { dur: 0.9 });
        s.hide('beam', { dur: 0.2 });
        s.together(() => {
          s.move('L', { rot: -15 }, { dur: 0.5 });
          s.move('R', { rot: 11 }, { dur: 0.5, delay: 0.1 });
        });
        s.say(
          v =>
            (v.marks === 1 ? 'You saw it coming. ' : '') + 'One leg each. Both sides fall, and a period does the same.',
        );
        s.wait(0.5);
        s.say('So don’t cut. Clip *however* in, with a comma on each side.');
        s.together(() => {
          s.hide('cut');
          s.hide('r1');
          s.move('L', { rot: 0 }, { dur: 0.6 });
          s.move('R', { rot: 0 }, { dur: 0.6 });
          s.draw('beam', { dur: 0.6, delay: 0.4 });
        });
        s.draw('commas', { dur: 0.5 });
        s.draw('r2', { dur: 1 });
        s.say('Here’s the proof: lift it out, and the sentence closes up and still stands.');
        s.together(() => {
          s.move('tag', { dy: -120 }, { dur: 0.8 });
          s.move('commas', { dy: -120 }, { dur: 0.8 });
        });
        s.together(() => {
          s.hide('beam', { dur: 0.2 });
          s.move('R', { dx: -202 }, { dur: 0.9 });
          s.show('short', { delay: 0.7, dur: 0.2 });
          s.hide('r2');
          s.show('r3', { delay: 0.7 });
        });
      },
    },
    {
      name: 'rule',
      title: 'The rule',
      build(s) {
        const box =
          (id, x, y, w, h, t, col, size = 26) =>
          k =>
            k.box(id, x, y, w, h, t, { size, fill: k.pen[col][1], strokeColor: k.pen[col][0], hatch: true });
        s.part('start', box('a', 330, 40, 300, 62, 'Cover “however”', 'yellow'));
        s.part('ask', k => k.text(480, 134, 'Does each side stand by itself?', { size: 28, align: 'center' }));
        const branch = (x, word, y1) => k => {
          k.freeArrow(
            [
              [480 + (x > 480 ? 60 : -60), 182],
              [x, 262],
            ],
            { strokeColor: k.c.ink },
          );
          k.text(x > 480 ? 680 : 280, 196, word, { size: 26, align: 'center' });
        };
        s.part('yes', branch(250, 'yes'));
        s.part('no', branch(710, 'no'));
        s.part('two', k => {
          k.text(250, 276, 'two pieces', { size: 24, align: 'center', color: k.c.mute });
          box('b', 130, 316, 240, 56, '; however,', 'violet', 30)(k);
          box('c', 130, 390, 240, 56, '. However,', 'violet', 30)(k);
        });
        s.part('one', k => {
          k.text(710, 276, 'one piece', { size: 24, align: 'center', color: k.c.mute });
          box('d', 590, 316, 240, 56, ', however,', 'violet', 30)(k);
        });
        s.say('That gives you a test. First, cover *however*.');
        s.draw('start', { dur: 0.9 });
        s.say('Then check both sides for two legs.');
        s.draw('ask', { dur: 0.9 });
        s.say('Both stand? Cut there: semicolon or period.');
        s.draw('yes', { dur: 0.6 });
        s.draw('two', { dur: 1.2 });
        s.say('One side falls? It’s a single sentence, so clip *however* in with two commas.');
        s.draw('no', { dur: 0.6 });
        s.draw('one', { dur: 0.8 });
        s.say('This test is for the *however* that means “but”. There is another one, coming up.');
        s.wait(0.3);
      },
    },
    {
      name: 'example',
      title: 'Worked example',
      build(s) {
        const A = { t: 'The recipe asked\nfor butter', legs: ['recipe', 'asked'] },
          B = { t: 'Priya used\nolive oil', legs: ['Priya', 'used'] };
        s.part('floor', floor);
        const P = (p, i, col, legs) => k => {
          const [x, y, w] = side(p, i);
          plank(k, x, y, w, p.t, col, { ...p, legs: legs ? feet(p) : [], only: legs });
        };
        s.part('a', P(A, 0, 'blue'));
        s.part('b', P(B, 1, 'green'));
        s.part('tag', k => tag(k, 416, 196));
        s.part('cover', k =>
          k.poly(
            [
              [404, 180],
              [556, 180],
              [556, 258],
              [404, 258],
            ],
            { fill: k.pen.gray[1], stroke: k.c.mute, hatch: true },
          ),
        );
        s.part('al', P(A, 0, 'blue', 1));
        s.part('bl', P(B, 1, 'green', 1));
        s.part('fix', k => k.text(480, 96, '; however,', { size: 40, align: 'center', color: k.pen.violet[0] }));
        s.part('C', k => plank(k, 264, 186, 124, 'Priya', 'blue', { size: 24, h: 64, legs: [[0.5, 'Priya']] }));
        s.part('D', k =>
          plank(k, 572, 186, 200, 'used olive oil', 'blue', { size: 24, h: 64, legs: [['used', 'used']] }),
        );
        s.part('fix2', k => k.text(480, 96, ', however,', { size: 40, align: 'center', color: k.pen.violet[0] }));
        s.say('Try it on a new one. No marks yet.');
        s.draw('floor', { dur: 0.4 });
        s.together(() => {
          s.draw('a');
          s.draw('b', { delay: 0.4 });
        });
        s.draw('tag', { dur: 0.5 });
        s.say('Cover *however*.');
        s.draw('cover', { dur: 0.8 });
        s.ask({
          id: 'stand',
          kind: 'pick',
          predict: true,
          ask: 'Which side can stand by itself?',
          options: [{ t: 'Only the left side' }, { t: 'Only the right side' }, { t: 'Both of the sides', ok: true }],
        });
        s.say('Left: the recipe asked. It stands. Right: Priya used. It stands too.');
        s.draw('al', { dur: 0.9 });
        s.draw('bl', { dur: 0.9 });
        s.say('Two pieces, so cut: a semicolon before, a comma after. A period works as well.');
        s.hide('cover');
        s.draw('fix', { dur: 0.8 });
        s.say('Now make it shorter: only Priya.');
        s.together(() => {
          for (const n of ['a', 'al', 'b', 'bl', 'fix']) s.hide(n);
        });
        s.together(() => {
          s.draw('C', { dur: 0.8 });
          s.draw('D', { dur: 0.8, delay: 0.3 });
        });
        s.ask({
          id: 'twin',
          kind: 'pick',
          ask: 'Priya  ?  used olive oil. Which marks now?',
          back: 'inside',
          options: [
            { t: '; however,', why: 'Cover *however*. Can “Priya” stand by itself? It has a who, but no doing.' },
            {
              t: ', however,',
              ok: true,
              why: 'Yes. “Priya” is only the who. Its other leg is on the right, so this is one piece.',
            },
            { t: '. However,', why: 'Then “Priya.” would be a whole sentence. One leg is missing.' },
          ],
        });
        s.draw('fix2', { dur: 0.6 });
        s.wait(2.4);
      },
    },
  ],

  followups: [
    {
      show: k => {
        floor(k);
        plank(k, 50, 190, 320, 'The bridge looked weak', 'blue', {
          size: 25,
          legs: [
            ['The bridge', 'who'],
            ['looked', 'does what'],
          ],
        });
        plank(k, 570, 190, 330, 'it held the truck', 'green', {
          size: 25,
          legs: [
            ['it', 'who'],
            ['held', 'does what'],
          ],
        });
        k.box(undefined, 412, 196, 116, 50, 'but', { size: 28, fill: k.pen.yellow[1], strokeColor: k.pen.yellow[0] });
      },
      ask: 'What if the word is *but* instead of *however*?',
      back: 'join',
      options: [
        {
          t: 'weak, but it held',
          ok: true,
          why: 'Yes. *But* is glue, so a comma plus *but* can join two full pieces. *However* only rides along.',
        },
        { t: 'weak but, it held', why: 'The comma goes before *but*, at the joint. Nothing needs one after it here.' },
        { t: 'weak, but, it held', why: '*But* isn’t clipped in like *however*. One comma, before it, is enough.' },
      ],
    },
    {
      show: k => {
        k.text(480, 200, 'However hard she pushed,\nthe door stayed shut.', { size: 44, align: 'center' });
      },
      reveal: k => k.text(480, 350, 'no matter how hard', { size: 32, align: 'center', color: k.pen.yellow[0] }),
      ask: 'This one is correct. Why is there no comma after *However*?',
      back: 'rule',
      options: [
        {
          t: 'It means “no matter how”',
          ok: true,
          why: 'Right. Here it belongs to “hard”, so nothing may come between them. The test is only for the *however* that means “but”.',
        },
        {
          t: 'It is the very first word',
          why: 'Being first isn’t the reason. “However, the door stayed shut” does need a comma.',
        },
        {
          t: 'The sentence is short',
          why: 'Length never decides. Try putting “but” in its place. Does it still make sense?',
        },
      ],
    },
    {
      show: k => {
        k.text(480, 130, 'Most of the old maps were useless.', { size: 34, align: 'center' });
        k.text(480, 230, 'One was accurate   ?   it led us to the spring.', { size: 34, align: 'center' });
      },
      reveal: k => {
        k.freeArrow(
          [
            [770, 332],
            [905, 250],
            [786, 158],
          ],
          { smooth: true, strokeColor: k.pen.yellow[0] },
        );
        k.text(750, 318, 'however argues with “useless”', { size: 26, align: 'right', color: k.pen.yellow[0] });
      },
      ask: 'A sneaky one. Which marks make sense?',
      back: 'join',
      options: [
        {
          t: '; however,',
          why: 'This would say that leading us to the spring is surprising for an accurate map. What is *however* arguing against?',
        },
        {
          t: ', however;',
          ok: true,
          why: 'Yes. It argues with “useless”, so it rides at the end of the first piece. The semicolon still sits at the joint.',
        },
        { t: ', however,', why: 'Both sides stand by themselves, so commas alone can’t hold them.' },
      ],
    },
  ],

  quiz: [
    item(
      { t: 'The lake\nlooked frozen', legs: ['lake', 'looked'] },
      { t: 'the ice cracked\nunder one foot', legs: ['ice', 'cracked'] },
      '; however,',
      {
        ask: 'Pick the marks that work.',
        back: 'join',
        options: [
          {
            t: ', however,',
            why: 'Both sides stand by themselves. That’s tape between two full sentences: a comma splice.',
          },
          { t: '; however,', ok: true, why: 'Yes. Two pieces that stand, joined by a semicolon.' },
          { t: 'however', why: 'With no mark at all, two sentences run into each other.' },
          {
            t: ', however;',
            why: 'Then *however* would ride on “The lake looked frozen” and argue with something before it. Nothing comes before.',
          },
        ],
      },
    ),
    item(
      { t: 'The smallest\nkitten', legs: ['kitten'], falls: 'can’t stand alone' },
      { t: 'ate the most', legs: ['ate'], falls: 'can’t stand alone' },
      ', however,',
      {
        ask: 'Pick the marks that work.',
        back: 'inside',
        options: [
          { t: '; however,', why: 'Cover *however*. “The smallest kitten” did what? The left side has one leg.' },
          { t: 'however,', why: 'A clip has two ends. You need a comma on each side.' },
          { t: '. However,', why: '“The smallest kitten.” is not a sentence yet. It has a who, but no doing.' },
          { t: ', however,', ok: true, why: 'Yes. One piece, with *however* clipped in the middle.' },
        ],
      },
    ),
    {
      show: k => {
        [
          'The train was late; however, we made it.',
          'The train was late, however, we made it.',
          'The train, however, was late.',
          'The train was late. We made it, however.',
        ].forEach((t, i) => {
          k.text(150, 80 + i * 95, 'ABCD'[i], { size: 30, color: k.pen.violet[0] });
          k.text(210, 80 + i * 95, t, { size: 32 });
        });
      },
      ask: 'Three of these are fine. Which one is broken?',
      back: 'join',
      options: [
        { t: 'A', why: 'Fine. Two pieces that stand, joined by a semicolon.' },
        {
          t: 'B',
          ok: true,
          why: 'Right. “The train was late” and “we made it” both stand, and commas can’t hold them.',
        },
        { t: 'C', why: 'Fine. It’s one piece, clipped with two commas.' },
        { t: 'D', why: 'Fine. A period cuts, and *however* may ride at the very end.' },
      ],
    },
    item(
      { t: 'When the lights\ncame back', legs: ['lights', 'came'], falls: 'leans: when' },
      { t: 'the movie\nstarted again', legs: ['movie', 'started'] },
      ', however,',
      {
        ask: 'Careful with the first word.',
        back: 'stand',
        options: [
          {
            t: '; however,',
            why: 'Read the left side alone: “When the lights came back.” It’s still waiting for the rest.',
          },
          { t: '. However,', why: '“When” makes the left side lean. It can’t be a sentence by itself.' },
          { t: ', however,', ok: true, why: 'Yes. “When” makes the left side lean, so all of it is one sentence.' },
          { t: ', however', why: 'A clip has two ends. The second comma is missing.' },
        ],
      },
    ),
  ],

  practice: [
    item(
      { t: 'The soup\nsmelled great', legs: ['soup', 'smelled'] },
      { t: 'it was too salty', legs: ['it', 'was'] },
      '; however,',
      {
        ask: 'Warm up. Which marks?',
        hint: 'Cover *however*. Can “it was too salty” stand?',
        options: [
          { t: ', however,', why: 'Both sides have a who and a doing. Commas are only tape.' },
          { t: '; however,', ok: true, why: 'Two full pieces, one semicolon.' },
          { t: 'however,', why: 'Something has to hold the joint before *however*.' },
        ],
      },
    ),
    item(
      { t: 'My older cousin', legs: ['cousin'], falls: 'can’t stand alone' },
      { t: 'hates the beach', legs: ['hates'], falls: 'can’t stand alone' },
      ', however,',
      {
        ask: 'Which marks?',
        hint: 'What does the cousin do? Where is that word?',
        options: [
          { t: ', however,', ok: true, why: 'The who is on the left, the doing on the right: one piece.' },
          { t: '; however,', why: '“My older cousin” has no doing. A semicolon would leave it on one leg.' },
          { t: '. However,', why: '“My older cousin.” can’t be a sentence.' },
        ],
      },
    ),
    item(
      { t: 'Dana expected\nrain', legs: ['Dana', 'expected'] },
      { t: 'the sky\nstayed clear', legs: ['sky', 'stayed'] },
      '. However,',
      {
        ask: 'No semicolon this time. Which one still works?',
        hint: 'Both sides stand. What else can come between two sentences?',
        options: [
          { t: ', however,', why: 'Two full sentences, only tape between them: a comma splice.' },
          { t: 'however,', why: 'No joint at all. The two sentences run together.' },
          { t: '. However,', ok: true, why: 'A period works wherever this semicolon does.' },
        ],
      },
    ),
    item(
      { t: 'The mill that my\ngrandfather built', legs: ['mill'], falls: 'can’t stand alone' },
      { t: 'still grinds\nflour', legs: ['grinds'], falls: 'can’t stand alone' },
      ', however,',
      {
        ask: 'Harder. There’s a trap on the left.',
        hint: 'Who built? And what does the *mill* do?',
        back: 'inside',
        options: [
          {
            t: '; however,',
            why: '“Built” is what the grandfather did. What did the mill do? That comes later: “grinds”.',
          },
          {
            t: ', however,',
            ok: true,
            why: '“That my grandfather built” only says which mill. The mill *grinds*, on the other side.',
          },
          { t: '. However,', why: 'The left side only names a mill. It doesn’t say yet what the mill does.' },
        ],
      },
    ),
    item(
      { t: 'If the battery\nis cold', legs: ['battery', 'is'], falls: 'leans: if' },
      { t: 'the motor\nturns slowly', legs: ['motor', 'turns'] },
      ', however,',
      {
        ask: 'Which marks?',
        hint: 'Read only the left side out loud. Are you done?',
        back: 'stand',
        options: [
          { t: '; however,', why: '“If the battery is cold.” And then what? It leans on the rest.' },
          { t: '. However,', why: '“If” makes the left side wait for the right side, so you can’t cut here.' },
          { t: ', however,', ok: true, why: '“If” makes the left side lean. It’s all one sentence.' },
        ],
      },
    ),
    {
      show: k => {
        k.text(480, 130, 'Nobody expected the shortest runner to lead.', { size: 32, align: 'center' });
        k.text(480, 230, 'She did   ?   by the last lap she was far ahead.', { size: 34, align: 'center' });
      },
      reveal: k =>
        k.text(480, 320, 'She did, however; by the last lap …', { size: 32, align: 'center', color: k.pen.violet[0] }),
      ask: 'Hardest. What is *however* arguing with?',
      hint: 'Try “but” in both places. Which one makes sense?',
      back: 'join',
      options: [
        {
          t: ', however;',
          ok: true,
          why: 'It argues with “nobody expected”, so it stays with “She did”. The semicolon goes at the joint after it.',
        },
        {
          t: '; however,',
          why: 'Being far ahead doesn’t argue with leading. *However* looks back at “nobody expected”.',
        },
        {
          t: ', however,',
          why: '“She did” and “she was far ahead” both stand, so something stronger than a comma has to join them.',
        },
      ],
    },
  ],

  recap:
    "First, cover [however|the comma: The marks are what you are looking for. Cover the word.]. If both sides stand alone, use a [semicolon or period|comma: A comma is only tape. It can't hold two full sentences.|dash and comma: Two full sentences need a real joint.]. If one side falls, use [two commas|one semicolon: That leaves one side on a single leg.|one comma: A clip has two ends.].",
  next: ['Write one sentence with however in all three places.', 'Ask: “Does this work for therefore?”'],

  summary(d) {
    d.setup({
      message:
        'Cover however. If both sides stand alone, use a semicolon or a period. If one side falls, it is one sentence, so use two commas. A comma alone between two sentences breaks.',
      rules: { maxColors: 14 },
    });
    d.title('Cover “however”. Does each side stand?', 40, 22);
    const mini = (x, y, w, t, col, legs) => {
      for (const f of legs)
        d.line(
          [
            [x + w * f, y + 80],
            [x + w * f, y + 100],
          ],
          { strokeWidth: 5, strokeColor: d.pen[col][0], roughness: 0.6 },
        );
      d.box(undefined, x, y, w, 76, t, { size: 27, fill: d.pen[col][1], strokeColor: d.pen[col][0], hatch: true });
    };
    const row = (y, col, head, sub, L, m, R) => {
      d.text(40, y - 2, head, { size: 22, color: d.pen[col][0] });
      d.text(40, y + 34, sub, { size: 18, color: d.c.mute });
      mini(...L);
      d.text(566, y + 12, m, { size: 26, align: 'center', color: d.pen[col][0] });
      mini(...R);
    };
    row(
      90,
      'violet',
      'Both stand',
      'two pieces: cut',
      [272, 90, 200, 'The bridge\nlooked weak', 'blue', [0.25, 0.65]],
      '; however,',
      [660, 90, 190, 'it held\nthe truck', 'green', [0.15, 0.4]],
    );
    d.text(566, 146, 'or  . However,', { size: 22, align: 'center', color: d.pen.violet[0] });
    row(
      220,
      'violet',
      'One side falls',
      'one piece: clip it in',
      [312, 220, 160, 'The bridge', 'blue', [0.5]],
      ', however,',
      [660, 220, 190, 'held\nthe truck', 'blue', [0.2]],
    );
    row(
      350,
      'red',
      'Not on the SAT',
      'comma splice',
      [272, 350, 200, 'The bridge\nlooked weak', 'blue', [0.25, 0.65]],
      ', however,',
      [660, 350, 190, 'it held\nthe truck', 'green', [0.15, 0.4]],
    );
    d.text(40, 470, 'Two legs: who, and what they do. Words like\nwhen, if and although make a piece lean.', {
      size: 22,
    });
  },
};
