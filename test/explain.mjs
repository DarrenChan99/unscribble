// node test.mjs   The timeline: playing in uneven steps, stopping at questions and scrubbing back must land on the same picture as jumping there.
import assert from 'node:assert/strict';
import { Scene, Player, TEX } from '../engine/stage.mjs';
const make = () =>
  new Player([
    new Scene({
      name: 'a',
      build(s) {
        s.vars({ x: 0, y: 5 });
        s.part('box', (k, v) => k.box('b', v.x * 10, v.y, 50, 30));
        s.part('note', k => k.text(0, 0, 'hi'));
        s.say('one');
        s.draw('box', { dur: 1 });
        s.together(() => {
          s.to({ x: 4 }, { dur: 2 });
          s.move('box', { dx: 30 }, { dur: 1, delay: 0.5 });
          s.to({ x: 9 }, { dur: 2, delay: 1 });
        }); // two moves of x overlap on purpose
        s.ask({ id: 'q', kind: 'drag' });
        s.say(v => (v.q === 1 ? 'yes' : 'no'));
        s.to({ x: v => v.x + 1 }, { dur: 1 });
        s.focus('note');
        s.draw('note');
        s.morph('box', 'note');
      },
    }),
    new Scene({
      name: 'b',
      build(s) {
        s.vars({ x: 1 });
        s.part('box', (k, v) => k.box('b', v.x, 0, 50, 30));
        s.show('box');
        s.camera(100, 100, 400);
        s.rest();
      },
    }),
  ]);
const pic = p => JSON.parse(JSON.stringify([p.where(), p.frame('light')])),
  near = (a, b, at = '') =>
    typeof a === 'number'
      ? assert.ok(Math.abs(a - b) < 1e-6, `${at}: ${a} against ${b}`)
      : a && typeof a === 'object'
        ? (assert.deepEqual(Object.keys(a), Object.keys(b), at),
          Object.keys(a).forEach(k => near(a[k], b[k], `${at}.${k}`)))
        : assert.equal(a, b, at);
// moments where a question is still open are left out: there is no answer to compare yet
const answer = p => p.hold({ x: 20, q: 1 }, true),
  walk = (p, seen) => {
    let n = 0;
    for (let i = 0; i < 5000 && p.t < p.dur; i++) {
      if (!p.playing) {
        if (!p.pending()?.done) answer(p);
        assert.ok(p.play());
        n++;
      }
      p.tick([0.016, 0.03, 0.007, 0.09][i % 4]);
      if (p.pending()?.done !== false) seen?.push([p.t, pic(p)]);
    }
    return n;
  };

const played = make(),
  seen = [];
