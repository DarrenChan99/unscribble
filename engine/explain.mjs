// The short way: one 3D picture, a few steps, then the reader turns it and plays with it. A guess or two on the way, and a quick check on a new case at the end. No score.
const list = x => (x === undefined || x === null ? [] : [].concat(x));
export function explain(l) {
  if (!l.steps?.length) throw Error('An explainer needs steps: [{ say, draw, to, look }]');
  const flat = l.flat || {},
    things = l.world || {},
    inStep = new Set(l.steps.flatMap(s => list(s.draw))),
    known = new Set([...Object.keys(things), ...Object.keys(flat)]);
  for (const n of [...inStep, ...l.steps.flatMap(s => [...list(s.hide), ...list(s.focus)])])
    if (!known.has(n))
      throw Error(`A step names "${n}", but there is no such part. There is: ${[...known].join(', ')}`);
  const start = { yaw: 35, pitch: 24, zoom: 1, ...l.view },
    states = [{ ...l.vars, ...start }];
  for (const s of l.steps) {
    const v = { ...states.at(-1) };
    for (const [k, x] of Object.entries(s.to || {})) v[k] = typeof x === 'function' ? x(v) : x;
    const { center, ...look } = s.look || {};
    states.push(Object.assign(v, look));
  }
  for (const t of list(l.play)) states.push(...[t.min, t.max].map(x => ({ ...states[l.steps.length], [t.of]: x })));
  const ends = states[l.steps.length],
    warn = [
      ...(l.warn || []),
      ...list(l.play)
        .filter(
          t => !l.steps.some(q => q.run) /* which can move it back */ && (ends[t.of] < t.min || ends[t.of] > t.max),
        )
        .map(
          t =>
            `The steps leave ${t.of} at ${+ends[t.of].toFixed(2)}, outside its slider (${t.min} to ${t.max}). End inside it.`,
        ),
    ];
  // a check question without its own drawing uses the story's picture: `to` sets the new case, `hide` covers what gives it away until the answer is right, `then` moves it afterwards
  const shown = new Set([...known].filter(n => !inStep.has(n)));
  let mid = null;
  for (const s of l.steps) {
    list(s.hide).forEach(n => shown.delete(n));
    list(s.draw).forEach(n => shown.add(n));
    mid = s.look?.center || mid;
  }
  const stage =
    ({ to, look, hide, draw, then }) =>
    s => {
      const { center = mid, ...turn } = look || {},
        { yaw, pitch, zoom, ...vars } = { ...ends, ...to, ...turn },
        all = new Set([...shown, ...list(draw)]);
      s.vars(vars);
      if (l.world) {
        s.world({ ...l.view, room: l.room, scale: l.scale, center: l.center ?? l.view?.center, things, states });
        s.vars({ yaw, pitch, zoom, ...(center ? { _cx: center[0], _cy: center[1], _cz: center[2] } : {}) });
      }
      for (const n in flat) s.part(n, flat[n]);
      for (const n of list(hide))
        if (!known.has(n))
          throw Error(`A check hides "${n}", but there is no such part. There is: ${[...known].join(', ')}`);
      s.together(() => all.forEach(n => list(hide).includes(n) || s.show(n)));
      if (hide || then)
        return () =>
          s.together(() => {
            list(hide).forEach(n => all.has(n) && s.show(n));
            if (then) s.to(then, { dur: 2 });
          });
    };
  const check =
    l.check === false
      ? false
      : list(l.check).map(({ to, look, hide, draw, then, ...q }) =>
          q.show ? q : { ...q, stage: stage({ to, look, hide, draw, then }) },
        );
  return {
    ...l,
    warn,
    check,
    explain: true,
    keep: l.keep || '',
    scenes: [
      {
        name: 'explain',
        title: l.title,
        rules: { maxColors: 40, ...l.rules },
        build(s) {
          s.vars(l.vars || {});
          if (l.world)
            s.world({ ...l.view, room: l.room, scale: l.scale, center: l.center ?? l.view?.center, things, states });
          for (const n in flat) s.part(n, flat[n]);
          const free = [...known].filter(n => !inStep.has(n));
          l.steps.forEach((st, i) => {
            if (st.guess) s.ask({ id: 'guess' + i, kind: 'pick', predict: true, ...st.guess });
            s.say(st.say);
            const now = [...(i ? [] : free), ...list(st.draw)],
              dur = st.dur;
            s.together(() => {
              list(st.hide).forEach(n => s.hide(n));
              if ('focus' in st) st.focus ? s.focus(...list(st.focus)) : s.unfocus();
              if (st.look) s.look(st.look, { dur: dur || 1.6 });
              now.forEach((n, j) => s.draw(n, { dur: 1, delay: j * 0.25 }));
              if (st.to) s.to(st.to, { dur: dur || 1.8, delay: now.length ? 0.8 : 0 });
            });
            st.run?.(s);
          });
          if (l.play || l.handles)
            s.ask({
              id: 'play',
              kind: 'play',
              free: true,
              ask: l.keep || 'Try it yourself.',
              sliders: list(l.play),
              handles: l.handles,
              done: l.live,
            });
        },
      },
    ],
  };
}
