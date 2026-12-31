//! 3D solids in, pen strokes out.
//!
//! 1. `solids` builds gears, tubes, balls and the rest as faces, finds how big the drawing is, and casts its shadow.
//! 2. `raster` draws every face into a depth buffer, so what hides what is settled per pixel.
//! 3. `regions` traces areas of one color back into outlines, to fill and hatch.
//! 4. `edges` walks the cracks between areas and joins them into the lines a person would ink.
//! 5. `strokes` cuts those lines into the few strokes a hand would make.
//!
//! JavaScript talks to it through two flat buffers: it writes to `input`, and reads `output`.
#![allow(static_mut_refs)]
use std::collections::HashMap;
mod solids;
mod strokes;
use solids::{next_face, Face};

type P2 = [f64; 2];
/// x, y, and 1 when the point is a sharp corner.
type P3 = [f64; 3];
const RAD: f64 = std::f64::consts::PI / 180.0;
const DX: [i32; 4] = [1, 0, -1, 0];
const DY: [i32; 4] = [0, 1, 0, -1];
const SHADOW: u8 = 1;
const PLAIN: u8 = 2;
/// Every group of this part is an area of its own, with its own color.
const GROUPS: u8 = 4;
const GROUP_KEY: i32 = 1 << 24;

#[derive(Clone, Copy, PartialEq)]
struct Info {
    part: i32,
    group: i32,
    back: bool,
    sec: bool,
}

#[derive(Default)]
struct Core {
    w: usize,
    h: usize,
    at: P2,
    span: f64,
    z: Vec<f32>,
    lab: Vec<i32>,
    tone: Vec<u8>,
    info: Vec<Info>,
    flags: Vec<u8>,
    input: Vec<f64>,
    out: Vec<f64>,
    boxes: Vec<[usize; 4]>,
    mesh: Vec<f64>,
    faces: usize,
    shadow: Vec<f64>,
    shadows: usize,
    lines: Vec<Line>,
}
/// k: 1 fold, 2 outline.
struct Line {
    k: u8,
    part: i32,
    p: Vec<P3>,
}

static mut CORE: Option<Core> = None;
fn core() -> &'static mut Core {
    unsafe { CORE.get_or_insert_with(Core::default) }
}

#[no_mangle]
pub extern "C" fn input(n: usize) -> *mut f64 {
    let c = core();
    c.input.resize(n, 0.0);
    c.input.as_mut_ptr()
}
#[no_mangle]
pub extern "C" fn output() -> *const f64 {
    core().out.as_ptr()
}
#[no_mangle]
pub extern "C" fn label_ptr() -> *const i32 {
    core().lab.as_ptr()
}

#[no_mangle]
pub extern "C" fn depth_ptr() -> *const f32 {
    core().z.as_ptr()
}

fn hyp(x: f64, y: f64) -> f64 {
    (x * x + y * y).sqrt()
}
fn or1(v: f64) -> f64 {
    if v == 0.0 {
        1.0
    } else {
        v
    }
}
fn dot(a: &[f64], b: &[f64]) -> f64 {
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
}

struct Reader<'a> {
    d: &'a [f64],
    i: usize,
}
impl<'a> Reader<'a> {
    fn f(&mut self) -> f64 {
        self.i += 1;
        self.d[self.i - 1]
    }
    fn n(&mut self) -> usize {
        self.f() as usize
    }
    fn s(&mut self, n: usize) -> &'a [f64] {
        self.i += n;
        &self.d[self.i - n..self.i]
    }
}

/// Gives each (part, group, side) a small number, in the order they are first seen.
struct Ids {
    map: HashMap<i64, i32>,
    last: (i64, i32),
    info: Vec<Info>,
}
impl Ids {
    #[inline]
    fn get(&mut self, part: i32, group: i32, back: bool, sec: bool) -> i32 {
        let k = part as i64 * 100000 + group as i64 * 4 + back as i64 + if sec { 2 } else { 0 };
        if k == self.last.0 {
            return self.last.1;
        }
        let next = self.info.len() as i32;
        let v = *self.map.entry(k).or_insert(next);
        if v == next {
            self.info.push(Info {
                part,
                group,
                back,
                sec,
            });
        }
        self.last = (k, v);
        v
    }
}
#[inline]
fn band(q: f64) -> u8 {
    if q > 0.22 {
        0
    } else if q > -0.02 {
        1
    } else {
        2
    }
}