assert.equal(walk(played, seen), 2, 'starts once, stops at the question, ends on the last pause');
{
  const p = make();
  for (let i = 0; i < 9; i++) p.step(1);
  assert.ok(p.pending(), 'stepping past the end stays on the last question, so its slider still works');
}
const jump = make();
jump.seek(jump.starts[0] + jump.scenes[0].asks[0].t);
answer(jump);
for (const [t, want] of [...seen].reverse()) {
  jump.seek(t);
  near(pic(jump), want, `t=${t.toFixed(3)}`);
}
{
  // the learner's answer changes what comes after it, and only that
  const p = make(),
    at = p.scenes[0].asks[0].t,
    x = t => {
      p.seek(t);
      return p.frame('light').v.x;
    },
    before = x(at - 0.5);
  assert.ok(Math.abs(x(at) - 9) < 0.01);
  answer(p);
  assert.equal(x(at), 20);
  assert.equal(x(at + 1.5), 21, 'a relative move starts from what they left');
  assert.equal(x(at - 0.5), before);
}
{
  const p = make();
  p.seek(p.scenes[0].asks[0].t);
  assert.equal(p.play(), false, 'an open question can’t be played past');
  p.step(1);
  assert.ok(p.t > p.scenes[0].asks[0].t, 'but you can step over it');
  p.step(-1);
  assert.equal(p.t, p.scenes[0].asks[0].t);
}
{
  const p = make(),
    a = p.frame('light', {}, true);
  p.seek(0.4);
  assert.deepEqual(
    p.frame('light', {}, true).parts.map(q => q.pen),
    a.parts.map(q => q.pen),
  );
  assert.ok(
    a.parts.every(q => q.pen === 1),
    'Reduce Motion only shows finished steps',
  );
}
{
  // however long the scenes before it are, an answer shows at the moment it is given
  for (let i = 1; i < 60; i++) {
    const q = s => {
        s.vars({ x: 0 });
        s.wait(i * 0.173);
        s.ask({ id: 'q' });
      },
      p = new Player([1, 2, 3].map(n => new Scene({ name: 's' + n, build: q })));
    for (const [k, s] of p.scenes.entries()) {
      p.seek(p.starts[k] + s.asks[0].t);
      p.hold({ x: 7 });
      assert.equal(p.frame('light').v.x, 7, `scene ${k}, length ${i}`);
    }
  }
}
console.log(`ok: ${seen.length} moments match`);
{
  // a reply with a question in it: half of one is never shown, and a broken one is dropped
  const { parse } = await import('../engine/ask.mjs'),
    q = o => `Try this.<question>${JSON.stringify({ ask: 'Which?', options: o })}</question>`,
    two = [
      { t: 'a', why: 'no' },
      { t: 'b', why: 'yes', ok: true },
    ];
  const is = (a, b) => {
    if (JSON.stringify(a) !== JSON.stringify(b)) throw Error(`${JSON.stringify(a)} is not ${JSON.stringify(b)}`);
  };
  is(
    parse(q(two)).q.options.map(o => o.ok),
    [false, true],
  );
  is(parse('Try this.<quest'), { text: 'Try this.' });
  is(parse(q(two).slice(0, 40)), { text: 'Try this.' });
  is(parse(q([two[1], two[1]])), { text: 'Try this.' });
  is(parse('a < b'), { text: 'a < b' });
  console.log('ok: replies with questions');
}
{
  // 3D: a view can be turned, near things cover far ones, and hidden lines turn dashed
  const { Space, Camera } = await import('../engine/space.mjs'),
    { Stage } = await import('../engine/stage.mjs'),
    { mix } = await import('../engine/kit.mjs'),
    k0 = new Stage('light'),
    at = { scale: 60, yaw: 0, pitch: 0 },
    make = fn => {
      const k = new Stage('light'),
        w = new Space(k, at);
      fn(w);
      w.flush();
      return k.els;
    };
  const c = new Camera({ scale: 40, yaw: 33, pitch: 41, center: [1, 2, 0] }),
    back = c.on(...c.p(3, -1, 2), 2);
  near(back, [3, -1, 2], 'a stage point goes back to its place');
  for (const flip of [1, -1]) {
    const E = make(w => {
      const a = () => w.ball([0, -2, 0], 0.5, { fill: '#aa0000' }),
        b = () => w.ball([0, 2, 0], 0.5, { fill: '#00aa00' });
      flip > 0 ? (a(), b()) : (b(), a());
    });
    const shows = c => E.filter(e => e.closed && e.backgroundColor === mix(k0.c.bg, c, 0.6)).length;
    assert.ok(shows('#aa0000') && !shows('#00aa00'), 'the near ball hides the far one, in any order of code');
  }
  {
    const E = make(w => {
      w.box([0, 0, 0], [2, 0.4, 0.4], { fill: '#aa0000' });
      w.box([0, 0, 0], [0.4, 2, 0.4], { fill: '#00aa00' });
      w.box([0, 0, 0], [0.4, 0.4, 2], { fill: '#0000aa' });
    });
    for (const c of ['#aa0000', '#00aa00', '#0000aa'])
      assert.ok(
        E.some(e => e.closed && e.backgroundColor === mix(k0.c.bg, c, 0.6)),
        'solids may pass through each other',
      );
  }
  const dashed = y =>
    make(w => {
      w.box([0, 0, 0], [1, 1, 1]);
      w.line([-2, y, 0], [2, y, 0]);
    }).filter(e => e.type === 'line' && !e.closed && e.strokeStyle === 'dashed').length;
  assert.equal(dashed(2), 1, 'behind the box: one dashed stretch');
  assert.equal(dashed(-2), 0, 'in front: none');
  const k = new Stage('light'),
    w = new Space(k, { ...at, yaw: 30, pitch: 20 });
  w.cyl([0, 0, 0], [2, 0, 0], 0.1)
    .ball([0, 0, 0], 0.5)
    .ball([2, 0, 0], 0.5)
    .cyl([0, 3, -1], [0, 3, 1], 0.1)
    .cyl([0, 3, -0.2], [0, 3, 0.2], 0.8);
  w.flush();
  assert.equal(w.warn.size, 0, 'bars into balls and through discs are cut without help');
  console.log('ok: 3D');
}
{
  const { explain } = await import('../engine/explain.mjs'),
    { scenesOf } = await import('../engine/lesson.mjs');
  const l = explain({
      title: 't',
      keep: 'k',
      vars: { a: 0 },
      world: { b: (w, v) => w.box([v.a, 0, 0], [1, 1, 1]), free: w => w.ball([0, 0, 2], 0.3) },
      steps: [
        { say: 'x', draw: 'b' },
        { say: 'y', to: { a: 2 }, look: { yaw: 90 } },
      ],
      play: { of: 'a', min: 0, max: 5 },
    }),
    S = scenesOf(l);
  assert.equal(S.length, 1, 'no quiz and no page at the end');
  assert.ok(
    S[0].asks.every(a => a.free),
    'no questions',
  );
  const v = S[0].frame(S[0].stops.at(-1)).v;
  assert.equal(v.a, 2);
  assert.equal(v.yaw, 90);
  assert.equal(v['_p:free'], 1);
  assert.throws(() => explain({ title: 't', steps: [{ say: '', draw: 'nope' }] }), /nope/);
  const { fair } = await import('../engine/lesson.mjs'),
    ok = [
      {
        ask: 'And upside down?',
        hint: 'h',
        to: { a: 3 },
        hide: 'b',
        then: { a: 4 },
        options: [
          { t: 'It drops off', ok: true, why: 'Yes, it drops.' },
          { t: 'It goes up', why: 'That was the other way up.' },
        ],
      },
    ],
    g = (steps, check = ok, more) => {
      const l = explain({
          title: 't',
          keep: 'k',
          vars: { a: 0 },
          world: { b: w => w.box([0, 0, 0], [1, 1, 1]) },
          steps,
          check,
          ...more,
        }),
        S = scenesOf(l);
      return [fair(l, S).join(), S[0].asks.filter(a => a.predict).length];
    },
    one = { say: 'x', draw: 'b' };
  assert.match(g([one])[0], /Nothing to guess/);
  assert.deepEqual(
    g([one, { say: 'y', guess: { ask: 'Which?', options: [{ t: 'It goes up', ok: true }, { t: 'It drops off' }] } }]),
    ['', 1],
  );
  const two = [
    one,
    { say: 'y', guess: { ask: 'Which?', options: [{ t: 'It goes up', ok: true }, { t: 'It drops off' }] } },
  ];
  assert.match(g(two, [])[0], /No check question/);
  assert.equal(g(two, false)[0], '', 'they asked for none');
  assert.match(g(two, [{ ...ok[0], ask: 'Which?' }])[0], /same as the story/);
  assert.match(g(two, [{ ...ok[0], hint: undefined }])[0], /needs a hint/);
  assert.match(g([{ ...one, to: { a: 1 }, dur: 30 }, two[1]])[0], /first question comes after/);
  assert.match(g([...two, { say: 'z', to: { a: 1 }, dur: 50 }])[0], /nothing to do after/);
  const sum = { flat: { f: k => k.math(100, 100, 'a=b', { size: 30 }) } };
  TEX.compile = () => ({ w: 1, h: 1, b: 0, g: [] });
  assert.match(g([{ say: 'x', draw: 'f' }, two[0], two[1]], ok, sum)[0], /formula shows before/);
  assert.equal(g([...two, { say: 'z', draw: 'f' }], ok, sum)[0], '');
  {
    const S = scenesOf(
        explain({
          title: 't',
          keep: 'k',
          vars: { a: 0 },
          world: { b: (w, v) => w.box([v.a, 0, 0], [1, 1, 1]) },
          steps: two,
          check: ok,
        }),
      ),
      c = S[1],
      q = c.asks[0],
      at = t => c.frame(t, { q: { q: 0 } }).v;
    assert.equal(c.def.kind, 'check');
    assert.equal(at(q.t).a, 3, 'the new case');
    assert.equal(at(q.t)['_a:b'], 0, 'what gives it away is hidden');
    assert.equal(at(c.dur).a, 4);
    assert.equal(at(c.dur)['_a:b'], 1, 'and shown after the answer');
  }
  console.log('ok: explainers');
}

