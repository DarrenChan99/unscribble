// Synthetic 300D word vectors. Orthogonal projection keeps coordinates 0,1,2.
// The extra 297 entries differ by word, so dropping them changes the angle.
const add = (a, b, k = 1) => a.map((x, i) => x + k * b[i]);
const unit = a => a.map(x => x / Math.hypot(...a));
const cosine = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0) / (Math.hypot(...a) * Math.hypot(...b));
const shadow = a => a.slice(0, 3);
const word = (xyz, k) => [...xyz, ...Array.from({ length: 297 }, (_, i) => 0.15 * Math.sin(k * (i + 1)))];
export const vars = { shift: { min: 1, max: 4, step: 0.1, value: 3.2, label: 'Shared shift' } };

export default (d, { shift }) => {
  const man = word([-2.4, 2, 0.4], 1),
    woman = word([2.4, 2, 0.4], 2);
  const king = add(man, word([0, 0, 1], 3), shift),
    queen = add(add(king, man, -1), woman);
  const u = unit(shadow(king)),
    v = unit(shadow(queen)),
    cos = cosine(u, v),
    angle = Math.acos(cos);
  d.setup({
    message: 'Vector addition survives projection. Angles can change when we keep just three of the 300 coordinates.',
  });
  d.title('Word vectors   ·   Two pairs, one shared shift');
  d.text(550, 83, 'A 3D shadow of 300 dimensions   ·   made-up numbers', { align: 'center', color: 'mute' });
  d.scene3({ yaw: 17, pitch: 23, fit: [40, 145, 1020, 430] }, s => {
    const O = [0, 0, 0];
    const arrow = (a, b, name, fill, r = 0.06) =>
      s.aim(a, b, L => {
        s.lathe(
          [
            [0, 0],
            [r, 0],
            [r, L - 0.34],
            [0.15, L - 0.34],
            [0, L],
          ],
          { name, fill, width: 1.35 },
        );
      });
    for (const [a, b, from, to] of [
      [man, king, 'man', 'king'],
      [woman, queen, 'woman', 'queen'],
    ]) {
      const p = shadow(a),
        q = shadow(b);
      arrow(O, p, from, 'blue');
      arrow(O, q, to, 'violet');
      arrow(p, q, 'shift', 'green', 0.045);
      s.label(p, from, { part: from, color: 'blue', size: 25 });
      s.label(q, to, { part: to, color: 'violet', size: 25 });
    }
    s.ball(...O, 0.11, { name: 'origin', fill: 'gray' });
    s.path([shadow(king), shadow(queen)]);
    s.path([shadow(man), shadow(woman)]);
    // A circular sector in the plane spanned by the two projected vectors.
    const tangent = unit(add(v, u, -cos));
    s.surf((r, a) => u.map((x, i) => r * (x * Math.cos(a) + tangent[i] * Math.sin(a))), {
      u: [0.25, 1.52, 1],
      v: [0, angle, 30],
      name: 'angle',
      fill: 'yellow',
    });
    s.label('angle', ((angle * 180) / Math.PI).toFixed(1) + '°', { color: 'yellow', note: 'king to queen' });
    s.label([-2.4, 2, 0.4 + shift / 2], 'Same shift', { color: 'green', part: 'shift' });
  });
  d.notes([
    {
      head: 'Move both tips',
      color: 'green',
      text: 'King − man + woman = queen in this toy example. Real word vectors rarely line up exactly.',
    },
    {
      head: 'Compare directions',
      color: 'yellow',
      text: 'The yellow angle is between king and queen. Its cosine is ' + cos.toFixed(3) + ' in this 3D view.',
    },
    {
      head: 'Keep all 300 numbers',
      color: 'violet',
      text:
        'The full vectors give ' +
        cosine(king, queen).toFixed(3) +
        '. Dropping coordinates can change how similar two words look.',
    },
  ]);
};
