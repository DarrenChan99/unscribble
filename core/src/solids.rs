//! Solids: a few numbers in, faces in the world out. Each face is a row of numbers that `raster` reads:
//! part, group, flags (1 two sided, 2 flat, 4 may be cut), a normal, how many loops, their lengths, the points, and for a round face one normal per point.
use crate::{core, dot, hyp, or1, Reader};
use std::f64::consts::PI;

pub type V3 = [f64; 3];
type V2 = [f64; 2];
pub fn sub(a: V3, b: V3) -> V3 {
    [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
}
fn mul(a: V3, k: f64) -> V3 {
    a.map(|v| v * k)
}
fn len(a: V3) -> f64 {
    dot(&a, &a).sqrt()
}
fn unit(a: V3) -> V3 {
    let l = or1(len(a));
    a.map(|v| v / l)
}
fn cross(a: V3, b: V3) -> V3 {
    [
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    ]
}
fn v3(s: &[f64]) -> V3 {
    [s[0], s[1], s[2]]
}
/// A point drawn on the plane across an axis, moved t along it: z uses (x, y), y uses (x, z), x uses (y, z).
fn on(axis: usize, u: f64, v: f64, t: f64) -> V3 {
    match axis {
        0 => [t, u, v],
        1 => [u, t, v],
        _ => [u, v, t],
    }
}

/// Puts faces, given in the frame the solid is drawn in, into the world.
struct Put<'a> {
    r: &'a [f64],
    t: V3,
    part: f64,
    cut: bool,
    group: usize,
    faces: usize,
    out: &'a mut Vec<f64>,
}
impl Put<'_> {
    fn turn(&self, v: V3) -> V3 {
        [
            dot(&self.r[0..3], &v),
            dot(&self.r[3..6], &v),
            dot(&self.r[6..9], &v),
        ]
    }
    /// A new group: an area with an edge of its own.
    fn next(&mut self) -> usize {
        self.group += 1;
        self.group - 1
    }
    fn head(&mut self, g: usize, flags: usize, n: V3) {
        self.faces += 1;
        let f = flags + if self.cut { 4 } else { 0 };
        self.out.extend([self.part, g as f64, f as f64]);
        self.out.extend(n);
    }
    fn point(&mut self, p: V3) {
        let q = self.turn(p);
        let t = self.t;
        self.out.extend([q[0] + t[0], q[1] + t[1], q[2] + t[2]]);
    }
    fn flat(&mut self, g: usize, loops: &[Vec<V3>], n: V3) {
        let n = self.turn(n);
        self.head(g, 2, n);
        self.out.push(loops.len() as f64);
        for l in loops {
            self.out.push(l.len() as f64);
        }
        for l in loops {
            for p in l {
                self.point(*p);
            }
        }
    }
    fn tri(&mut self, g: usize, p: [V3; 3], n: [V3; 3], two: bool) {
        let n = n.map(|v| self.turn(v));
        self.head(g, two as usize, n[0]);
        self.out.extend([1.0, 3.0]);
        for q in p {
            self.point(q);
        }
        for q in n {
            self.out.extend(q);
        }
    }
    fn quad(&mut self, g: usize, [a, b, c, e]: [V3; 4], [na, nb, nc, ne]: [V3; 4], two: bool) {
        self.tri(g, [a, b, c], [na, nb, nc], two);
        self.tri(g, [a, c, e], [na, nc, ne], two);
    }
}

/// Two edges that meet softly share the middle of their normals. A sharp bend keeps its own.
fn soft(p: V2, q: V2, limit: f64) -> bool {
    p[0] * q[0] + p[1] * q[1] > limit
}
fn half(p: V2, q: V2) -> V2 {
    [(p[0] + q[0]) / 2.0, (p[1] + q[1]) / 2.0]
}