{
  // questions: a stable order, no pattern to guess from, and a warning for each way to give the answer away
  const { scenesOf, fair, number, blanks } = await import('../engine/lesson.mjs'),
    why = n => `They thought about case ${n} only.`,
    q = (i, right = 'the middle one', wrong = ['the left one', 'the right one']) => ({
      show() {},
      ask: `Which ${i}?`,
      hint: 'h',
      options: [{ t: right, ok: true, why: 'Yes, that is it.' }, ...wrong.map((t, n) => ({ t, why: why(n) }))],
    });
  const make = quiz => ({
      title: 't',
      keep: 'k',
      scenes: [
        {
          name: 'a',
          title: 'A',
          build(s) {
            s.ask({
              id: 'g',
              kind: 'pick',
              predict: true,
              ask: 'Guess',
              options: [{ t: 'It goes up', ok: true }, { t: 'It drops off' }],
            });
          },
        },
      ],
      quiz,
      recap: 'It [goes up|falls: Not here.].',
      next: ['More.'],
    }),
    at = l =>
      scenesOf(l).flatMap(s => s.asks.filter(a => a.options).map(a => a.order.indexOf(a.options.findIndex(o => o.ok)))),
    says = quiz => {
      const l = make(quiz);
      return fair(l, scenesOf(l)).join('\n');
    };
  const many = Array.from({ length: 40 }, (_, i) => q(i)),
    P = at(make(many));
  assert.deepEqual(P, at(make(many)), 'the same order every time');
  assert.equal(new Set(P).size, 3, 'every place gets used');
  assert.ok(
    P.every((p, i) => i < 2 || p !== P[i - 1] || p !== P[i - 2]),
    'never three in a row',
  );
  const picks = 'ABC'.split('').map((t, i) => ({ t, ok: i === 1, why: why(i) }));
  assert.deepEqual(
    scenesOf(make([{ show() {}, ask: 'x', options: picks }])).find(s => s.name === 'quiz-1').asks[0].order,
    [0, 1, 2],
    'letters in the picture keep their order',
  );
  assert.equal(says([q(1)]), '', 'a fair question passes');
  for (const [quiz, hint] of [
    [[q(1, 'the middle one, because it is heavier')], /longest/],
    [[q(1, 'the 2nd one')], /number/],
    [[q(1, 'only the middle')], /with a word like only/],
    [[q(1, 'the middle one', ['always the left', 'never the right'])], /every wrong choice/],
    [[{ ...q(1), hint: undefined }], /needs a hint/],
    [Array.from({ length: 5 }, () => ({ show() {}, ask: 'x', hint: 'h', options: picks })), /number 2 in/],
  ])
    assert.match(says(quiz), hint);
  assert.match(fair({ ...make([q(1)]), recap: '' }, scenesOf(make([q(1)]))).join(), /No recap/);
  assert.deepEqual(
    blanks('A [b|c: no: never] d').map(x => x.t || x.options.map(o => [o.t, o.ok, o.why])),
    [
      'A ',
      [
        ['b', true, undefined],
        ['c', false, 'no: never'],
      ],
      ' d',
    ],
  );
  for (const [raw, n] of [
    ['1/2', 0.5],
    ['−3', -3],
    [' 1,000 ', 1000],
    ['2,5', 2.5],
    ['=10', 10],
    ['x = 4', 4],
    ['50%', null],
    ['2 7', null],
    ['1 / 2', 0.5],
    ['− 3', -3],
    ['.5', 0.5],
    ['', null],
    ['ten', null],
    ['Infinity', null],
    ['0x0A', null],
    ['1e1', null],
    ['1/0', null],
    ['--2', null],
    ['3 apples', null],
  ])
    assert.equal(number(raw), n, `typed "${raw}"`);
  assert.equal(number('50 %', 'What percent, in %?'), 50);
  assert.equal(number('50°', 'What percent, in %?'), null);
  console.log('ok: fair questions and typed numbers');
}
