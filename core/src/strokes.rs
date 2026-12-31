//! Traced lines in, the strokes of a hand out: crumbs are joined, and each line is cut into straight runs and curves with only the points a hand would steer by.
use crate::{angle, core, hyp, or1, simplify, solids::{Cam, V3}, Core, Line, Reader, P2, P3};
use std::collections::HashMap;

fn far(p: &P3, q: &P3) -> f64 { hyp(p[0] - q[0], p[1] - q[1]) }
fn two(p: &P3) -> P2 { [p[0], p[1]] }
fn turned(p: &[P3]) -> Vec<P3> { p.iter().rev().copied().collect() }

/// A line's end that no other line touches: which line, where, and which way it was going.
struct Loose { line: usize, p: P3, d: P2, used: bool }
const CELL: f64 = 2.0;
fn cell(x: f64, y: f64) -> i64 { ((x / CELL + 0.5).floor() * 65536.0 + (y / CELL + 0.5).floor()) as i64 }

/// A surface that folds almost edge on is found in crumbs. Join the ones that follow each other, and drop those left on their own. s: samples per pixel.
pub fn tidy(mut e: Vec<Line>, s: f64) -> Vec<Line> {
    let mut at: HashMap<i64, i32> = HashMap::new();
    for l in &e { for p in [&l.p[0], &l.p[l.p.len() - 1]] { *at.entry(cell(p[0], p[1])).or_default() += 1; } }
    let alone = |p: &P3| { let mut n = 0; for x in [-CELL, 0.0, CELL] { for y in [-CELL, 0.0, CELL] { n += at.get(&cell(p[0] + x, p[1] + y)).unwrap_or(&0); } } n < 2 };
    let mut loose: Vec<Loose> = Vec::new();
    for (i, l) in e.iter().enumerate() {
        let n = l.p.len();
        if l.k != 2 || n < 2 || far(&l.p[0], &l.p[n - 1]) <= 1.0 { continue; }
        for end in [0, n - 1] { if alone(&l.p[end]) {
            let q = if end > 0 { l.p.clone() } else { turned(&l.p) };
            let p = q[n - 1];
            let mut j = n - 2;
            while j > 0 && far(&q[j], &p) < 5.0 * s { j -= 1; }
            let d = or1(far(&q[j], &p));
            loose.push(Loose { line: i, p, d: [(p[0] - q[j][0]) / d, (p[1] - q[j][1]) / d], used: false });
        } }
    }
    if loose.is_empty() { return e; }
    let reach = 9.0 * s;
    loose.sort_by(|a, b| a.p[0].total_cmp(&b.p[0]));
    let mut pairs: Vec<(f64, usize, usize)> = Vec::new();
    for a in 0..loose.len() { for b in a + 1..loose.len() {
        let (u, v) = (&loose[a], &loose[b]);
        if v.p[0] - u.p[0] >= reach { break; }
        let l = far(&u.p, &v.p);
        if u.line == v.line || e[u.line].part != e[v.line].part || l > reach { continue; }
        let along = if l < 2.0 { -(u.d[0] * v.d[0] + u.d[1] * v.d[1]) } else { let w = [(v.p[0] - u.p[0]) / l, (v.p[1] - u.p[1]) / l]; (u.d[0] * w[0] + u.d[1] * w[1]).min(-(v.d[0] * w[0] + v.d[1] * w[1])) };
        if along > 0.55 { pairs.push((l - along * 4.0, a, b)); }
    } }
    pairs.sort_by(|a, b| a.0.total_cmp(&b.0));
    let mut to: Vec<Option<usize>> = vec![None; e.len()];
    fn root(to: &[Option<usize>], mut i: usize) -> usize { while let Some(n) = to[i] { i = n; } i }
    for (_, u, v) in pairs {
        if loose[u].used || loose[v].used { continue; }
        let (a, b) = (root(&to, loose[u].line), root(&to, loose[v].line));
        if a == b { continue; }
        loose[u].used = true; loose[v].used = true;
        let (p, q) = (&e[a].p, &e[b].p);
        let mut line = if far(&p[p.len() - 1], &loose[u].p) < 1e-6 { p.clone() } else { turned(p) };
        line.extend(if far(&q[0], &loose[v].p) < 1e-6 { q.clone() } else { turned(q) });
        e[a].p = line; to[b] = Some(a);
    }
    let mut drop: Vec<bool> = to.iter().map(|t| t.is_some()).collect();
    let mut open: Vec<usize> = Vec::new();
    for l in loose.iter().filter(|l| !l.used) {
        let i = root(&to, l.line);
        if e[i].p.windows(2).map(|w| far(&w[1], &w[0])).sum::<f64>() < 14.0 * s { drop[i] = true; } else if !open.contains(&i) { open.push(i); }
    }
    // a loose fold a few pixels inside its own outline is that outline drawn twice
    let r = 5.0 * s;
    let beside = |p: &P3, l: &Line| l.p.windows(2).any(|w| {
        let (a, x, y) = (w[0], w[1][0] - w[0][0], w[1][1] - w[0][1]);
        let t = (((p[0] - a[0]) * x + (p[1] - a[1]) * y) / or1(x * x + y * y)).min(1.0).max(0.0);
        (p[0] - a[0] - t * x).abs() < r && (p[1] - a[1] - t * y).abs() < r
    });
    for i in open {
        let others: Vec<&Line> = e.iter().enumerate().filter(|(j, o)| *j != i && o.part == e[i].part && o.k == 2 && !drop[*j]).map(|x| x.1).collect();
        let by = e[i].p.iter().filter(|p| others.iter().any(|o| beside(p, o))).count();
        if by as f64 > e[i].p.len() as f64 * 0.8 { drop[i] = true; }
    }
    let mut d = drop.iter();
    e.retain(|_| !d.next().unwrap());
    e
}