/// Draws `mesh`, on top of the shadow if one is asked for. Returns how many (part, group, side) kinds there are. They are in `output` as part, group, back, section.
#[no_mangle]
pub extern "C" fn raster(shadow: i32) -> usize {
    let c = core();
    let input = std::mem::take(&mut c.input);
    let mut r = Reader { d: &input, i: 0 };
    let (w, h) = (r.n(), r.n());
    // the window's place on the page. All maths stays in page pixels, so a window shows exactly what the whole page would
    let (ox, oy) = (r.n() as i64, r.n() as i64);
    let (ks, tx, ty, persp, cy, sy, cp, sp, eps, span) = (
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
        r.f(),
    );
    let view = r.s(3);
    let light = r.s(3);
    let cut = if r.f() != 0.0 {
        Some(r.s(4))
    } else {
        r.s(4);
        None
    };
    let np = r.n();
    c.flags = r.s(np).iter().map(|v| *v as u8).collect();
    c.w = w;
    c.h = h;
    c.at = [ox as f64, oy as f64];
    c.span = span;
    c.z.clear();
    c.z.resize(w * h, -1e9);
    c.lab.clear();
    c.lab.resize(w * h, -1);
    c.tone.clear();
    c.tone.resize(w * h, 0);
    c.boxes.clear();
    let mut ids = Ids {
        map: HashMap::new(),
        last: (i64::MIN, 0),
        info: Vec::new(),
    };
    let depth = |q: &[f64]| q[0] * view[0] + q[1] * view[1] + q[2] * view[2];
    let z_of = |q: &[f64]| {
        if persp != 0.0 {
            persp * persp / (persp + depth(q))
        } else {
            -depth(q)
        }
    };
    let px = |q: &[f64]| -> P2 {
        let x = q[0] * cy - q[1] * sy;
        let y = q[0] * sy + q[1] * cy;
        let k = if persp != 0.0 {
            ks * persp / (persp + depth(q))
        } else {
            ks
        };
        [tx + x * k, ty - (q[2] * cp + y * sp) * k]
    };
    let mut pts: Vec<P2> = Vec::new();
    let mut ends: Vec<usize> = Vec::new();
    let mut xs: Vec<f64> = Vec::new();

    for (data, count) in [
        (&c.shadow, if shadow != 0 { c.shadows } else { 0 }),
        (&c.mesh, c.faces),
    ] {
        let mut r = Reader { d: data, i: 0 };
        for _ in 0..count {
            let Face {
                part,
                group,
                flags: fl,
                n,
                lens,
                world,
                normals,
            } = next_face(&mut r);
            let (two, flat, cut_me) = (fl & 1 != 0, fl & 2 != 0, fl & 4 != 0 && cut.is_some());
            let first = lens[0] as usize;
            let facing = if flat { dot(n, view) } else { 0.0 };
            if flat && !two && facing > 1e-7 && !cut_me {
                continue;
            }
            // a smooth face that points away at every corner. The margin leaves the ones near the outline to the test per pixel
            if !flat
                && !two
                && !cut_me
                && normals
                    .chunks_exact(3)
                    .all(|q| dot(q, view) > 0.05 * dot(q, q).sqrt())
            {
                continue;
            }
            pts.clear();
            pts.extend(world.chunks_exact(3).map(px));
            ends.clear();
            let mut e = 0;
            for l in lens {
                e += *l as usize;
                ends.push(e);
            }
            // three far apart corners give the plane that depth and light are read from
            let a = &pts[..first];
            let (mut i1, mut i2, mut best) = (0, 0, 0.0);
            for i in 1..first {
                let q = hyp(a[i][0] - a[0][0], a[i][1] - a[0][1]);
                if q > best {
                    best = q;
                    i1 = i;
                }
            }
            best = 0.0;
            for i in 1..first {
                let q = ((a[i1][0] - a[0][0]) * (a[i][1] - a[0][1])
                    - (a[i1][1] - a[0][1]) * (a[i][0] - a[0][0]))
                    .abs();
                if q > best {
                    best = q;
                    i2 = i;
                }
            }
            if best < 1e-6 {
                continue;
            }
            let [x0, y0] = a[0];
            let (ux, uy, vx, vy) = (a[i1][0] - x0, a[i1][1] - y0, a[i2][0] - x0, a[i2][1] - y0);
            let d = ux * vy - uy * vx;
            let aff = |a: f64, b: f64, c: f64| -> P3 {
                let (p, q) = (b - a, c - a);
                let gx = (p * vy - q * uy) / d;
                let gy = (q * ux - p * vx) / d;
                [gx, gy, a - gx * x0 - gy * y0]
            };
            let v = |i: usize| &world[i * 3..i * 3 + 3];
            let zp = aff(z_of(v(0)), z_of(v(i1)), z_of(v(i2)));
            let na = [0, 1, 2].map(|k| {
                if flat {
                    [0.0; 3]
                } else {
                    aff(normals[k], normals[i1 * 3 + k], normals[i2 * 3 + k])
                }
            });
            let ca = if cut_me {
                let c = cut.unwrap();
                aff(
                    dot(v(0), c) - c[3],
                    dot(v(i1), c) - c[3],
                    dot(v(i2), c) - c[3],
                )
            } else {
                [0.0; 3]
            };
            let front = if flat {
                ids.get(part, group, false, false)
            } else {
                -1
            };
            let flat_tone = if flat {
                band(dot(n, light) * if two && facing > 0.0 { -1.0 } else { 1.0 })
            } else {
                0
            };
            let (mut lo, mut hi) = (1e9f64, -1e9f64);
            for p in a {
                lo = lo.min(p[1]);
                hi = hi.max(p[1]);
            }
            let (ya, yb) = (
                (lo - 0.5).ceil().max(oy as f64) as i64,
                (hi - 0.5).floor().min((oy + h as i64) as f64 - 1.0) as i64,
            );
            for y in ya..=yb {
                let yc = y as f64 + 0.5;
                xs.clear();
                let mut s = 0;
                for &e in &ends {
                    let mut j = e - 1;
                    for i in s..e {
                        let (a, b) = (pts[j], pts[i]);
                        if (a[1] <= yc) != (b[1] <= yc) {
                            xs.push(a[0] + (yc - a[1]) / (b[1] - a[1]) * (b[0] - a[0]));
                        }
                        j = i;
                    }
                    s = e;
                }
                if xs.len() > 2 {
                    xs.sort_by(|a, b| a.total_cmp(b));
                } else if xs.len() == 2 && xs[0] > xs[1] {
                    xs.swap(0, 1);
                }
                for pair in xs.chunks_exact(2) {
                    let xa = (pair[0] - 0.5).ceil().max(ox as f64) as i64;
                    let xb =
                        ((pair[1] - 0.5).ceil() - 1.0).min((ox + w as i64) as f64 - 1.0) as i64;
                    if xb < xa {
                        continue;
                    }
                    let (row, x0, x1) = (
                        (y - oy) as usize * w,
                        (xa - ox) as usize,
                        (xb - ox) as usize,
                    );
                    let zs = &mut c.z[row + x0..=row + x1];
                    let ls = &mut c.lab[row + x0..=row + x1];
                    let ts = &mut c.tone[row + x0..=row + x1];
                    for (i, ((zo, lo), to)) in zs.iter_mut().zip(ls).zip(ts).enumerate() {
                        let xc = (xa + i as i64) as f64 + 0.5;
                        let z = zp[0] * xc + zp[1] * yc + zp[2];
                        if z < *zo as f64 - eps {
                            continue;
                        }
                        if cut_me && ca[0] * xc + ca[1] * yc + ca[2] > 0.0 {
                            continue;
                        }
                        let (mut t, mut id) = (flat_tone, front);
                        if !flat {
                            let at = |k: usize| na[k][0] * xc + na[k][1] * yc + na[k][2];
                            let (nx, ny, nz) = (at(0), at(1), at(2));
                            let bk = nx * view[0] + ny * view[1] + nz * view[2] > 0.0;
                            if bk && !two && !cut_me {
                                continue;
                            }
                            let l = (nx * light[0] + ny * light[1] + nz * light[2])
                                / or1((nx * nx + ny * ny + nz * nz).sqrt());
                            if bk && !two {
                                id = ids.get(part, 0, false, true);
                                t = 0;
                            } else {
                                id = ids.get(part, group, bk, false);
                                t = band(if bk { -l } else { l });
                            }
                        } else if facing > 1e-7 && !two {
                            id = ids.get(part, 0, false, true);
                            t = 0;
                        } else if two && facing > 0.0 {
                            id = ids.get(part, group, true, false);
                        }
                        *zo = z as f32;
                        *lo = id;
                        *to = t;
                    }
                }
            }
        }
    }
    c.info = ids.info;
    c.input = input;
    c.out.clear();
    for i in &c.info {
        c.out.extend([
            i.part as f64,
            i.group as f64,
            i.back as u8 as f64,
            i.sec as u8 as f64,
        ]);
    }
    c.info.len()
}