/// An outline, with holes, pushed along an axis.
fn prism(s: &mut Put, r: &mut Reader) {
    let (axis, mut from, mut to, smooth, n) = (r.n(), r.f(), r.f(), r.f() != 0.0, r.n());
    if from > to {
        std::mem::swap(&mut from, &mut to);
    }
    let lens = r.s(n);
    let loops: Vec<Vec<V2>> = lens
        .iter()
        .map(|l| {
            r.s(*l as usize * 2)
                .chunks_exact(2)
                .map(|q| [q[0], q[1]])
                .collect()
        })
        .collect();
    for (t, k) in [(from, -1.0), (to, 1.0)] {
        let g = s.next();
        let l: Vec<Vec<V3>> = loops
            .iter()
            .map(|l| l.iter().map(|q| on(axis, q[0], q[1], t)).collect())
            .collect();
        s.flat(g, &l, on(axis, 0.0, 0.0, k));
    }
    for (h, l) in loops.iter().enumerate() {
        let n = l.len();
        let area: f64 = (0..n)
            .map(|i| {
                let (a, b) = (l[i], l[(i + 1) % n]);
                a[0] * b[1] - b[0] * a[1]
            })
            .sum();
        let way = if area == 0.0 {
            0.0
        } else {
            area.signum() * if h > 0 { -1.0 } else { 1.0 }
        };
        let normal: Vec<V2> = (0..n)
            .map(|i| {
                let (a, b) = (l[i], l[(i + 1) % n]);
                let d = or1(hyp(b[0] - a[0], b[1] - a[1]));
                [way * (b[1] - a[1]) / d, -way * (b[0] - a[0]) / d]
            })
            .collect();
        let mut g = s.next();
        for i in 0..n {
            let j = (i + 1) % n;
            let (a, b, me) = (l[i], l[j], normal[i]);
            if hyp(a[0] - b[0], a[1] - b[1]) < 1e-9 {
                continue;
            }
            let (was, next) = (normal[(i + n - 1) % n], normal[j]);
            if i > 0 && !smooth && h == 0 && !soft(was, me, 0.8) {
                g = s.next();
            }
            let av = |p: V2| {
                let q = if soft(p, me, 0.8) { half(p, me) } else { me };
                on(axis, q[0], q[1], 0.0)
            };
            let (na, nb) = (av(was), av(next));
            s.quad(
                g,
                [
                    on(axis, a[0], a[1], from),
                    on(axis, b[0], b[1], from),
                    on(axis, b[0], b[1], to),
                    on(axis, a[0], a[1], to),
                ],
                [na, nb, nb, na],
                false,
            );
        }
    }
}

/// A profile of radius and height, spun around an axis.
fn lathe(s: &mut Put, r: &mut Reader) {
    let (axis, at, n, count) = (r.n(), v3(r.s(3)), r.n(), r.n());
    let p: Vec<V2> = r
        .s(count * 2)
        .chunks_exact(2)
        .map(|q| [q[0], q[1]])
        .collect();
    let seg: Vec<V2> = p
        .windows(2)
        .map(|w| {
            let d = or1(hyp(w[1][0] - w[0][0], w[1][1] - w[0][1]));
            [(w[1][1] - w[0][1]) / d, -(w[1][0] - w[0][0]) / d]
        })
        .collect();
    let turn: Vec<V2> = (0..=n)
        .map(|k| {
            let a = k as f64 / n as f64 * 2.0 * PI;
            [a.cos(), a.sin()]
        })
        .collect();
    let mut g = s.next();
    for (i, &me) in seg.iter().enumerate() {
        if i > 0 && !soft(seg[i - 1], me, 0.75) {
            g = s.next();
        }
        let av = |q: Option<&V2>| match q {
            Some(q) if soft(me, *q, 0.75) => half(me, *q),
            _ => me,
        };
        let (a, b) = (p[i], p[i + 1]);
        let (na, nb) = (
            av(if i > 0 { seg.get(i - 1) } else { None }),
            av(seg.get(i + 1)),
        );
        let dir = |q: V2, k: usize| on(axis, q[0] * turn[k][0], q[0] * turn[k][1], q[1]);
        let pt = |q: V2, k: usize| {
            let v = dir(q, k);
            [v[0] + at[0], v[1] + at[1], v[2] + at[2]]
        };
        for k in 0..n {
            let e = k + 1;
            if a[0] < 1e-9 {
                s.tri(
                    g,
                    [pt(a, k), pt(b, k), pt(b, e)],
                    [dir(na, k), dir(nb, k), dir(nb, e)],
                    false,
                );
            } else if b[0] < 1e-9 {
                s.tri(
                    g,
                    [pt(a, k), pt(b, k), pt(a, e)],
                    [dir(na, k), dir(nb, k), dir(na, e)],
                    false,
                );
            } else {
                s.quad(
                    g,
                    [pt(a, k), pt(b, k), pt(b, e), pt(a, e)],
                    [dir(na, k), dir(nb, k), dir(nb, e), dir(na, e)],
                    false,
                );
            }
        }
    }
}

