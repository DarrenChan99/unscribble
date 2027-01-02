// The heart cut open from the front. x: viewer's right (the patient's left), y: toward the back, z: up. The cut is the plane y = 0.
const smooth = (pts, n = 7) => {
  // Catmull-Rom through the points, ends kept
  const out = [],
    P = i => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++)
    for (let j = 0; j < n; j++) {
      const t = j / n,
        [a, b, c, e] = [P(i - 1), P(i), P(i + 1), P(i + 2)];
      out.push(
        a.map(
          (_, k) =>
            0.5 *
            (2 * b[k] +
              (c[k] - a[k]) * t +
              (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t +
              (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t ** 3),
        ),
      );
    }
  return [...out, pts.at(-1)];
};
const gap = (a, b, n = 12) => ({ a, b, n }); // a round opening: its back edge is a half circle behind the cut
// chain of walls (lists of points) and gaps -> closed rim of [x, y, z]
const rim = parts => {
  const r = parts.flatMap(p =>
    p.a
      ? Array.from({ length: p.n + 1 }, (_, i) => {
          const h = (Math.PI * i) / p.n,
            t = (1 - Math.cos(h)) / 2,
            w = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) / 2;
          return [p.a[0] + (p.b[0] - p.a[0]) * t, w * Math.sin(h), p.a[1] + (p.b[1] - p.a[1]) * t];
        })
      : smooth(p).map(([x, z]) => [x, 0, z]),
  );
  const o = r.filter((q, i) => !i || Math.hypot(...q.map((v, k) => v - r[i - 1][k])) > 0.01);
  if (Math.hypot(...o[0].map((v, k) => v - o.at(-1)[k])) > 0.01) o.push(o[0]);
  return o;
};

// inner and outer walls, [x, z]
const RAlat = [
    [-58, 54],
    [-72, 42],
    [-78, 20],
    [-78, 2],
    [-76, -10],
  ],
  RAlatO = [
    [-79, -10],
    [-82, 2],
    [-82, 21],
    [-75, 46],
    [-61, 58],
  ];
const RAmed = [
    [-23, -2],
    [-27, 14],
    [-26, 34],
    [-30, 48],
    [-38, 54],
  ],
  RAmedO = [
    [-35, 58],
    [-25, 51],
    [-22, 34],
    [-22, 14],
    [-20, 0],
  ];
const RAfloor = [
  [-58, -10],
  [-48, -8],
];
const RVsep = [
    [2, 2],
    [4, -18],
    [10, -42],
    [22, -66],
    [34, -80],
  ],
  RVfree = [
    [34, -80],
    [18, -80],
    [-8, -69],
    [-34, -50],
    [-49, -28],
    [-48, -8],
  ];
const LVsep = [
    [14, 0],
    [17, -18],
    [24, -42],
    [38, -66],
    [54, -85],
  ],
  LVlat = [
    [54, -85],
    [65, -78],
    [74, -56],
    [78, -30],
    [76, -6],
  ];
const outer = [
  [-56, -12],
  [-56, -29],
  [-39, -54],
  [-11, -74.5],
  [17, -87],
  [40, -97],
  [58, -101],
  [76, -88],
  [87, -60],
  [91, -30],
  [88, -4],
  [88, 10],
  [88, 26],
];
const LAmed = [
    [40, -2],
    [39, 18],
    [42, 38],
    [52, 52],
    [66, 55],
    [79, 47],
  ],
  LAmedO = [
    [81, 51],
    [67, 59.5],
    [49, 56],
    [38, 40],
    [35, 18],
    [36, 0],
  ];
const LAlat = [
  [84, 28],
  [84, 10],
  [76, -6],
];