fn angle(p: P2, q: P2, r: P2) -> f64 {
    let (u, v) = ([q[0] - p[0], q[1] - p[1]], [r[0] - q[0], r[1] - q[1]]);
    ((u[0] * v[0] + u[1] * v[1]) / or1(hyp(u[0], u[1]) * hyp(v[0], v[1])))
        .min(1.0)
        .max(-1.0)
        .acos()
        / RAD
}
/// Drop points that don't bend the line by more than tol. Corners stay.
fn simplify(p: &[P3], tol: f64) -> Vec<P3> {
    let n = p.len();
    let mut fix = vec![0];
    for i in 1..n.max(1) - 1 {
        if p[i][2] != 0.0 {
            fix.push(i);
        }
    }
    fix.push(n - 1);
    let mut keep = vec![false; n];
    for &i in &fix {
        keep[i] = true;
    }
    let mut st: Vec<(usize, usize)> = fix.windows(2).map(|w| (w[0], w[1])).collect();
    while let Some((i, j)) = st.pop() {
        let [ax, ay, _] = p[i];
        let (dx, dy) = (p[j][0] - ax, p[j][1] - ay);
        let l = hyp(dx, dy);
        let (mut b, mut k) = (tol, 0);
        for q in i + 1..j {
            let (x, y) = (p[q][0] - ax, p[q][1] - ay);
            let e = if l < 1e-6 {
                hyp(x, y)
            } else {
                (x * dy - y * dx).abs() / l
            };
            if e > b {
                b = e;
                k = q;
            }
        }
        if k > 0 {
            keep[k] = true;
            st.push((i, k));
            st.push((k, j));
        }
    }
    p.iter().zip(&keep).filter(|x| *x.1).map(|x| *x.0).collect()
}
/// Turn pixel stairs into the line they stand for. Sharp corners stay sharp.
fn smooth_chain(p: &[P2], closed: bool) -> Vec<P3> {
    let n = p.len() as i64;
    if n < 5 {
        return p.iter().map(|q| [q[0], q[1], 0.0]).collect();
    }
    let ix = |i: i64| {
        if closed {
            ((i % n + n) % n) as usize
        } else {
            i.clamp(0, n - 1) as usize
        }
    };
    // a corner turns as much over a short stretch as over a long one; a curve turns half as much
    let soft: Vec<P2> = (0..n)
        .map(|i| {
            if !closed && (i < 2 || i > n - 3) {
                return p[i as usize];
            }
            let mut s = [0.0, 0.0];
            for (k, w) in [(-2, 1.0), (-1, 2.0), (0, 3.0), (1, 2.0), (2, 1.0)] {
                let q = p[ix(i + k)];
                s[0] += q[0] * w / 9.0;
                s[1] += q[1] * w / 9.0;
            }
            s
        })
        .collect();
    let mut turn = vec![0f32; n as usize];
    for i in 0..n {
        if !closed && (i < 4 || i > n - 5) {
            continue;
        }
        let q = soft[i as usize];
        let big = angle(soft[ix(i - 14)], q, soft[ix(i + 14)]);
        if big <= 26.0 {
            continue;
        }
        let small = angle(soft[ix(i - 7)], q, soft[ix(i + 7)]);
        if small > 0.74 * big {
            turn[i as usize] = small as f32;
        }
    }
    let mut corner = vec![false; n as usize];
    for i in 0..n {
        let t = turn[i as usize];
        if t == 0.0 {
            continue;
        }
        corner[i as usize] = (-9..=9).all(|k| {
            let j = if closed { (i + k + n) % n } else { i + k };
            !(j >= 0 && j < n && (turn[j as usize] > t || (turn[j as usize] == t && j < i)))
        });
    }
    (0..n)
        .map(|i| {
            let mut r = 6;
            for k in 0..=6 {
                if (closed || i - k >= 0) && corner[((i - k + n) % n) as usize]
                    || (closed || i + k < n) && corner[((i + k) % n) as usize]
                {
                    r = k;
                    break;
                }
            }
            if !closed {
                r = r.min(i).min(n - 1 - i);
            }
            let q = p[i as usize];
            if r == 0 {
                return [q[0], q[1], corner[i as usize] as u8 as f64];
            }
            let (mut x, mut y, mut w) = (0.0, 0.0, 0.0);
            for k in -r..=r {
                let g = (r + 1 - k.abs()) as f64;
                let q = p[ix(i + k)];
                x += q[0] * g;
                y += q[1] * g;
                w += g;
            }
            [x / w, y / w, 0.0]
        })
        .collect()
}