/// A round pipe along points.
fn tube(s: &mut Put, r: &mut Reader) {
    let (rad, n, count) = (r.f(), r.n(), r.n());
    let p: Vec<V3> = r.s(count * 3).chunks_exact(3).map(v3).collect();
    let along: Vec<V3> = (0..count)
        .map(|i| unit(sub(p[(i + 1).min(count - 1)], p[i.saturating_sub(1)])))
        .collect();
    let mut up = unit(cross(
        along[0],
        if along[0][2].abs() > 0.9 {
            [1.0, 0.0, 0.0]
        } else {
            [0.0, 0.0, 1.0]
        },
    ));
    let rings: Vec<Vec<[V3; 2]>> = (0..count)
        .map(|i| {
            let t = along[i];
            up = unit(sub(up, mul(t, dot(&up, &t))));
            let side = cross(t, up);
            (0..n)
                .map(|k| {
                    let a = k as f64 / n as f64 * 2.0 * PI;
                    let d = [0, 1, 2].map(|j| up[j] * a.cos() + side[j] * a.sin());
                    [[0, 1, 2].map(|j| p[i][j] + d[j] * rad), d]
                })
                .collect()
        })
        .collect();
    let (g, first, last) = (s.next(), s.next(), s.next());
    for w in rings.windows(2) {
        for k in 0..n {
            let (a, b, c, e) = (w[0][k], w[1][k], w[1][(k + 1) % n], w[0][(k + 1) % n]);
            s.quad(g, [a[0], b[0], c[0], e[0]], [a[1], b[1], c[1], e[1]], false);
        }
    }
    for (g, i, k) in [(first, 0, -1.0), (last, count - 1, 1.0)] {
        let l = rings[i].iter().map(|q| q[0]).collect();
        s.flat(g, &[l], mul(along[i], k));
    }
}

/// A grid of points with a normal each, joined into one skin.
fn skin(s: &mut Put, nu: usize, nv: usize, two: bool, at: impl Fn(usize) -> [V3; 2]) {
    let g = s.next();
    for i in 0..nu {
        for j in 0..nv {
            let k = |i: usize, j: usize| at(i * (nv + 1) + j);
            let q = [k(i, j), k(i + 1, j), k(i + 1, j + 1), k(i, j + 1)];
            s.quad(g, q.map(|z| z[0]), q.map(|z| z[1]), two);
        }
    }
}
/// A surface whose points JavaScript worked out, because its formula is written there.
fn surf(s: &mut Put, r: &mut Reader) {
    let (nu, nv, two) = (r.n(), r.n(), r.f() != 0.0);
    let k = (nu + 1) * (nv + 1) * 3;
    let (p, n) = (r.s(k), r.s(k));
    skin(s, nu, nv, two, |i| [v3(&p[i * 3..]), v3(&n[i * 3..])]);
}
fn ball(s: &mut Put, r: &mut Reader) {
    let (c, size, nu, nv) = (v3(r.s(3)), v3(r.s(3)), r.n(), r.n());
    let f = |u: f64, v: f64| {
        [
            c[0] + size[0] * u.cos() * v.cos(),
            c[1] + size[1] * u.sin() * v.cos(),
            c[2] + size[2] * v.sin(),
        ]
    };
    let (u, v) = (
        |i: f64| 2.0 * PI * i / nu as f64,
        |j: f64| -PI / 2.0 + PI * j / nv as f64,
    );
    let (hu, hv) = (2.0 * PI * 1e-4, PI * 1e-4);
    let lean = |a: f64, b: f64| {
        cross(
            sub(f(a + hu, b), f(a - hu, b)),
            sub(f(a, b + hv), f(a, b - hv)),
        )
    };
    let mut q = Vec::with_capacity((nu + 1) * (nv + 1));
    for i in 0..=nu {
        for j in 0..=nv {
            let (a, b) = (u(i as f64), v(j as f64));
            let mut n = lean(a, b);
            if len(n) < 1e-14 {
                n = lean(
                    u(i as f64 + if i * 2 < nu { 0.02 } else { -0.02 }),
                    v(j as f64 + if j * 2 < nv { 0.02 } else { -0.02 }),
                );
            } // a pole has no side to lean on
            q.push([f(a, b), unit(n)]);
        }
    }
    skin(s, nu, nv, false, |i| q[i]);
}

