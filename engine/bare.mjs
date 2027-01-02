// An example's 3D on its own, without title, notes or labels, placed where you want it.
export const bare = (d, example, vars, scene) => {
  const quiet = s =>
    new Proxy(s, {
      get: (o, k) =>
        ['label', 'tag', 'path', 'arrow', 'spin'].includes(k)
          ? () => {}
          : typeof o[k] === 'function'
            ? (...a) => o[k](...a.map(x => (x?.label ? { ...x, label: undefined, note: undefined } : x)))
            : o[k],
    });
  example(
    {
      setup() {},
      title() {},
      notes() {},
      text() {},
      math() {},
      scene3: (o, f) => d.scene3({ ...o, ...scene }, s => f(quiet(s))),
    },
    vars,
  );
};
