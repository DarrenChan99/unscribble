// A full-stack web app, the way many people build one now: who talks to whom, in the order it happens.
export default d => {
  d.setup({ message: 'Your own code sits in the middle. Everything else is a service it calls.' });
  d.title('What happens when someone uses your app');
  d.card('user', 40, 183, 200, 84, 'Your user', 'opens it', { icon: 'person', fill: 'blue' });
  d.zone('host', 296, 120, 300, 444, 'Runs on Vercel');
  d.card('front', 326, 180, 240, 90, 'Next.js', 'what people see', { logo: 'nextjs' });
  d.card('back', 326, 428, 240, 84, 'Your API', 'does the work', { icon: 'server', fill: 'yellow' });
  d.logo('vercel', 560, 142, 20);
  d.card('auth', 740, 110, 320, 76, 'Clerk', 'knows who is signed in', { logo: 'clerk' });
  d.card('db', 740, 216, 320, 76, 'Neon', 'keeps the data', { logo: 'neon' });
  d.card('ai', 740, 322, 320, 76, 'Claude', 'writes the answer', { logo: 'claude' });
  d.card('pay', 740, 428, 320, 76, 'Stripe', 'takes the payment', { logo: 'stripe' });
  d.card('mail', 740, 534, 320, 76, 'Resend', 'sends the receipt', { logo: 'resend' });
  d.arrow('user', 'front', { sides: ['right', 'left'], color: 'blue' });
  d.arrow('front', 'back', { sides: ['bottom', 'top'], label: 'asks for data', color: 'blue' });
  for (const s of ['auth', 'db', 'ai', 'pay', 'mail']) d.arrow('back', s, { sides: ['right', 'left'], route: 'elbow' });
  d.notes([
    { head: 'Front end', text: 'Runs in the browser. Anyone can read it, so no secrets here.', color: 'blue' },
    { head: 'Back end', text: 'Runs on the server. It holds the keys and decides who may do what.', color: 'yellow' },
    { head: 'Services', text: 'You rent these. Swap one without touching the others.' },
  ]);
};