struct Loop {
    pts: Vec<P2>,
    a: f64,
    b: [f64; 4],
}
fn within(x: f64, y: f64, p: &[P2]) -> bool {
    let mut c = false;
    let mut j = p.len() - 1;
    for i in 0..p.len() {
        if (p[i][1] > y) != (p[j][1] > y)
            && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]
        {
            c = !c;
        }
        j = i;
    }
    c
}
/// Outlines of every area of one color (dark = 0), or of one shade within a color (dark = 1).
/// Output per area: key, area, number of points, then x, y each. Returns how many areas.
#[no_mangle]
pub extern "C" fn regions(dark: i32) -> usize {
    let c = core();
    let (w, h) = (c.w as i32, c.h as i32);
    let of: Vec<[i32; 3]> = c
        .info
        .iter()
        .enumerate()
        .map(|(i, q)| {
            let k = if c.flags[q.part as usize] & GROUPS != 0 {
                GROUP_KEY + i as i32
            } else {
                q.part * 4 + q.back as i32 + if q.sec { 2 } else { 0 }
            };
            if dark == 0 {
                [k; 3]
            } else if q.sec || c.flags[q.part as usize] & (SHADOW | PLAIN) != 0 {
                [-1; 3]
            } else {
                [-1, k * 4 + 1, k * 4 + 2]
            }
        })
        .collect();
    let key: Vec<i32> = c
        .lab
        .iter()
        .zip(&c.tone)
        .map(|(&l, &t)| {
            if l < 0 {
                -1
            } else {
                of[l as usize][t as usize]
            }
        })
        .collect();
    let kat = |x: i32, y: i32| {
        if x < 0 || y < 0 || x >= w || y >= h {
            -1
        } else {
            key[(y * w + x) as usize]
        }
    };
    let mut seen = vec![0u8; key.len()];
    let mut order: Vec<i32> = Vec::new();
    let mut found: HashMap<i32, (Vec<Loop>, Vec<Loop>)> = HashMap::new();
    for y in 0..h {
        for x in 0..w {
            let o = (y * w + x) as usize;
            let k = key[o];
            if k < 0 || (y > 0 && y < h - 1 && key[o - w as usize] == k && key[o + w as usize] == k)
            {
                continue;
            }
            for start in [0usize, 2] {
                // top edges start outlines, bottom edges start holes
                if seen[o] & (1 << start) != 0
                    || kat(x, if start == 2 { y + 1 } else { y - 1 }) == k
                {
                    continue;
                }
                let mut d = start;
                let s = if start == 2 { 1 } else { 0 };
                let (mut cx, mut cy) = (x + s, y + s);
                let (sx, sy) = (cx, cy);
                let mut pts: Vec<P2> = Vec::new();
                loop {
                    let px = if d == 0 || d == 3 { cx } else { cx - 1 };
                    let py = if d < 2 { cy } else { cy - 1 };
                    seen[(py * w + px) as usize] |= 1 << d;
                    pts.push([cx as f64 + c.at[0], cy as f64 + c.at[1]]);
                    cx += DX[d];
                    cy += DY[d];
                    let (r, l) = match d {
                        0 => (kat(cx, cy), kat(cx, cy - 1)),
                        1 => (kat(cx - 1, cy), kat(cx, cy)),
                        2 => (kat(cx - 1, cy - 1), kat(cx - 1, cy)),
                        _ => (kat(cx, cy - 1), kat(cx - 1, cy - 1)),
                    };
                    if r != k {
                        d = (d + 1) % 4;
                    } else if l == k {
                        d = (d + 3) % 4;
                    }
                    if cx == sx && cy == sy && d == start {
                        break;
                    }
                }
                let (mut a, mut b) = (0.0, [1e9, 1e9, -1e9, -1e9]);
                for (i, p) in pts.iter().enumerate() {
                    let q = pts[(i + 1) % pts.len()];
                    a += p[0] * q[1] - q[0] * p[1];
                    b = [
                        f64::min(b[0], p[0]),
                        f64::min(b[1], p[1]),
                        f64::max(b[2], p[0]),
                        f64::max(b[3], p[1]),
                    ];
                }
                a /= 2.0;
                if a.abs() < 40.0 {
                    continue;
                }
                let e = found.entry(k).or_insert_with(|| {
                    order.push(k);
                    (Vec::new(), Vec::new())
                });
                if a > 0.0 { &mut e.0 } else { &mut e.1 }.push(Loop { pts, a: a.abs(), b });
            }
        }
    }
    let shape = |l: &Loop| simplify(&smooth_chain(&l.pts, true), 0.45);
    c.out.clear();
    let mut count = 0;
    for k in order {
        let (mut outer, holes) = found.remove(&k).unwrap();
        outer.sort_by(|p, q| p.a.total_cmp(&q.a));
        let mut rings: Vec<Vec<P3>> = outer.iter().map(shape).collect();
        for hole in &holes {
            // a hairline slit joins each hole to the outside, because Excalidraw has no holes
            let p = hole.pts[0];
            let Some(o) = outer.iter().position(|o| {
                o.a > hole.a
                    && hole.b[0] >= o.b[0]
                    && hole.b[2] <= o.b[2]
                    && hole.b[1] >= o.b[1]
                    && hole.b[3] <= o.b[3]
                    && within(p[0] + 0.01, p[1] + 0.01, &o.pts)
            }) else {
                continue;
            };
            let hr = shape(hole);
            let ring = &rings[o];
            let (mut e, mut i, mut j) = (1e9, 0, 0);
            for (a, p) in ring.iter().enumerate() {
                for (b, q) in hr.iter().enumerate() {
                    let d = hyp(p[0] - q[0], p[1] - q[1]);
                    if d < e {
                        (e, i, j) = (d, a, b);
                    }
                }
            }
            rings[o] = [&ring[..=i], &hr[j..], &hr[..=j], &ring[i..]].concat();
        }
        for (o, ring) in outer.iter().zip(&rings) {
            count += 1;
            c.out.extend([k as f64, o.a, ring.len() as f64]);
            for p in ring {
                c.out.extend([p[0], p[1]]);
            }
        }
    }
    count
}

