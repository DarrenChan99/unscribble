// A lesson file to a list of scenes: the story, then each follow-up, quiz and practice question as its own small scene, then the one-page summary.
import { Scene } from './stage.mjs';
import { pieces } from './pieces.mjs';
import { explain } from './explain.mjs';
/** Ready-made lessons that need only words. */
const KINDS = { pieces, explain };
export const expand = l => {
  if (l.kind && !KINDS[l.kind]) throw Error(`No lesson kind "${l.kind}". There is: ${Object.keys(KINDS)}`);
  return l.kind ? KINDS[l.kind](l) : l;
};
const small = (kind, title) => (item, i, all) => ({
  name: `${kind}-${i + 1}`,
  kind,
  title: `${title} ${i + 1} of ${all.length}`,
  build(s) {
    const { vars, show, reveal, stage, ...q } = item,
      then = stage?.(s);
    if (!stage) {
      s.vars(vars || {});
      s.part('figure', show);
      s.draw('figure', { dur: 0.9 });
    }
    s.ask({ id: 'q', kind: q.options ? 'pick' : 'number', ...q, reveals: !!(reveal || then) });
    if (then) {
      then();
      s.rest();
    } else if (reveal) {
      s.part('answer', reveal);
      s.draw('answer', { dur: 1.1 });
      s.rest();
    } else if (kind === 'check') s.wait(0.3); // so an open last question isn't the end yet
  },
});
const score = lesson => ({
  name: 'score',
  kind: 'score',
  title: 'Your score',
  build(s) {
    s.part('tally', (k, v) => {
      const S = v.score || lesson.quiz.map(() => undefined),
        right = S.filter(x => x === true).length,
        x0 = 480 - (S.length - 1) * 55;
      k.text(480, 90, S.includes(undefined) ? 'Quiz not finished yet' : `${right} of ${S.length} on the first try`, {
        size: 34,
        align: 'center',
      });
      S.forEach((ok, i) => {
        const x = x0 + i * 110,
          y = 250;
        k.circle(
          x,
          y,
          40,
          ok === undefined
            ? { fill: 'transparent', stroke: k.c.mute }
            : { fill: k.pen[ok ? 'green' : 'red'][1], stroke: k.pen[ok ? 'green' : 'red'][0], hatch: true },
        );
        if (ok === true)
          k.line(
            [
              [x - 17, y + 2],
              [x - 4, y + 16],
              [x + 20, y - 16],
            ],
            { strokeWidth: 5, strokeColor: k.pen.green[0] },
          );
        if (ok === false)
          for (const m of [1, -1])
            k.line(
              [
                [x - 14, y - 14 * m],
                [x + 14, y + 14 * m],
              ],
              { strokeWidth: 5, strokeColor: k.pen.red[0] },
            );
        k.text(x, y + 52, `${i + 1}`, { align: 'center', color: k.c.mute });
      });
    });
    s.say(v => {
      const S = v.score || [];
      if (!S.length || S.includes(undefined)) return 'Step back to finish the quiz, or go on to practice.';
      const miss = S.flatMap((ok, i) => (ok ? [] : [i + 1]));
      return miss.length
        ? `Look at question${miss.length > 1 ? 's' : ''} ${miss.join(', ')} again tomorrow. A second try on another day helps most.`
        : 'All right on the first try. Practice gets harder from here.';
    });
    s.draw('tally', { dur: 1 });
    s.rest();
  },
});
const page = lesson => ({
  name: 'summary',
  title: 'On one page',
  build(s) {
    const at = lesson.summaryView || [480, 270, 960];
    s.part('page', lesson.summary);
    s.camera(...at, { dur: 0 });
    s.say(lesson.last || lesson.keep || 'The whole idea on one page.');
    s.draw('page', { dur: 4 });
    s.rest();
  },
});
/** 'The number is an [area|length: Length changes when you slide.]' to words and blanks. The first choice is the right one. */
export const blanks = text =>
  text.split(/\[([^\]]+)\]/).map((t, i) =>
    i % 2
      ? {
          options: t.split('|').map((o, n) => {
            const [, w, why] = o.match(/^(.*?)(?::\s+(.*))?$/s);
            return { t: w.trim(), why, ok: !n };
          }),
        }
      : { t },
  );
