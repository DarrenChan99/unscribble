// The page side of watch: takes each new version of the drawing, and says in plain words how it is going.
import { start } from './view.mjs';
export function follow(name) {
  const $ = s => document.querySelector(s),
    key = new URLSearchParams(location.search).get('key'),
    box = $('#now'),
    p = box.querySelector('p');
  let n = 0,
    view = null,
    open = false;
  const say = (kind, head, rows = []) => {
    box.dataset.kind = kind;
    p.textContent = '';
    const b = document.createElement('b');
    b.textContent = head;
    p.append(b);
    for (const r of open || kind === 'bad' ? rows : rows.slice(0, 1)) {
      const q = document.createElement('span');
      q.textContent = r;
      p.append(q);
    }
    if (rows.length > 1 && kind !== 'bad') {
      const m = document.createElement('button');
      m.textContent = open ? 'Show less' : `and ${rows.length - 1} more`;
      m.onclick = () => {
        open = !open;
        say(kind, head, rows);
      };
      p.append(m);
    }
  };
  const tell = m => {
    if (m.title) document.title = m.title;
    const at = m.line ? `Line ${m.line}` : 'Stuck';
    if (m.state === 'waiting') say('wait', `Waiting for ${name}`, ['It shows up here when it is saved.']);
    else if (m.state === 'drawing') say('busy', 'Drawing');
    else if (m.state === 'error')
      say('bad', at, [m.say, ...(view ? ['The picture below is the last one that worked.'] : [])]);
    else if (!m.todo) say('busy', 'Checking the layout');
    else if (m.todo.length)
      say('fix', m.todo.length === 1 ? 'One thing to fix' : `${m.todo.length} things to fix`, m.todo);
    else say('good', 'Up to date', ['No overlaps or cut-off words.']);
  };
  window.NEXT = (M, k) => {
    if (k < n) return;
    n = k;
    try {
      if (view) view.swap(M);
      else view = start(M, '', { watching: true });
    } catch (e) {
      say('bad', 'Stuck', [e.message]);
    }
  };
  const ev = new EventSource(`/events?key=${key}`);
  let lost = 0;
  ev.onmessage = e => {
    lost = 0;
    const m = JSON.parse(e.data);
    if (m.n > n) {
      const s = document.createElement('script');
      s.src = `/drawing.js?key=${key}&n=${m.n}`;
      s.onload = () => s.remove();
      document.head.append(s);
    }
    tell(m);
  };
  ev.onerror = () => {
    if (ev.readyState === 2 || ++lost > 1) {
      ev.close();
      say(
        'off',
        'Not watching any more',
        view ? ['You can still turn this drawing, or close the page.'] : ['You can close this page.'],
      );
    }
  };
}