struct Chain {
    p: Vec<[i32; 2]>,
    k: u8,
    part: i32,
}
struct Cracks {
    w: i32,
    h: i32,
    he: Vec<u8>,
    ve: Vec<u8>,
    ho: Vec<i32>,
    vo: Vec<i32>,
    used: [Vec<bool>; 2],
}
impl Cracks {
    fn at(&self, x: i32, y: i32, d: usize) -> Option<usize> {
        let w = self.w;
        match d {
            0 if x < w => Some((y * w + x) as usize),
            2 if x > 0 => Some((y * w + x - 1) as usize),
            1 if y < self.h => Some((y * (w + 1) + x) as usize),
            3 if y > 0 => Some(((y - 1) * (w + 1) + x) as usize),
            _ => None,
        }
    }
    fn e(&self, x: i32, y: i32, d: usize) -> u8 {
        self.at(x, y, d)
            .map_or(0, |i| if d % 2 == 1 { self.ve[i] } else { self.he[i] })
    }
    fn degree(&self, x: i32, y: i32) -> i32 {
        let (mut n, mut k, mut same) = (0, 0, true);
        for d in 0..4 {
            let v = self.e(x, y, d);
            if v != 0 {
                if k != 0 && v != k {
                    same = false;
                }
                k = v;
                n += 1;
            }
        }
        if same {
            n
        } else {
            9
        }
    }
    fn walk(&mut self, mut x: i32, mut y: i32, mut d: usize, info: &[Info]) -> Chain {
        let k = self.e(x, y, d);
        let (sx, sy) = (x, y);
        let mut p = vec![[x, y]];
        let mut owner: Vec<(i32, u32)> = Vec::new();
        loop {
            let i = self.at(x, y, d).unwrap();
            self.used[d % 2][i] = true;
            let w = if d % 2 == 1 { self.vo[i] } else { self.ho[i] };
            match owner.iter_mut().find(|o| o.0 == w) {
                Some(o) => o.1 += 1,
                None => owner.push((w, 1)),
            }
            x += DX[d];
            y += DY[d];
            p.push([x, y]);
            if self.degree(x, y) != 2 || (x == sx && y == sy) {
                break;
            }
            let mut next = None;
            for e in 0..4 {
                if e != (d + 2) % 4 && self.e(x, y, e) != 0 {
                    next = Some(e);
                }
            }
            match next {
                Some(e) if !self.used[e % 2][self.at(x, y, e).unwrap()] => d = e,
                _ => break,
            }
        }
        let mut best = owner[0];
        for o in &owner {
            if o.1 > best.1 {
                best = *o;
            }
        }
        Chain {
            p,
            k,
            part: if best.0 < 0 {
                -1
            } else {
                info[best.0 as usize].part
            },
        }
    }
}
/// An outline with nothing behind it. It is written out as an outline (2), but its pieces always join.
const RIM: u8 = 3;
/// Every line a person would ink: outlines, folds, and where parts meet.
/// s: samples per pixel. They are kept for `strokes`, which hands them over. Returns how many lines.
#[no_mangle]
pub extern "C" fn edges(s: f64) -> usize {
    let c = core();
    let (w, h) = (c.w as i32, c.h as i32);
    let (z, lab, info) = (&c.z, &c.lab, &c.info);
    let jump = c.span * 0.012;
    let shadow = |l: i32| l < 0 || c.flags[info[l as usize].part as usize] & SHADOW != 0;
    let dz = |a: usize, b: usize| (z[a] as f64 - z[b] as f64).abs();
    let kind = |o: usize, p: usize, step: usize| -> u8 {
        let (a, b) = (lab[o], lab[p]);
        if a == b {
            if shadow(a) {
                return 0;
            }
            let e = dz(o, p);
            if e < jump {
                return 0;
            }
            if lab[o - step] != a || p + step >= lab.len() || lab[p + step] != a {
                return 0;
            } // a sliver one pixel wide is a surface seen edge on, not a fold
            let (l, r) = (dz(o, o - step), dz(p, p + step));
            return if e > 3.0 * l.max(r) + jump { 2 } else { 0 };
        }
        let (f, g) = (shadow(a), shadow(b));
        if f && g {
            return 0;
        }
        if f || g {
            return RIM;
        }
        let (p1, p2) = (info[a as usize], info[b as usize]);
        if p1.part != p2.part || p1.back != p2.back || dz(o, p) > jump * 2.0 {
            2
        } else {
            1
        }
    };
    let own = |o: usize, p: usize| {
        let (a, b) = (lab[o], lab[p]);
        if a < 0 || (b >= 0 && z[p] > z[o]) {
            b
        } else {
            a
        }
    };
    let (hn, vn) = ((w * (h + 1)) as usize, ((w + 1) * h) as usize);
    let mut g = Cracks {
        w,
        h,
        he: vec![0; hn],
        ve: vec![0; vn],
        ho: vec![-1; hn],
        vo: vec![-1; vn],
        used: [vec![false; hn], vec![false; vn]],
    };
    let mut spots: Vec<[i32; 2]> = Vec::new();
    for y in 1..h - 1 {
        for x in 1..w - 1 {
            let o = (y * w + x) as usize;
            let (r, d) = (o + 1, o + w as usize);
            if lab[o] >= 0 || lab[r] >= 0 {
                let k = kind(o, r, 1);
                if k != 0 {
                    let i = (y * (w + 1) + x + 1) as usize;
                    g.ve[i] = k;
                    g.vo[i] = own(o, r);
                }
            }
            if lab[o] >= 0 || lab[d] >= 0 {
                let k = kind(o, d, w as usize);
                if k != 0 {
                    let i = ((y + 1) * w + x) as usize;
                    g.he[i] = k;
                    g.ho[i] = own(o, d);
                }
            }
        }
    }
    for y in 1..h {
        for x in 1..w {
            if g.he[(y * w + x) as usize]
                | g.he[(y * w + x - 1) as usize]
                | g.ve[(y * (w + 1) + x) as usize]
                | g.ve[((y - 1) * (w + 1) + x) as usize]
                != 0
            {
                spots.push([x, y]);
            }
        }
    }
    // chains run between junctions, then closed loops
    let mut chains: Vec<Chain> = Vec::new();
    for loops in [false, true] {
        for &[x, y] in &spots {
            if !loops {
                let n = g.degree(x, y);
                if n == 0 || n == 2 {
                    continue;
                }
            }
            for d in 0..if loops { 2 } else { 4 } {
                if let Some(i) = g.at(x, y, d) {
                    if g.e(x, y, d) != 0 && !g.used[d % 2][i] {
                        let c = g.walk(x, y, d, info);
                        chains.push(c);
                    }
                }
            }
        }
    }
    // join chains that run straight on through a junction, so one edge is one stroke
    let mut ends: HashMap<[i32; 2], Vec<(usize, usize, P2, usize)>> = HashMap::new();
    for (i, c) in chains.iter().enumerate() {
        let (p, n) = (&c.p, c.p.len());
        if p[0] == p[n - 1] {
            continue;
        }
        for e in 0..2 {
            let k = (n - 1).min(10);
            let (a, b) = if e == 1 {
                (p[n - 1], p[n - 1 - k])
            } else {
                (p[0], p[k])
            };
            let (x, y) = ((a[0] - b[0]) as f64, (a[1] - b[1]) as f64);
            let l = or1(hyp(x, y));
            ends.entry(a).or_default().push((i, e, [x / l, y / l], n));
        }
    }
    let mut link: Vec<[Option<(usize, usize)>; 2]> = vec![[None; 2]; chains.len()];
    for list in ends.values() {
        let mut pairs = Vec::new();
        for (i, a) in list.iter().enumerate() {
            for (j, b) in list.iter().enumerate().skip(i + 1) {
                if a.0 != b.0 {
                    let (m, n) = (&chains[a.0], &chains[b.0]);
                    let q = -(a.2[0] * b.2[0] + a.2[1] * b.2[1]);
                    if m.k == RIM && n.k == RIM && m.part == n.part {
                        pairs.push((q + 2.0, i, j));
                    } else if m.k.min(2) == n.k.min(2) && a.3.min(b.3) > 5 && q > 0.88 {
                        pairs.push((q, i, j));
                    }
                }
            }
        }
        pairs.sort_by(|a, b| b.0.total_cmp(&a.0));
        let mut done = vec![false; list.len()];
        for (_, i, j) in pairs {
            if !done[i] && !done[j] {
                done[i] = true;
                done[j] = true;
                let (a, b) = (&list[i], &list[j]);
                link[a.0][a.1] = Some((b.0, b.1));
                link[b.0][b.1] = Some((a.0, a.1));
            }
        }
    }
    let mut taken = vec![false; chains.len()];
    let mut lines = Vec::new();
    for pass in 0..2 {
        for i in 0..chains.len() {
            let (l0, l1) = (link[i][0].is_some(), link[i][1].is_some());
            if taken[i] || (pass == 0 && l0 && l1) {
                continue;
            }
            let (mut cur, mut end) = (i, if l0 && !l1 { 0 } else { 1 });
            let mut p: Vec<P2> = Vec::new();
            loop {
                taken[cur] = true;
                let skip = if p.is_empty() { 0 } else { 1 };
                let f = |q: &[i32; 2]| [q[0] as f64 + c.at[0], q[1] as f64 + c.at[1]];
                if end == 1 {
                    p.extend(chains[cur].p.iter().skip(skip).map(f));
                } else {
                    p.extend(chains[cur].p.iter().rev().skip(skip).map(f));
                }
                match link[cur][end] {
                    Some((n, e)) if !taken[n] => {
                        cur = n;
                        end = 1 - e;
                    }
                    _ => break,
                }
            }
            let k = chains[i].k.min(2);
            if p.len() <= if k == 1 { 12 } else { 9 } {
                continue;
            }
            let q = if p[0] == p[p.len() - 1] {
                let mut q = smooth_chain(&p[..p.len() - 1], true);
                q.push(q[0]);
                q
            } else {
                smooth_chain(&p, false)
            };
            let q = simplify(&q, 0.1);
            lines.push(Line {
                k,
                part: chains[i].part,
                p: q,
            });
        }
    }
    c.lines = strokes::tidy(lines, s);
    c.lines.len()
}

