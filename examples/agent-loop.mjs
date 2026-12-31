// How a coding agent turns one sentence into a live app.
export default d => {
  d.setup({ message: 'The agent repeats read, edit and run until the tests pass. Then a person decides.' });
  d.title('From one prompt to a live app');
  d.card('you', 40, 168, 190, 84, 'You', 'ask for it', { icon: 'person', fill: 'blue' });
  d.zone('agent', 286, 104, 466, 370, 'Your coding agent');
  for (const [i, l] of ['claude', 'openai', 'cursor'].entries()) d.logo(l, 650 + i * 36, 128, 24);
  d.card('read', 310, 170, 190, 80, 'Read', 'your files', { icon: 'book' });
  d.card('edit', 310, 370, 190, 80, 'Edit', 'the code', { icon: 'page', fill: 'yellow' });
  d.card('run', 548, 370, 180, 80, 'Run', 'the tests', { icon: 'gear' });
  d.diamond('pass', 558, 155, 160, 110, 'Pass?', { fill: 'transparent' });
  d.arrow('you', 'read', { sides: ['right', 'left'], color: 'blue' });
  d.arrow('read', 'edit', { sides: ['bottom', 'top'] });
  d.arrow('edit', 'run', { sides: ['right', 'left'] });
  d.arrow('run', 'pass', { sides: ['top', 'bottom'] });
  d.arrow('pass', 'read', { sides: ['left', 'right'], color: 'red' });
  d.text(529, 172, 'no', { size: 20, color: 'red', align: 'center' });
  d.card('pr', 820, 170, 250, 80, 'GitHub', 'shows the changes', { logo: 'github' });
  d.card('ok', 820, 280, 250, 80, 'You again', 'read, then say yes', { icon: 'check', fill: 'blue' });
  d.card('live', 820, 390, 250, 80, 'Vercel', 'puts it online', { logo: 'vercel' });
  d.arrow('pass', 'pr', { sides: ['right', 'left'], color: 'green' });
  d.text(780, 172, 'yes', { size: 20, color: 'green', align: 'center' });
  d.arrow('pr', 'ok', { sides: ['bottom', 'top'] });
  d.arrow('ok', 'live', { sides: ['bottom', 'top'] });
  d.notes([
    { head: 'The loop is the trick', text: 'It sees its own mistakes and fixes them.', color: 'red' },
    { head: 'Tests are its eyes', text: 'Without them it can only guess.' },
    { head: 'You stay in charge', text: 'Nothing goes live until you say so.', color: 'blue' },
  ]);
};
