// The panel beside a lesson: ask anything while watching, get follow-up questions. It never talks to a network by itself: the app that opened the page answers.
import { hash } from './lesson.mjs';
const KEEP = 40;
/** A reply is text, then maybe one <question>{json}</question>. Half a question isn't shown while it arrives. */
export function parse(raw) {
  const at = raw.indexOf('<question>'),
    text = (at < 0 ? raw.replace(/<[a-z]*$/, '') : raw.slice(0, at)).trim(),
    end = raw.indexOf('</question>');
  if (at < 0 || end < at) return { text };
  try {
    const q = JSON.parse(raw.slice(at + 10, end)),
      o = q.options;
    if (
      typeof q.ask === 'string' &&
      Array.isArray(o) &&
      o.length >= 2 &&
      o.length <= 4 &&
      o.every(x => typeof x.t === 'string' && typeof x.why === 'string') &&
      o.filter(x => x.ok === true).length === 1
    )
      return { text, q: { ask: q.ask, options: o.map(x => ({ t: x.t, why: x.why, ok: x.ok === true })) } };
  } catch {}
  return { text };
}
export function panel({ $, rich, sketch, title, context, pause, tell }) {
  const id = 'ask:' + title,
    host = window.webkit?.messageHandlers?.lesson,
    can = !!(window.LESSON_ASK || host);
  let log = [],
    busy = null;
  try {
    log = JSON.parse(localStorage.getItem(id)) || [];
  } catch {}
  const keep = () => {
      log = log.slice(-KEEP);
      try {
        localStorage.setItem(id, JSON.stringify(log));
      } catch {}
    },
    safe = t => {
      try {
        return rich(t);
      } catch {
        return rich(t.replace(/\$/g, ''));
      }
    };
  const list = $('div', { cls: 'log' }),
    box = $('textarea', { rows: 1, placeholder: 'Ask about this…', maxLength: 2000 }),
    send = $('button', { type: 'submit', cls: 'go', textContent: 'Ask' });
  list.setAttribute('role', 'log');
  box.setAttribute('aria-label', 'Your question');
  const quick = $(
    'div',
    { cls: 'quick' },
    ...['Why?', 'Another example', 'Quiz me on this'].map(t =>
      $('button', { type: 'button', cls: 'chip', textContent: t, onclick: () => ask(t) }),
    ),
  );
  const form = $(
      'form',
      {
        onsubmit: e => {
          e.preventDefault();
          busy ? stop() : ask(box.value);
        },
      },
      box,
      sketch(send),
    ),
    close = $('button', { type: 'button', cls: 'link', textContent: 'Close', onclick: () => show(false) }),
    clear = $('button', {
      type: 'button',
      cls: 'link',
      textContent: 'Clear',
      onclick: () => {
        stop();
        log = [];
        keep();
        draw();
      },
    });
  const root = $(
    'aside',
    { id: 'ask', hidden: true },
    $('header', {}, $('span', { textContent: 'Ask' }), clear, close),
    list,
    ...(can
      ? [quick, form]
      : [$('p', { cls: 'none', textContent: 'Ask your question in the Claude chat where this lesson was made.' })]),
  );
  root.setAttribute('aria-label', 'Ask about the lesson');
  const label = () => {
    send.lastChild.textContent = busy ? 'Stop' : 'Ask';
    quick.hidden = !!busy;
  };
  function bubble(m) {
    const e = $(
      'div',
      { cls: m.me ? 'me' : 'them' },
      $('p', { innerHTML: safe(m.text) || (m === busy?.m ? '…' : '') }),
    );
    if (!m.q) return e;
    const why = $('p', { cls: 'note' }),
      done = () => m.said != null && m.q.options[m.said].ok,
      cards = m.q.options.map((o, n) => {
        const b = sketch($('button', { type: 'button', cls: 'card' }, $('span', { innerHTML: safe(o.t) })));
        b.onclick = () => {
          if (done()) return;
          m.said = n;
          m.first ??= n;
          keep();
          tell(m.q, o.ok, o.t);
          paint();
        };
        return b;
      });
    const paint = () => {
      if (m.said == null) return;
      const o = m.q.options[m.said];
      cards[m.said].classList.add(o.ok ? 'right' : 'wrong');
      why.className = `note ${o.ok ? 'good' : 'bad'}`;
      why.innerHTML = safe(o.why);
    };
    why.setAttribute('role', 'status');
    e.append(
      $('p', { cls: 'fq', innerHTML: safe(m.q.ask) }),
      ...cards
        .map((c, n) => [hash(m.q.ask + m.q.options[n].t), c])
        .sort((x, y) => x[0] - y[0])
        .map(x => x[1]),
      why,
    );
    paint();
    return e;
  }
  const draw = () => {
    list.replaceChildren(...log.map(bubble));
    list.scrollTop = list.scrollHeight;
    clear.hidden = !log.length;
  };
  function got(raw, over, failed) {
    // the whole reply so far
    if (!busy) return;
    const { m } = busy,
      p = parse(raw);
    m.text = p.text;
    if (over) {
      if (p.q) m.q = p.q;
      if (failed || (!m.text && !m.q)) {
        m.text = failed || 'No answer came back. Try again.';
        m.failed = true;
      }
      busy = null;
      keep();
      label();
    }
    draw();
  }
  function stop() {
    if (!busy) return;
    const b = busy;
    busy = null;
    b.ctl?.abort();
    b.m.text ||= 'Stopped.';
    keep();
    label();
    draw();
  }
  async function ask(t) {
    t = t.trim();
    if (!t || busy || !can) return;
    box.value = '';
    const past = log
      .filter(m => !m.failed)
      .slice(-8)
      .map(m => ({
        me: !!m.me,
        text:
          m.text +
          (m.q
            ? ` [asked: ${m.q.ask} ${m.said == null ? 'not answered' : `they said: ${m.q.options[m.said].t}`}]`
            : ''),
      }));
    const m = { text: '' },
      ctl = new AbortController(),
      job = { id: String(Date.now()), question: t, past, on: context() };
    log.push({ me: true, text: t }, m);
    busy = { m, ctl, id: job.id };
    label();
    draw();
    if (!window.LESSON_ASK) return host.postMessage({ ask: job });
    try {
      const r = await fetch(window.LESSON_ASK.url, {
          method: 'POST',
          signal: ctl.signal,
          headers: { 'content-type': 'application/json', 'x-lesson': window.LESSON_ASK.token },
          body: JSON.stringify(job),
        }),
        rd = r.body.getReader(),
        dec = new TextDecoder();
      let raw = '';
      if (!r.ok) throw 0;
      for (;;) {
        const { value, done } = await rd.read();
        if (busy?.m !== m) return;
        if (done) break;
        raw += dec.decode(value, { stream: true });
        got(raw);
      }
      const bad = raw.match(/<failed>(.*)$/s);
      got(raw, true, bad?.[1]);
    } catch {
      if (busy?.m === m) got('', true, 'Can’t reach the helper. Is the app that opened this page still running?');
    }
  }
  function show(on = root.hidden) {
    root.hidden = !on;
    document.documentElement.toggleAttribute('data-ask', on);
    if (on) {
      pause();
      draw();
      box.focus();
    }
  }
  box.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      form.requestSubmit();
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      show(false);
    }
  };
  draw();
  label();
  return {
    root,
    show,
    ask,
    reply: (jobId, raw, over, failed) => {
      if (busy?.id === jobId) got(raw, over, failed);
    },
  };
}