/// The spot of a part that is farthest from its visible edges. side: 0 none, 1 left, 2 right. Returns its pixel, or -1.
#[no_mangle]
pub extern "C" fn spot(part: i32, side: i32, s: f64) -> i32 {
    let c = core();
    let (w, h) = (c.w, c.h);
    if c.boxes.is_empty() {
        // where each part shows, found once for all labels of a view
        c.boxes = vec![[usize::MAX, usize::MAX, 0, 0]; c.flags.len()];
        for y in 0..h {
            for (x, &l) in c.lab[y * w..(y + 1) * w].iter().enumerate() {
                if l >= 0 {
                    let b = &mut c.boxes[c.info[l as usize].part as usize];
                    b[0] = b[0].min(x);
                    b[1] = b[1].min(y);
                    b[2] = b[2].max(x);
                    b[3] = b[3].max(y);
                }
            }
        }
    }
    let [x0, y0, x1, y1] = c.boxes[part as usize];
    let (x0, y0, x1, y1) = (x0.max(1), y0.max(1), x1.min(w - 2), y1.min(h - 2));
    if x0 > x1 || y0 > y1 {
        return -1;
    }
    let mine: Vec<bool> = c.info.iter().map(|q| q.part == part).collect();
    let bw = x1 - x0 + 3; // the box and an empty border
    let at = |x: usize, y: usize| (y + 1 - y0) * bw + x + 1 - x0;
    let mut d = vec![0u16; bw * (y1 - y0 + 3)];
    for y in y0..=y1 {
        for x in x0..=x1 {
            let l = c.lab[y * w + x];
            if l >= 0 && mine[l as usize] {
                let o = at(x, y);
                d[o] = d[o - 1]
                    .min(d[o - bw])
                    .min(d[o - bw - 1])
                    .min(d[o - bw + 1])
                    + 1;
            }
        }
    }
    let (mut best, mut b) = (0.0, -1);
    for y in (y0..=y1).rev() {
        for x in (x0..=x1).rev() {
            let o = at(x, y);
            if d[o] == 0 {
                continue;
            }
            d[o] = d[o]
                .min(d[o + 1] + 1)
                .min(d[o + bw] + 1)
                .min(d[o + bw + 1] + 1)
                .min(d[o + bw - 1] + 1);
            let e = d[o] as f64;
            let v = e + if side != 0 {
                e.min(14.0 * s) / 14.0 / s * (if side == 1 { w - x } else { x }) as f64 * 0.12
            } else {
                0.0
            };
            if v > best {
                best = v;
                b = (y * w + x) as i32;
            }
        }
    }
    b
}