/** The learner finishes the lesson's own sentence. The names of the scenes are on the board to jog the memory. */
const recap = l => ({
  name: 'recap',
  kind: 'recap',
  title: 'Say it yourself',
  build(s) {
    const names = l.scenes.map(d => d.title),
      rows = Math.max(1, Math.ceil(names.length / 2)),
      next = l.next || [];
    s.part('path', k => {
      k.text(480, 40, 'What you saw', { size: 30, align: 'center', color: k.c.mute });
      names.forEach((t, i) => {
        const x = 130 + Math.floor(i / rows) * 400,
          y = 112 + (i % rows) * 62;
        k.circle(x, y + 17, 19, { fill: k.pen.violet[1], stroke: k.pen.violet[0] });
        k.text(x, y + 2, String(i + 1), { size: 24, align: 'center' });
        k.text(x + 38, y, t, { size: 28 });
      });
    });
    s.draw('path', { dur: 1.2 });
    s.ask({ id: 'q', kind: 'fill', ask: l.recapAsk || 'Finish the sentence.', blanks: blanks(l.recap) });
    if (next.length) {
      s.part('next', k =>
        next.forEach((t, i) => k.text(480, 390 + i * 44, t, { size: 26, align: 'center', color: k.pen.violet[0] })),
      );
      s.say(next.length > 1 ? 'Two things to try next.' : 'Something to try next.');
      s.draw('next', { dur: 1 });
      s.rest();
    }
  },
});
export const plan = l => [
  ...l.scenes,
  ...(l.check || []).map((q, i, all) => ({
    ...small('check', 'Quick check')(q, i, all),
    ...(all.length < 2 ? { title: 'Quick check' } : {}),
  })),
  ...(l.followups || []).map(small('followup', 'What if')),
  ...(l.quiz || []).map(small('quiz', 'Quiz')),
  ...(l.quiz ? [score(l)] : []),
  ...(l.practice || []).map(small('practice', 'Practice')),
  ...(l.recap ? [recap(l)] : []),
  ...(l.summary ? [page(l)] : []),
];
export const scenesOf = lesson => mix(plan(lesson).map(d => new Scene(d)));

const plain = t => String(t).replace(/\\[a-z]+|[$*{}\\]/g, '');
export const hash = s => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h ^= h >>> 13;
  return Math.imul(h, 1540483477) >>> 0;
};
/** Choices that name something in the picture, and yes or no, keep their order. */
const fixed = o => o.every(x => /^([A-H]([,.)]|$)|(yes|no)[.,]?$)/i.test(x.t.trim()));
/** An order for the choices that is the same every time, and never puts the right one in the same place three times running. A pick still counts from the lesson's own order. */
function mix(scenes) {
  const put = [];
  for (const s of scenes)
    for (const q of s.asks)
      for (const [n, b] of (q.blanks || (q.options ? [q] : [])).entries()) {
        if (!b.options) continue;
        const ids = b.options.map((_, i) => i),
          ok = b.options.findIndex(o => o.ok);
        b.order = fixed(b.options)
          ? ids
          : ids.sort((x, y) => hash(q.ask + n + b.options[x].t) - hash(q.ask + n + b.options[y].t));
        if (ok < 0) continue;
        let at = b.order.indexOf(ok);
        if (!fixed(b.options) && at === put.at(-1) && at === put.at(-2)) {
          const to = (at + 1) % ids.length;
          [b.order[at], b.order[to]] = [b.order[to], b.order[at]];
          at = to;
        }
        put.push(at);
      }
  return scenes;
}
const HEDGE =
  /\b(about|almost|roughly|usually|mostly|often|sometimes|always|never|only|exactly|still|because|unless|both|depends|can’t|might|may)\b/i;