/// Keep only the points a hand would steer by. Too many points make a curve shiver, and a short last step shrinks the arrowhead.
fn steer(p: &[P3], step: f64) -> Vec<usize> {
    let n = p.len();
    if n < 3 { return (0..n).collect(); }
    let (mut out, mut turn, mut len) = (vec![0], 0.0, 0.0);
    for i in 1..n - 1 {
        len += far(&p[i], &p[i - 1]);
        turn += angle(two(&p[i - 1]), two(&p[i]), two(&p[i + 1]));
        if turn > 17.0 || len > step && turn > 4.0 { out.push(i); turn = 0.0; len = 0.0; }
    }
    if out.len() < 2 { if turn < 4.0 { return vec![0, n - 1]; } out.push(n / 2); }
    let m = out.len();
    if m > 2 && far(&p[n - 1], &p[out[m - 1]]) < 0.5 * far(&p[out[m - 1]], &p[out[m - 2]]) { out.pop(); }
    out.push(n - 1);
    out
}
/// A smooth curve swings wide where a long step meets a short one. One more point of the line, just before the bend, holds it.
fn settle(at: &[usize], p: &[P3]) -> Vec<P2> {
    let l: Vec<f64> = at.windows(2).map(|w| far(&p[w[1]], &p[w[0]])).collect();
    let step = |i: Option<usize>| i.and_then(|i| l.get(i)).copied().unwrap_or(1e9);
    let mut out = vec![two(&p[0])];
    for (i, &d) in l.iter().enumerate() {
        let (from, to) = (at[i], at[i + 1]);
        let (a, b) = (&p[from], &p[to]);
        if d > 40.0 {
            let near = |want: f64| -> P2 {
                let mut m = from + 1;
                while m + 1 < to && far(&p[m], a) < want { m += 1; }
                if m < to && (far(&p[m], a) - want).abs() < 9.0 { two(&p[m]) } else { [a[0] + (b[0] - a[0]) * want / d, a[1] + (b[1] - a[1]) * want / d] }
            };
            let (was, next) = (step(i.checked_sub(1)), step(Some(i + 1)));
            if d > 2.0 * was { out.push(near((was * 0.6).min(d / 3.0).max(8.0))); }
            if d > 2.0 * next { out.push(near(d - (next * 0.6).min(d / 3.0).max(8.0))); }
        }
        out.push(two(b));
    }
    out
}
/// Cut a line into straight-edged runs and curves. Neighboring straight edges stay one stroke.
fn runs(p: &[P3]) -> Vec<(bool, Vec<P2>)> {
    let end = p.len() - 1;
    let hard: Vec<usize> = (0..=end).filter(|&i| p[i][2] != 0.0 || i == 0 || i == end).collect();
    let mut h = 0;
    let p: Vec<P3> = (0..=end).filter(|&i| { // pixels next to a corner say nothing about direction
        while h + 1 < hard.len() && hard[h + 1] <= i { h += 1; }
        i == hard[h] || (far(&p[i], &p[hard[h]]) > 3.5 && far(&p[i], &p[hard[h + 1]]) > 3.5)
    }).map(|i| p[i]).collect();
    let mut out: Vec<(bool, Vec<P2>)> = Vec::new();
    let mut from = 0;
    for i in 1..p.len().max(2) {
        let last = i + 1 >= p.len();
        if !last && p[i][2] == 0.0 && angle(two(&p[i - 1]), two(&p[i]), two(&p[i + 1])) <= 60.0 { continue; }
        let r = &p[from..=i.min(p.len() - 1)];
        from = i;
        let s = steer(r, 55.0);
        let curved = s.len() > 2;
        let q = if curved { settle(&s, r) } else { s.iter().map(|&i| two(&r[i])).collect() };
        match out.last_mut() { Some((false, l)) if !curved => l.extend(&q[1..]), _ => out.push((curved, q)) }
    }
    out
}