/// Input: the frame (nine numbers for its turn, three for its place), the part, whether it may be cut, the part's groups so far, then the solid.
/// Output: the part's groups now, then the faces. Returns how many faces.
#[no_mangle]
pub extern "C" fn solid(kind: u32) -> usize {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    c.out.clear();
    c.out.push(0.0);
    let mut s = Put {
        r: r.s(9),
        t: v3(r.s(3)),
        part: r.f(),
        cut: r.f() != 0.0,
        group: r.n(),
        faces: 0,
        out: &mut c.out,
    };
    match kind {
        0 => prism(&mut s, &mut r),
        1 => lathe(&mut s, &mut r),
        2 => tube(&mut s, &mut r),
        3 => surf(&mut s, &mut r),
        _ => ball(&mut s, &mut r),
    }
    let (g, n) = (s.group, s.faces);
    c.out[0] = g as f64;
    n
}
#[no_mangle]
pub extern "C" fn out_len() -> usize {
    core().out.len()
}

// ---- a whole scene: `mesh` holds the faces of all its solids
#[no_mangle]
pub extern "C" fn mesh(n: usize, faces: usize) -> *mut f64 {
    let c = core();
    c.mesh.resize(n, 0.0);
    c.faces = faces;
    c.mesh.as_mut_ptr()
}

/// One face as it lies in a mesh.
pub struct Face<'a> {
    pub part: i32,
    pub group: i32,
    pub flags: usize,
    pub n: &'a [f64],
    pub lens: &'a [f64],
    pub world: &'a [f64],
    pub normals: &'a [f64],
}
pub fn next_face<'a>(r: &mut Reader<'a>) -> Face<'a> {
    let (part, group, flags, n, nl) = (r.n() as i32, r.n() as i32, r.n(), r.s(3), r.n());
    let lens = r.s(nl);
    let world = r.s(lens.iter().sum::<f64>() as usize * 3);
    Face {
        part,
        group,
        flags,
        n,
        lens,
        world,
        normals: if flags & 2 != 0 {
            &[]
        } else {
            r.s(lens[0] as usize * 3)
        },
    }
}
/// Every outline point, face by face.
fn outlines(mesh: &[f64], faces: usize, mut f: impl FnMut(&Face, V3)) {
    let mut r = Reader { d: mesh, i: 0 };
    for _ in 0..faces {
        let q = next_face(&mut r);
        for p in q.world[..q.lens[0] as usize * 3].chunks_exact(3) {
            f(&q, v3(p));
        }
    }
}

/// The view, as both the page and the shadow need it.
pub struct Cam {
    cy: f64,
    sy: f64,
    cp: f64,
    sp: f64,
    persp: f64,
    view: V3,
}
impl Cam {
    pub fn read(r: &mut Reader) -> Cam {
        Cam {
            cy: r.f(),
            sy: r.f(),
            cp: r.f(),
            sp: r.f(),
            persp: r.f(),
            view: v3(r.s(3)),
        }
    }
    /// Before the page's scale and place.
    pub fn raw(&self, q: V3) -> V2 {
        let (x, y) = (
            q[0] * self.cy - q[1] * self.sy,
            q[0] * self.sy + q[1] * self.cy,
        );
        let k = if self.persp != 0.0 {
            self.persp / (self.persp + dot(&q, &self.view))
        } else {
            1.0
        };
        [x * k, -(q[2] * self.cp + y * self.sp) * k]
    }
    /// Nearer is more, as in the depth buffer.
    pub fn near(&self, q: V3) -> f64 {
        let d = dot(&q, &self.view);
        if self.persp != 0.0 {
            self.persp * self.persp / (self.persp + d)
        } else {
            -d
        }
    }
}
/// Where a point's shadow lands. Shorter than the light would make it, so it stays by its object.
fn cast(q: V3, sun: V3, ground: f64) -> V3 {
    let t = (q[2] - ground) / sun[2] * 0.55;
    [q[0] - sun[0] * t, q[1] - sun[1] * t, ground]
}
fn grow(b: &mut [f64], q: V2) {
    b[0] = b[0].min(q[0]);
    b[1] = b[1].min(q[1]);
    b[2] = b[2].max(q[0]);
    b[3] = b[3].max(q[1]);
}

