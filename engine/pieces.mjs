// kind: 'pieces'. A whole lesson about what may join two parts of a sentence, from words alone. Parts are planks on legs: who, and does what. See references/pieces.md.
const G = 345,
  CW = 0.5,
  X0 = 404,
  X1 = 556;
/** 'The lake\nlooked frozen | lake looked' stands on two legs. One word after the bar: it can't stand alone. '~when' at the end: it leans. */
export function part(s) {
  const [t, feet = ''] = s.split(/\s*\|\s*/),
    words = feet.split(/\s+/).filter(Boolean),
    lean = words.find(w => w[0] === '~')?.slice(1),
    legs = words.filter(w => w[0] !== '~'),
    rows = t.split('\n');
  if (!legs.length || legs.length > 2) throw Error(`"${s}": write one or two leg words after the bar`);
  for (const w of [...legs, ...(lean ? [lean] : [])])
    if (!t.toLowerCase().includes(w.toLowerCase())) throw Error(`"${w}" isn't in "${t}"`);
  return {
    t,
    legs,
    h: 34 + rows.length * 30,
    w: Math.max(...rows.map(l => l.length)) * 24 * 0.53 + 40,
    stands: legs.length === 2 && !lean,
    note: lean ? `leans: ${lean}` : legs.length === 2 ? 'stands alone' : 'can’t stand alone',
  };
}
const place = (p, right) => [right ? X1 + 16 : X0 - 16 - p.w, 250 - p.h];
const floor = k =>
  k.line(
    [
      [30, G + 4],
      [930, G + 4],
    ],
    { strokeColor: k.c.mute, strokeWidth: 2 },
  );