/** Ways to guess an answer without knowing it, and steps a learner can't use. One line each. */
export function fair(lesson, scenes) {
  const out = [],
    all = scenes.flatMap(s => s.asks.filter(q => q.options).map(q => ({ s, q }))),
    long = { longest: 0, shortest: 0 },
    at = {};
  let n = 0;
  for (const { s, q } of all) {
    const say = t => out.push(`${s.name}, "${plain(q.ask)}": ${t}`),
      T = q.options.map(o => plain(o.t)),
      ok = q.options.findIndex(o => o.ok),
      rest = T.filter((_, i) => i !== ok);
    if (new Set(T).size < T.length) say('two choices are the same.');
    if (q.options.filter(o => o.ok).length !== 1) {
      say('mark exactly one choice ok: true.');
      continue;
    }
    n++;
    const L = T[ok].length,
      max = Math.max(...rest.map(t => t.length)),
      min = Math.min(...rest.map(t => t.length));
    if (L > max) long.longest++;
    if (L < min) long.shortest++;
    const p = q.order.indexOf(ok);
    at[p] = (at[p] || 0) + 1;
    if (L > 12 && L > max + 2)
      say(`the right choice is the longest (${L} letters, next ${max}). Make a wrong one as long.`);
    if (T.length > 2)
      for (const [what, re] of [
        ['with a number', /\d/],
        ['with a word like only, still or about', HEDGE],
      ]) {
        const has = rest.filter(t => re.test(t)).length;
        if (re.test(T[ok]) && !has) say(`only the right choice is one ${what}.`);
        if (!re.test(T[ok]) && has === rest.length) say(`every wrong choice is one ${what}, the right one isn’t.`);
      }
    if (!q.predict) {
      const W = q.options.filter(o => !o.ok).map(o => o.why || '');
      if (W.some(w => w.split(/\s+/).length < 4) || new Set(W).size < W.length)
        say('give each wrong choice its own why: what they were thinking, and where it breaks.');
    }
  }
  if (n > 3) {
    for (const k in long)
      if (long[k] > n * 0.5)
        out.push(`The right choice is the ${k} in ${long[k]} of ${n} questions, so it can be guessed.`);
    for (const p in at)
      if (at[p] > n * 0.6)
        out.push(
          `The right choice is number ${+p + 1} in ${at[p]} of ${n} questions. Change the pictures so the letters differ.`,
        );
  }
  if (!all.some(x => x.q.predict))
    out.push(
      lesson.explain
        ? 'Nothing to guess. Give the step that surprises most a guess: { ask, options }.'
        : 'Nothing to predict. Ask with predict: true before the picture moves.',
    );
  for (const s of scenes)
    if (/quiz|practice|check/.test(s.def.kind))
      for (const q of s.asks)
        if (q.kind !== 'rest' && !q.hint && !q.back)
          out.push(`${s.name}: needs a hint, or back: the scene that shows it.`);
  for (const s of scenes)
    for (const q of s.asks)
      if (q.back && !scenes.some(x => x.name === q.back))
        out.push(`${s.name}: back names "${q.back}", but there is no such scene.`);
  for (const s of scenes)
    for (const x of s.steps)
      if (typeof x.text === 'string' && plain(x.text).split(/\s+/).length > 22)
        out.push(`${s.name}: "${plain(x.text).slice(0, 40)}…" is too long for one step. One idea, one line.`);
  out.push(...method(lesson, scenes));
  if (lesson.explain) return out;
  if (!lesson.recap) out.push("No recap. Add recap: 'A sentence with a [right|wrong: why] blank.'");
  else if (!blanks(lesson.recap).some(b => b.options?.length > 1 && b.options.slice(1).every(o => o.why)))
    out.push('The recap needs a blank, and a why for each wrong word: [right|wrong: why].');
  if (!lesson.next?.length) out.push("Nothing to try next. Add next: ['…'].");
  return out;
}
/** The teaching method, as far as a machine can see it: an early question, a picture before its formula, something to do often enough, and a new case at the end. */
function method(lesson, scenes) {
  const out = [],
    story = scenes.filter(s => !s.def.kind),
    FIRST = 25,
    GAP = 45;
  let t = 0,
    last = 0,
    from = story[0]?.name,
    any = false;
  for (const s of story) {
    for (const q of s.asks)
      if (q.kind !== 'rest') {
        const now = t + q.t,
          wait = Math.round(now - last);
        if (!any && now > FIRST)
          out.push(
            `The first question comes after ${Math.round(now)} s. Open with a puzzle and ask for a guess in the first ${FIRST}.`,
          );
        else if (any && wait > GAP)
          out.push(`${wait} s with nothing to do, from ${from} to ${s.name}. Add a guess, or something to drag.`);
        any = true;
        last = now;
        from = s.name;
      }
    t += s.dur;
  }
  if (any && t - last > GAP)
    out.push(
      `${Math.round(t - last)} s with nothing to do after the last question in ${from}. Add a guess, or something to drag.`,
    );
  look: for (const s of story)
    for (const x of s.steps) {
      const els = s
        .frame(x.t1 - 0.01)
        .parts.filter(p => p.alpha > 0.01)
        .flatMap(p => p.els);
      if (els.some(e => !/^(text|math)$/.test(e.type))) break look;
      if (els.some(e => e.type === 'math' && e.tex.includes('='))) {
        out.push(`${s.name}: a formula shows before any picture. Draw the thing first, then put the symbols on it.`);
        break look;
      }
    }
  const ends = scenes.filter(s => /^(check|quiz|practice|followup)$/.test(s.def.kind));
  if (!ends.length && lesson.check !== false)
    out.push(
      lesson.explain
        ? 'No check question at the end. Add check: [{ ask, options, hint, to }], one or two on a new case. If they asked for none: check: false.'
        : 'No question at the end. Add a quiz with a new case.',
    );
  const asked = new Set(story.flatMap(s => s.asks.map(q => plain(q.ask))));
  for (const s of ends)
    for (const q of s.asks)
      if (q.ask && asked.has(plain(q.ask)))
        out.push(`${s.name}: asks the same as the story did. Ask about a new case.`);
  return out;
}
/** What someone typed, as a number: 1/2, −3, 1,000 and 2,5 count. A % or ° counts only if the question has one. Anything else is null. */
export function number(raw, asked = '') {
  let s = String(raw)
    .replace(/[−–]/g, '-')
    .trim()
    .replace(/^([a-z]\s*)?=\s*/i, '')
    .replace(/^([-+])\s+/, '$1')
    .replace(/\s*\/\s*/, '/')
    .replace(/\s*([%°])$/, (all, u) => (asked.includes(u) ? '' : all));
  s = /^[-+]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  const m = s.match(/^([-+]?(?:\d+\.?\d*|\.\d+))(?:\/([-+]?\d+\.?\d*))?$/),
    n = m && m[1] / (m[2] ?? 1);
  return Number.isFinite(n) && m ? n : null;
}