/// Every point that has to fit on the page: the solids, the marks, and the shadow. Input: shadow (0 or 1), ground, sun, number of marks, the marks.
fn all_points(c: &crate::Core, r: &mut Reader, mut f: impl FnMut(V3)) {
    let (shade, ground, sun, n) = (r.f() != 0.0, r.f(), v3(r.s(3)), r.n());
    outlines(&c.mesh, c.faces, |_, p| f(p));
    for p in r.s(n * 3).chunks_exact(3) {
        f(v3(p));
    }
    if shade {
        outlines(&c.mesh, c.faces, |_, p| f(cast(p, sun, ground)));
    }
}
/// How far the drawing reaches, before scale. Input: the view, then as `all_points`. Output: x0, y0, x1, y1. Returns 0 if a point is not a number.
#[no_mangle]
pub extern "C" fn extent() -> i32 {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    let cam = Cam::read(&mut r);
    let (mut b, mut fine) = ([1e9, 1e9, -1e9, -1e9], true);
    all_points(c, &mut r, |p| {
        fine &= p.iter().all(|v| !v.is_nan());
        grow(&mut b, cam.raw(p));
    });
    c.out.clear();
    c.out.extend(b);
    fine as i32
}
/// Every step-th of those points. Returns how many numbers.
#[no_mangle]
pub extern "C" fn points(step: usize) -> usize {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    let (mut out, mut i) = (Vec::new(), 0);
    all_points(c, &mut r, |p| {
        if i % step == 0 {
            out.extend(p);
        }
        i += 1;
    });
    c.out = out;
    c.out.len()
}
/// How far points reach when the drawing is turned all the way around. Input: the points. Output: their middle, then half the width and height the page needs.
#[no_mangle]
pub extern "C" fn reach(pitch: f64) {
    let c = core();
    let (mut lo, mut hi) = ([1e9f64; 3], [-1e9f64; 3]);
    for p in c.input.chunks_exact(3) {
        for i in 0..3 {
            lo[i] = lo[i].min(p[i]);
            hi[i] = hi[i].max(p[i]);
        }
    }
    let m = [0, 1, 2].map(|i| (lo[i] + hi[i]) / 2.0);
    let (mut x, mut y) = (1e-6f64, 1e-6f64);
    for t in 0..12 {
        let a = t as f64 * 30.0 * crate::RAD;
        let (cy, sy) = (a.cos(), a.sin());
        let (cp, sp) = ((pitch * crate::RAD).cos(), (pitch * crate::RAD).sin());
        for p in c.input.chunks_exact(3) {
            let (u, v) = (p[0] - m[0], p[1] - m[1]);
            x = x.max((u * cy - v * sy).abs());
            y = y.max(((p[2] - m[2]) * cp + (u * sy + v * cy) * sp).abs());
        }
    }
    c.out.clear();
    c.out.extend(m);
    c.out.extend([x, y]);
}
/// The middle of a part, or of all that may be cut (-1), or of everything if nothing may.
#[no_mangle]
pub extern "C" fn middle(part: i32) {
    let c = core();
    let of = |want: &dyn Fn(&Face) -> bool| {
        let (mut b, mut any) = ([[1e9f64, -1e9f64]; 3], false);
        outlines(&c.mesh, c.faces, |f, p| {
            if want(f) {
                any = true;
                for i in 0..3 {
                    b[i] = [b[i][0].min(p[i]), b[i][1].max(p[i])];
                }
            }
        });
        (any, b.map(|q| (q[0] + q[1]) / 2.0))
    };
    let mut m = of(&|f| {
        if part < 0 {
            f.flags & 4 != 0
        } else {
            f.part == part
        }
    });
    if !m.0 && part < 0 {
        m = of(&|_| true);
    }
    c.out.clear();
    c.out.extend(m.1);
}
/// The shadow on the ground, kept for the next `raster`. Input: the view, scale, place on the page, ground, sun, whether solids are cut open. Output: the page it covers.
#[no_mangle]
pub extern "C" fn shade(part: i32) {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    let (cam, k, x, y, ground, sun, cut) = (
        Cam::read(&mut r),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        v3(r.s(3)),
        r.f() != 0.0,
    );
    c.shadow.clear();
    c.shadows = 0;
    let (mut b, mut m) = ([1e9, 1e9, -1e9, -1e9], Reader { d: &c.mesh, i: 0 });
    for _ in 0..c.faces {
        let f = next_face(&mut m);
        if dot(f.n, &sun) <= 1e-3 && f.flags & 1 == 0 && !cut {
            continue;
        }
        c.shadows += 1;
        c.shadow
            .extend([part as f64, 0.0, 7.0, 0.0, 0.0, 1.0, f.lens.len() as f64]);
        c.shadow.extend(f.lens);
        for (i, p) in f.world.chunks_exact(3).enumerate() {
            let q = cast(v3(p), sun, ground);
            if i < f.lens[0] as usize {
                let s = cam.raw(q);
                grow(&mut b, [x + s[0] * k, y + s[1] * k]);
            }
            c.shadow.extend(q);
        }
    }
    c.out.clear();
    c.out.extend(b);
}