const plank = (k, p, right, col) => {
  const [x, y] = place(p, right);
  k.box(undefined, x, y, p.w, p.h, p.t, { size: 24, fill: k.pen[col][1], strokeColor: k.pen[col][0], hatch: true });
};
const legs = (k, p, right, col) => {
  const [x] = place(p, right);
  p.legs.forEach((w, n) => {
    const lx = x + p.w * (p.legs.length === 1 ? 0.5 : n ? 0.76 : 0.24);
    k.line(
      [
        [lx, 253],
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
    k.text(lx, G + 9, w, { size: 20, align: 'center', color: k.pen[col][0] });
  });
};
const both = (k, L, R, feet) => {
  floor(k);
  for (const [p, r, c] of [
    [L, 0, 'blue'],
    [R, 1, 'green'],
  ]) {
    plank(k, p, r, c);
    if (feet) {
      legs(k, p, r, c);
      k.text(place(p, r)[0] + p.w / 2, G + 48, p.note, {
        size: 22,
        align: 'center',
        color: k.pen[p.stands ? 'green' : 'red'][0],
      });
    }
  }
};
const word = (k, m, col = 'violet', y = 196) =>
  k.text(480, y, m, { size: m.length > 9 ? 27 : 34, align: 'center', color: k.pen[col][0] });
const pick = o => o.map(([t, why, ok]) => ({ t, why, ...(ok ? { ok: true } : {}) }));
/** [left, right, the mark that works, question, options, hint] */
const item = ([l, r, m, ask, options, hint]) => {
  const L = part(l),
    R = part(r);
  if (options.filter(o => o[2]).length !== 1 || options.find(o => o[2])[0] !== m)
    throw Error(`"${ask}": exactly one option is right, and it is "${m}"`);
  return {
    show: k => {
      both(k, L, R);
      word(k, '?');
      k.line(
        [
          [X0, 262],
          [X1, 262],
        ],
        { strokeStyle: 'dashed', strokeColor: k.pen.violet[0] },
      );
    },
    reveal: k => {
      both(k, L, R, true);
      k.poly(
        [
          [X0, 165],
          [X1, 165],
          [X1, 268],
          [X0, 268],
        ],
        { fill: k.c.bg, stroke: null },
      );
      word(k, m);
    },
    ask,
    options: pick(options),
    ...(hint ? { hint } : { back: 'join' }),
  };
};

export function pieces(l) {
  const J = l.join,
    L = part(J.left),
    R = part(J.right),
    E = l.example && { ...l.example, L: part(l.example.left), R: part(l.example.right) },
    flat = p => p.t.replace('\n', ' '),
    two = t => {
      const m = [...t.matchAll(/ /g)]
        .map(x => x.index)
        .sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0];
      return m ? t.slice(0, m) + '\n' + t.slice(m + 1) : t;
    },
    T = l.test;
  const end = t => t.replace(/[.?!]?$/, '.'),
    read = m =>
      end(
        `${flat(L)}${/^\w/.test(m) ? ' ' : ''}${m} ${/^\.$/.test(m) ? flat(R)[0].toUpperCase() + flat(R).slice(1) : flat(R)}`,
      ),
    bad = J.tries.findIndex(t => !t.holds);
  return {
    title: l.title,
    keep: l.keep,
    recap: l.recap,
    next: l.next,
    last: 'That’s all of it on one page.',
    scenes: [
      {
        name: 'puzzle',
        title: 'A puzzle',
        build(s) {
          J.tries.forEach((t, i) =>
            s.part('row' + i, k => {
              k.text(120, 90 + i * 110, 'ABCD'[i], { size: 28, color: k.c.mute });
              k.text(180, 88 + i * 110, read(t.m), { size: 32 });
            }),
          );
          s.say(l.puzzle.say);
          J.tries.forEach((_, i) => s.draw('row' + i, { dur: 0.8 }));
          s.ask({
            id: 'guess',
            kind: 'pick',
            predict: true,
            ask: l.puzzle.ask,
            options: J.tries.map((t, i) => ({ t: 'ABCD'[i], ...(t.holds ? {} : { ok: true }) })),
          });
          s.say(v => (v.guess === bad ? 'Yes, ' : 'It’s ') + 'ABCD'[bad] + '. Let’s build them and see why.');
          s.focus('row' + bad);
          s.wait(0.6);
        },
      },
      {
        name: 'join',
        title: 'What holds',
        rules: { gap: 0 },
        build(s) {
          const mid = place(R, 1)[0] + R.w / 2;
          s.part('floor', floor);
          s.part('L', k => {
            plank(k, L, 0, 'blue');
            legs(k, L, 0, 'blue');
          });
          s.part(
            'R',
            k => {
              plank(k, R, 1, 'green');
              legs(k, R, 1, 'green');
            },
            { pivot: [mid, G] },
          );
          J.tries.forEach((t, i) => {
            const c = t.holds ? 'violet' : 'red';
            s.part('m' + i, k => {
              word(k, t.m, c, 186);
              if (t.holds)
                k.line(
                  [
                    [X0 - 14, 243],
                    [X1 + 14, 243],
                  ],
                  { strokeWidth: 8, strokeColor: k.pen.violet[0], roughness: 0.5 },
                );
              else
                k.line(
                  [
                    [X0 - 12, 238],
                    [462, 234],
                  ],
                  { strokeWidth: 3, strokeStyle: 'dashed', strokeColor: k.pen.red[0] },
                );
              if (t.name) k.text(480, 120, t.name, { size: 26, align: 'center', color: k.pen[c][0] });
            });
            s.part('r' + i, k =>
              k.text(480, 425, read(t.m), { size: 30, align: 'center', color: t.holds ? k.c.ink : k.pen.red[0] }),
            );
          });
          s.say(J.say);
          s.draw('floor', { dur: 0.4 });
          s.together(() => {
            s.draw('L', { dur: 1.2 });
            s.draw('R', { dur: 1.2, delay: 0.4 });
          });
          J.tries.forEach((t, i) => {
            if (t.ask)
              s.ask({
                id: 'try' + i,
                kind: 'pick',
                predict: true,
                ask: t.ask,
                options: [
                  { t: 'It holds', ...(t.holds ? { ok: true } : {}) },
                  { t: 'It falls', ...(t.holds ? {} : { ok: true }) },
                ],
              });
            s.say(t.say);
            if (i)
              s.together(() => {
                s.hide('m' + (i - 1), { dur: 0.2 });
                s.hide('r' + (i - 1), { dur: 0.2 });
                s.move('R', { rot: 0, dx: 0 }, { dur: 0.4 });
              }); // after say: a step has to end on its own picture
            s.draw('m' + i, { dur: 0.7 });
            if (!t.holds) s.move('R', { rot: 7, dx: 14 }, { dur: 0.6 });
            s.draw('r' + i, { dur: 0.8 });
            s.wait(0.4);
          });
        },
      },
      {
        name: 'rule',
        title: 'The rule',
        build(s) {
          const box = (k, x, y, w, t, col, size = 26) =>
              k.box(undefined, x, y, w, 58, t, { size, fill: k.pen[col][1], strokeColor: k.pen[col][0], hatch: true }),
            arm = (x, w) => k => {
              k.freeArrow(
                [
                  [480 + (x > 480 ? 60 : -60), 186],
                  [x, 262],
                ],
                { strokeColor: k.c.ink },
              );
              k.text(x > 480 ? 680 : 280, 198, w, { size: 26, align: 'center' });
            };
          s.part('do', k => box(k, 290, 40, 380, T.do, 'yellow'));
          s.part('ask', k => k.text(480, 136, T.ask, { size: 28, align: 'center' }));
          for (const [n, x, a] of [
            ['yes', 250, T.yes],
            ['no', 710, T.no],
          ]) {
            s.part(n, arm(x, n));
            s.part(n + 'to', k => a.marks.forEach((m, i) => box(k, x - 130, 280 + i * 74, 260, m, 'violet', 28)));
          }
          s.say(T.say || 'That gives you a test.');
          s.draw('do', { dur: 0.7 });
          s.draw('ask', { dur: 0.8 });
          for (const n of ['yes', 'no']) {
            s.say(T[n].say);
            s.draw(n, { dur: 0.5 });
            s.draw(n + 'to', { dur: 0.8 });
          }
          if (T.but) {
            s.say(T.but);
            s.wait(0.6);
          }
        },
      },
      ...(E
        ? [
            {
              name: 'example',
              title: 'Worked example',
              build(s) {
                s.part('a', k => both(k, E.L, E.R));
                s.part('q', k => word(k, '?'));
                s.part('b', k => both(k, E.L, E.R, true));
                s.part('m', k => word(k, E.m));
                s.say(E.say[0]);
                s.draw('a', { dur: 1.2 });
                s.draw('q', { dur: 0.3 });
                s.ask({ id: 'look', kind: 'pick', ask: E.ask, options: pick(E.options) });
                s.say(E.say[1]);
                s.show('b', { dur: 0.5 });
                s.hide('a', { dur: 0.1 });
                s.say(E.say[2]);
                s.hide('q', { dur: 0.2 });
                s.draw('m', { dur: 0.7 });
                s.wait(0.6);
              },
            },
          ]
        : []),
    ],
    quiz: l.quiz.map(item),
    practice: l.practice.map(item),
    summary(d) {
      d.setup({ message: l.keep, rules: { maxColors: 14, gap: 0 } });
      d.title(l.heading || l.title, 40, 22);
      J.tries.forEach((t, i) => {
        const y = 90 + i * 108,
          c = t.holds ? 'violet' : 'red';
        d.text(40, y + 20, t.short || (t.holds ? 'Holds' : 'Falls'), { size: 22, color: d.pen[c][0] });
        for (const [p, x, col] of [
          [L, 230, 'blue'],
          [R, 640, 'green'],
        ]) {
          d.box(undefined, x, y, 270, 72, two(flat(p)), {
            size: 27,
            fill: d.pen[col][1],
            strokeColor: d.pen[col][0],
            hatch: true,
          });
          for (const f of [0.25, 0.7])
            d.line(
              [
                [x + 270 * f, y + 76],
                [x + 270 * f, y + 94],
              ],
              { strokeWidth: 5, strokeColor: d.pen[col][0], roughness: 0.6 },
            );
        }
        d.text(570, y + 18, t.m, { size: 26, align: 'center', color: d.pen[c][0] });
      });
      d.text(40, 104 + J.tries.length * 108, two(l.keep), { size: 22 });
    },
  };
}