export default d => {
  d.setup({
    message:
      'The heart is two pumps side by side: the right side sends blood to the lungs, the left side sends it to the body.',
  });
  d.title('Your heart is two pumps side by side');
  d.scene3({ yaw: -16, pitch: 14, fit: [20, 90, 1060, 640], cut: [0, -1, 0, 0.5] }, s => {
    const meat = { name: 'heart', fill: 'yellow' },
      R = 'blue',
      L = 'red',
      at = { RA: R, RV: R, LA: L, LV: L };
    // each chamber and its outside are one part, so its label also works from behind. Inside shows fill, outside shows back
    const room = n => ({ name: n, fill: at[n], back: 'yellow' });
    // in-between points of a list, so a surface over it has true normals
    const mixAt = (l, i) => {
      const n = l.length - 1,
        j = Math.max(0, Math.min(n - 1, Math.floor(i))),
        f = i - j;
      return l[j].map((v, k) => v + (l[j + 1][k] - v) * f);
    };
    // a rim pulled back to a rounded bowl of depth D around c
    const area = r =>
      r.reduce((t, p, i) => {
        const q = r[(i + 1) % r.length];
        return t + p[0] * q[2] - q[0] * p[2];
      }, 0);
    const bowl = (r, [cx, cz], D, o, from = 0, to) => {
      if (area(r) < 0) r = [...r].reverse();
      s.surf(
        (i, t) => {
          const [x, y, z] = mixAt(r, i),
            k = 1 - Math.cos((t * Math.PI) / 2);
          return [x + (cx - x) * k, y + (D - y) * Math.sin((t * Math.PI) / 2), z + (cz - z) * k];
        },
        { u: [from, to ?? r.length - 1, (to ?? r.length - 1) - from], v: [0, 1, 14], ...o },
      );
    };
    // hollow vessel along a smooth curve
    const pipe = (pts, r, o, wall = 2.2) => {
      const p = smooth(pts, 8),
        N = p.length,
        V = (a, b) => a.map((v, k) => v - b[k]),
        cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
        unit = a => {
          const l = Math.hypot(...a);
          return a.map(v => v / l);
        };
      let n = null;
      const fr = p.map((_, i) => {
        const t = unit(V(p[Math.min(N - 1, i + 1)], p[Math.max(0, i - 1)]));
        const b = unit(cross(t, n ?? (Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])));
        n = cross(b, t);
        return [n, b];
      });
      const loop = [...p.map((_, i) => [i, r + wall]), ...p.map((_, i) => [N - 1 - i, r]), [0, r + wall]];
      s.surf(
        (i, a) => {
          const c = Math.cos(a),
            h = -Math.sin(a),
            [x, y, z] = mixAt(
              loop
                .slice(Math.max(0, Math.floor(i) - 1), Math.floor(i) + 3)
                .map(([j, q]) => p[j].map((v, k) => v + q * (c * fr[j][0][k] + h * fr[j][1][k]))),
              i - Math.max(0, Math.floor(i) - 1),
            );
          return [x, y, z];
        },
        { u: [0, loop.length - 1, loop.length - 1], v: [0, 2 * Math.PI, 28], solid: true, ...o },
      );
    };

    // cut face of the muscle
    const S = smooth,
      face = pts => s.prism(pts, 'y', 0, 0.8, meat);
    face([...S(RAlat), ...S(RAlatO)]);
    face([...S(RAmed), ...S(RAmedO)]);
    face([...S(LAmed), ...S(LAmedO)]);
    face([
      ...S(RAfloor),
      ...S(RVfree).reverse(),
      ...S(RVsep).reverse(),
      ...S(LVsep),
      ...S(LVlat),
      ...S(LAlat).reverse(),
      ...S(outer).reverse(),
    ]);

    // the four chambers
    const T = [
        [-48, -8],
        [-23, -2],
      ],
      M = [
        [40, -2],
        [76, -6],
      ],
      PT = [
        [-23, -2],
        [2, 2],
      ],
      AO = [
        [14, 0],
        [40, -2],
      ];
    bowl(
      rim([RAlat, gap([-76, -10], [-58, -10]), RAfloor, gap(...T), RAmed, gap([-38, 54], [-58, 54])]),
      [-52, 22],
      32,
      room('RA'),
    );
    bowl(rim([gap(...T), gap(...PT), RVsep, RVfree]), [-12, -36], 30, room('RV'));
    bowl(rim([LAmed, gap([79, 47], [84, 28]), LAlat, gap(M[1], M[0])]), [61, 26], 34, room('LA'));
    bowl(rim([gap(...AO), gap(...M), [...LVlat].reverse(), [...LVsep].reverse()]), [48, -36], 38, room('LV'));
    // the outside, behind the cut
    bowl(
      rim([RAlatO, gap([-61, 58], [-35, 58]), RAmedO, gap([-20, 0], [-56, -12]), gap([-56, -12], [-79, -10])]),
      [-52, 22],
      37,
      room('RA'),
    );
    bowl(
      rim([
        LAmedO,
        gap([36, 0], [88, -4]),
        [
          [88, -4],
          [88, 10],
          [88, 26],
        ],
        gap([88, 26], [81, 51]),
      ]),
      [61, 26],
      39,
      room('LA'),
    );
    const V = rim([
      outer.slice(0, 11),
      gap([88, -4], [40, -2]),
      gap([40, -2], [14, 0]),
      [
        [14, 0],
        [2, 2],
      ],
      gap([2, 2], [-23, -2]),
      gap([-23, -2], [-56, -12]),
    ]);
    const near = (x, z) =>
        V.reduce((b, p, i) => (Math.hypot(p[0] - x, p[2] - z) < Math.hypot(V[b][0] - x, V[b][2] - z) ? i : b), 0),
      apex = near(40, -97),
      top = near(8, 1);
    const W = [...V.slice(top, -1), ...V.slice(0, top + 1)],
      a = V.length - 1 - top + apex; // start at the top of the wall between the ventricles
    bowl(W, [16, -38], 50, room('RV'), 0, a);
    bowl(W, [16, -38], 50, room('LV'), a);

    // ink along the cut edges
    for (const e of [RAlat, RAmed, RAfloor, RVsep, RVfree, LVsep, LVlat, LAmed, LAlat, RAlatO, RAmedO, LAmedO, outer])
      s.line(
        smooth(e).map(([x, z]) => [x, -0.4, z]),
        { width: 2 },
      );

    // valves, cut like the walls: two thin flaps per opening, hinged at its edges, bent the way the blood goes
    const flap = ([hx, hz], pts) => {
      const mid = smooth([[0, 0], ...pts]),
        n = mid.length - 1,
        side = k =>
          mid.map(([x, z], i) => {
            const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(n, i + 1)]],
              l = Math.hypot(b[0] - a[0], b[1] - a[1]),
              w = k * (2.1 - (0.9 * i) / n);
            return [hx + x - ((b[1] - a[1]) / l) * w, hz + z + ((b[0] - a[0]) / l) * w];
          });
      s.prism([...side(1), ...side(-1).reverse()], 'y', -0.6, 6, {
        name: 'valves',
        fill: '#9775fa',
        cut: false,
        plain: true,
        width: 1.8,
      });
    };
    flap(
      [-48, -8],
      [
        [4, -3],
        [6, -9],
        [5, -17],
      ],
    );
    flap(
      [-23, -2],
      [
        [-4, -4],
        [-5, -10],
        [-3, -18],
      ],
    ); // right atrium to right ventricle
    flap(
      [40, -2],
      [
        [5, -4],
        [7, -11],
        [6, -20],
      ],
    );
    flap(
      [76, -6],
      [
        [-5, -4],
        [-7, -10],
        [-6, -18],
      ],
    ); // left atrium to left ventricle
    flap(
      [-20, 3],
      [
        [4, 1],
        [5, 5],
        [3.5, 11],
      ],
    );
    flap(
      [1, 4],
      [
        [-4, 1],
        [-4.5, 5],
        [-2, 11],
      ],
    ); // out to the lungs
    flap(
      [14.5, 1],
      [
        [4, 2],
        [4, 6],
        [1, 11],
      ],
    );
    flap(
      [35, 2],
      [
        [-5, 1],
        [-7, 5],
        [-8, 11],
      ],
    ); // out to the body

    // vessels
    const vein = { name: 'cava', fill: R },
      pa = { name: 'pulmonary artery', fill: R },
      pv = { name: 'pulmonary veins', fill: L },
      ao = { name: 'aorta', fill: L };
    pipe(
      [
        [-48, 1, 53],
        [-48, 2, 75],
        [-47, 8, 98],
        [-46, 12, 122],
      ],
      10,
      vein,
    );
    pipe(
      [
        [-67, 1, -9],
        [-69, 4, -35],
        [-70, 14, -62],
        [-70, 18, -86],
      ],
      9,
      { ...vein, name: 'lower cava' },
    );
    pipe(
      [
        [-10, 0, 1],
        [-7, 0, 20],
        [1, 0, 42],
        [13, 6, 64],
        [22, 18, 78],
        [44, 24, 86],
        [74, 26, 90],
        [100, 26, 94],
      ],
      10.5,
      pa,
    );
    pipe(
      [
        [20, 18, 78],
        [2, 40, 82],
        [-30, 47, 82],
        [-70, 46, 82],
        [-104, 42, 84],
      ],
      8.5,
      pa,
    );
    pipe(
      [
        [25, 0, 0],
        [19, 9, 14],
        [5, 28, 34],
        [-11, 25, 56],
        [-19, 16, 78],
        [-15, 18, 104],
        [6, 30, 121],
        [29, 46, 112],
        [38, 62, 86],
        [38, 72, 40],
        [38, 74, -20],
        [38, 74, -70],
      ],
      10.5,
      ao,
    );
    for (const [x, y, z, e] of [
      [-10, 21, 122, -8],
      [5, 30, 130, 0],
      [20, 38, 128, 6],
    ])
      pipe(
        [
          [x, y, z],
          [x + e * 0.5, y, z + 10],
          [x + e, y, z + 22],
        ],
        3.6,
        ao,
        1.4,
      );
    pipe(
      [
        [80, 1, 37],
        [96, 3, 39],
        [122, 8, 44],
      ],
      8,
      pv,
    );
    pipe(
      [
        [85, 22, 10],
        [100, 25, 8],
        [122, 24, 4],
      ],
      7,
      pv,
    );
    pipe(
      [
        [52, 32, 34],
        [30, 50, 38],
        [-20, 54, 42],
        [-70, 48, 42],
        [-108, 40, 40],
      ],
      7,
      pv,
    );

    // the blood: hidden by walls, so it stays inside when you turn it
    const flow = (pts, color) => s.line(smooth(pts), { color, width: 5, arrow: true });
    flow(
      [
        [-47, 4, 116],
        [-48, 0, 80],
        [-50, 0, 44],
      ],
      R,
    );
    flow(
      [
        [-70, 5, -72],
        [-68, 0, -30],
        [-64, 0, 4],
      ],
      R,
    );
    flow(
      [
        [-42, 0, 15],
        [-37, 0, 2],
        [-33, 0, -18],
        [-22, 0, -42],
      ],
      R,
    );
    flow(
      [
        [-6, 0, -42],
        [-7, 0, -20],
        [-9, 0, 4],
        [-5, 0, 24],
        [4, 0, 46],
      ],
      R,
    );
    flow(
      [
        [118, 6, 43],
        [94, 0, 39],
        [70, 0, 34],
      ],
      L,
    );
    flow(
      [
        [58, 0, 13],
        [57, 0, 0],
        [56, 0, -18],
        [55, 0, -36],
      ],
      L,
    );
    flow(
      [
        [40, 0, -44],
        [31, 0, -22],
        [27, 0, -4],
        [24, 0, 12],
      ],
      L,
    );
    s.arrow([26, 44, 154], [30, 46, 178], { color: L, width: 5 });
    s.arrow([102, 26, 99], [128, 26, 111], { color: R, width: 5 });
    s.arrow([-106, 42, 84], [-132, 42, 86], { color: R, width: 5 });

    s.label('RA', '1  Right atrium', { note: 'used blood arrives', color: R, side: 'left' });
    s.label('RV', '2  Right ventricle', { note: 'pumps to the lungs', color: R, side: 'left' });
    s.label('pulmonary artery', '3  Pulmonary artery', { note: 'to both lungs', color: R, side: 'right' });
    s.label('pulmonary veins', '4  Pulmonary veins', { note: 'fresh from the lungs', color: L, side: 'right' });
    s.label('LA', '5  Left atrium', { note: 'fresh blood arrives', color: L, side: 'right' });
    s.label('LV', '6  Left ventricle', { note: 'pumps to the body', color: L, side: 'right' });
    s.label('aorta', '7  Aorta', { note: 'to the whole body', color: L, side: 'right' });
    s.label('cava', 'Vena cava', { note: 'from the upper body', color: R, side: 'left' });
    s.label('lower cava', 'Vena cava', { note: 'from the lower body', color: R, side: 'left' });
  });
  d.notes([
    {
      head: 'Blue: low oxygen',
      text: 'The patient’s right side. Blood from the body goes out to the lungs. It is really dark red, not blue.',
      color: 'blue',
    },
    {
      head: 'Red: full of oxygen',
      text: 'The patient’s left side. Its wall is thickest, because it pushes blood around the whole body.',
      color: 'red',
    },
    {
      head: 'Purple flaps: valves',
      text: 'They let blood go one way only. All are drawn open here. In a real beat, the two pairs take turns.',
      color: 'violet',
    },
  ]);
};