fn put(out: &mut Vec<f64>, lines: &[Line]) { for l in lines { out.extend([l.k as f64, l.part as f64, l.p.len() as f64]); for q in &l.p { out.extend(q); } } }
/// Joins lines given from outside, as `edges` does with its own. Input: per line its kind, part, number of points, then x, y, corner each. Output: the same. Returns how many lines.
#[no_mangle]
pub extern "C" fn join(n: usize, s: f64) -> usize {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    let l = (0..n).map(|_| { let (k, part, m) = (r.n() as u8, r.n() as i32, r.n()); Line { k, part, p: r.s(m * 3).chunks_exact(3).map(|q| [q[0], q[1], q[2]]).collect() } }).collect();
    c.lines = tidy(l, s);
    c.out.clear(); put(&mut c.out, &c.lines);
    c.lines.len()
}
/// The lines `edges` found, as strokes on the page. x, y: the page's corner. Output per line: kind, part, number of strokes, then for each whether it curves, its number of points, and x, y each. Returns how many lines.
#[no_mangle]
pub extern "C" fn strokes(s: f64, x: f64, y: f64) -> usize {
    let c = core();
    c.out.clear();
    for l in &c.lines {
        let p: Vec<P3> = l.p.iter().map(|q| [x + q[0] / s, y + q[1] / s, q[2]]).collect();
        let r = runs(&p);
        c.out.extend([l.k as f64, l.part as f64, r.len() as f64]);
        for (curved, q) in r { c.out.extend([curved as u8 as f64, q.len() as f64]); for v in q { c.out.extend(v); } }
    }
    c.lines.len()
}

/// Is a point, at a pixel, hidden by a solid? z: how near it is, as in the depth buffer.
#[no_mangle]
pub extern "C" fn behind(x: f64, y: f64, z: f64) -> i32 { hidden(core(), x, y, z) as i32 }
fn hidden(c: &Core, x: f64, y: f64, z: f64) -> bool {
    let (x, y, w) = (x.floor(), y.floor(), c.w);
    if !(x >= 1.0 && y >= 1.0 && x < w as f64 - 1.0 && y < c.h as f64 - 1.0) { return false; }
    let i = y as usize * w + x as usize;
    ![i, i + 1, i - 1, i + w, i - w].iter().any(|&k| z >= c.z[k] as f64)
}
/// A line in the world, as strokes on the page, split where it goes behind a solid.
/// Input: the view, scale, place on the page, the buffer's corner on the page, samples per pixel, how much nearer a point counts, then the points.
/// Output per piece: seen, whether it holds the line's end, number of points, then x, y each. Returns how many pieces.
#[no_mangle]
pub extern "C" fn ink(n: usize, split: i32, smooth: i32) -> usize {
    let c = core();
    let mut r = Reader { d: &c.input, i: 0 };
    let (cam, k, x, y, ox, oy, s, slack) = (Cam::read(&mut r), r.f(), r.f(), r.f(), r.f(), r.f(), r.f(), r.f());
    let w: Vec<V3> = r.s(n * 3).chunks_exact(3).map(|q| [q[0], q[1], q[2]]).collect();
    let page = |q: V3| -> P3 { let p = cam.raw(q); [x + p[0] * k, y + p[1] * k, 0.0] };
    let (mut world, mut p) = (vec![w[0]], vec![page(w[0])]);
    for e in w.windows(2) {
        let m = (far(&page(e[1]), &page(e[0])) / 1.5).ceil().max(1.0);
        for i in 1..=m as usize { let q = [0, 1, 2].map(|j| e[0][j] + (e[1][j] - e[0][j]) * i as f64 / m); world.push(q); p.push(page(q)); }
    }
    let mut out = Vec::new();
    let mut count = 0;
    let mut piece = |q: &[P3], seen: bool, end: bool| {
        if q.len() < 2 { return; }
        let t = simplify(q, if smooth != 0 { 0.15 } else { 0.25 });
        let at = if smooth != 0 { steer(&t, 70.0) } else { (0..t.len()).collect() };
        out.extend([seen as u8 as f64, end as u8 as f64, at.len() as f64]);
        for i in at { out.extend(two(&t[i])); }
        count += 1;
    };
    if split == 0 { piece(&p, true, true); } else {
        let see: Vec<bool> = world.iter().zip(&p).map(|(q, p)| !hidden(c, (p[0] - ox) * s, (p[1] - oy) * s, cam.near(*q) + slack)).collect();
        let mut i = 0;
        while i < p.len() {
            let mut j = i;
            while j + 1 < p.len() && see[j + 1] == see[i] { j += 1; }
            let q = &p[i.saturating_sub(1)..=j];
            if q.len() > if see[i] { 2 } else { 3 } { piece(q, see[i], j + 1 == p.len()); }
            i = j + 1;
        }
    }
    c.out = out;
    count
}
