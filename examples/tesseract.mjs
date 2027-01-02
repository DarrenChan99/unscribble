// Bit i selects the sign of coordinate i. Flip just one bit to follow an edge.
export const vars = { turn: { min: 0, max: 180, step: 1, value: 0, label: 'Rotate in x and w', unit: '°' } };
export default (d, { turn }) => {
  const a = (turn * Math.PI) / 180,
    c = Math.cos(a),
    s = Math.sin(a),
    D = 2.4;
  const corners = Array.from({ length: 16 }, (_, i) => {
    const [x, y, z, w] = [1, 2, 4, 8].map(bit => (i & bit ? 1 : -1));
    return [c * x - s * w, y, z, s * x + c * w];
  });
  // Project rays from (0,0,0,D) to w = 0, then let the viewer turn this 3D shadow.
  const points = corners.map(([x, y, z, w]) => [x, y, z].map(v => (D * v) / (D - w)));
  const color = i => (i & 8 ? 'blue' : 'violet');
  d.setup({
    message:
      'The sixteen corners of a four-dimensional cube cast a three-dimensional shadow. Rotation in x and w trades the inside and outside cubes.',
  });
  d.title('A tesseract casts a three-dimensional shadow');

  // Side view along the two coordinates that change. Four corners share each dot.
  const at = (x, w) => [236 + 79 * x, 377 - 79 * w],
    eye = at(0, D);
  const face = [0, 1, 9, 8],
    dots = face.map(i => at(corners[i][0], corners[i][3]));
  d.text(236, 105, 'Looking at x and w', { align: 'center', size: 22 });
  d.line([at(-2.3, 0), at(2.3, 0)], { width: 2 });
  d.line([at(0, -1.7), at(0, D)], { color: 'gray', dash: true, width: 1 });
  for (const [j, i] of face.entries()) {
    const q = at(points[i][0], 0);
    d.line([eye, corners[i][3] > 0 ? q : dots[j]], { color: 'yellow', width: 1.5, dash: true, roughness: 0 });
    d.circle(...q, 4, { fill: color(i), stroke: color(i) });
  }
  dots.forEach((p, j) => d.line([p, dots[(j + 1) % 4]], { color: j % 2 ? 'yellow' : color(face[j]), width: 4 }));
  dots.forEach((p, j) => d.circle(...p, 8, { fill: color(face[j]), width: 1.5 }));
  d.circle(...eye, 10, { fill: 'yellow', stroke: 'yellow' });
  d.text(258, eye[1] - 13, 'Eye at w = 2.4', { color: 'yellow' });
  d.text(53, 388, 'w = 0');
  d.text(410, 388, 'x');

  d.scene3({ yaw: 27, pitch: 21, fit: [472, 86, 565, 470] }, scene => {
    points.forEach((p, i) => {
      for (const bit of [1, 2, 4, 8])
        if (!(i & bit)) {
          const fill = bit === 8 ? 'yellow' : color(i);
          scene.rod(p, points[i | bit], bit === 8 ? 0.029 : 0.043, { name: fill, fill, width: 1.2 });
        }
      scene.ball(...p, 0.095, { fill: color(i), name: 'corner' + i, width: 1.4 });
    });
  });
  d.notes(
    [
      {
        head: 'Two cubes',
        color: 'blue',
        text: 'Start with eight corners in blue. Copy them one step away in a fourth direction, w, to get eight more in violet.',
      },
      {
        head: 'Eight new edges',
        color: 'yellow',
        tex: '12 + 12 + 8 = 32',
        text: 'Join matching corners in gold. All 32 edges have equal length in four dimensions.',
      },
      {
        head: 'Turn through 180°',
        color: 'violet',
        text: 'The slider rotates the square on the left. Corners nearer the eye cast larger shadows. Drag the shadow to see it from another side.',
      },
    ],
    { y: 590 },
  );
};
