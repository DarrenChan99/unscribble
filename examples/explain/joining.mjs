// "and, but, so" between two full sentences. Every sentence is original.
export default {
  kind: 'pieces',
  title: 'Comma plus and, but, so',
  heading: 'Can both sides stand alone?',
  keep: 'Both sides stand? Comma plus and, but or so. One side can’t? No comma there.',
  puzzle: { say: 'Three ways to join the same two ideas.', ask: 'One of them is broken. Which one?' },
  join: {
    left: 'The rain stopped | rain stopped',
    right: 'the field stayed wet | field stayed',
    say: 'Two pieces. Each has a *who* and a *does what*, so each stands alone.',
    tries: [
      {
        m: ', but',
        holds: true,
        short: 'Comma + but',
        say: 'A comma plus *but* holds. *But* does the joining, and the comma marks the joint.',
      },
      {
        m: ',',
        holds: false,
        short: 'Comma alone',
        name: 'comma splice',
        ask: 'Now take *but* away. Will the comma hold by itself?',
        say: 'A comma alone is only tape. On the SAT, this is an error.',
      },
      { m: ';', holds: true, short: 'Semicolon', say: 'A semicolon can do the job with no joining word.' },
    ],
  },
  recap:
    "Cover the joining word. If each side can [stand alone|be read aloud: Your voice pauses in all of them, so it can't decide.], use a comma [before|after: The joint is in front of the word.] and, but or so. If one side can't, use [no comma|a semicolon: That needs a full sentence on both sides.].",
  next: ['Find three commas in something you wrote. Test each one.', 'Ask: “What about because?”'],
  test: {
    do: 'Cover the joining word',
    ask: 'Can each side stand alone?',
    yes: { say: 'Both stand? Comma, then the joining word.', marks: [', and', ', but', ', so'] },
    no: { say: 'One side can’t? Then it’s one sentence with two actions. No comma.', marks: ['and', 'but'] },
    but: 'This is for two parts. Lists of three or more have their own rule.',
  },
  example: {
    left: 'Mia washed\nthe car | Mia washed',
    right: 'waxed it\nby hand | waxed',
    m: 'and',
    ask: 'Cover the gap. Can the right side stand alone?',
    options: [
      ['Yes', 'Who waxed it? The right side doesn’t say.'],
      ['No', 'Right. The *who* is back on the left: Mia did both.', 1],
    ],
    say: [
      'Try one. Which joint does it need?',
      'Mia washed, and Mia waxed. One *who*, two actions.',
      'So it’s one sentence, and *and* needs no comma.',
    ],
  },
  quiz: [
    [
      'The bus broke\ndown | bus broke',
      'we walked\nhome | we walked',
      ', so',
      'Pick what works.',
      [
        [', so', 'Yes. Two full sentences, joined by a comma plus *so*.', 1],
        [',', 'Both sides stand, and a comma alone can’t hold them.'],
        ['(nothing)', 'With nothing between them, two sentences run together.'],
      ],
    ],
    [
      'The chef tasted\nthe soup | chef tasted',
      'added more\nsalt | added',
      'and',
      'Pick what works.',
      [
        [', and', 'Cover *and*. “Added more salt” has no *who*, so nothing needs a comma here.'],
        ['; and', 'A semicolon needs a full sentence on its right. “Added more salt” isn’t one.'],
        ['and', 'Yes. One chef, two actions, no comma.', 1],
      ],
    ],
    [
      'The museum\nwas free | museum was',
      'nobody came\nin | nobody came',
      ', but',
      'Careful: is “nobody” a *who*?',
      [
        ['but,', 'The comma goes before *but*, at the joint.'],
        [', but', 'Yes. “Nobody came in” is a full sentence, so both sides stand.', 1],
        [',', 'Both sides stand. A comma alone makes a comma splice.'],
      ],
    ],
  ],
  practice: [
    [
      'The dog barked | dog barked',
      'the cat ran | cat ran',
      ', and',
      'Warm up.',
      [
        [', and', 'Two short sentences are still two sentences.', 1],
        [',', 'Short or not, a comma alone can’t join them.'],
        ['and,', 'The comma belongs before *and*.'],
      ],
      'Does each side have a who and a does what?',
    ],
    [
      'The runner in\nthe red shoes | runner',
      'won the race | won',
      '(nothing)',
      'There’s a trap here.',
      [
        [',', 'That comma would cut the runner off from what the runner did.'],
        ['(nothing)', 'Yes. The *who* is on the left and *won* is its action. Nothing goes between.', 1],
        [', and', '*And* joins two things. Here there is only one who and one action.'],
      ],
      'What did the runner do?',
    ],
    [
      'Because the\nroad was icy | road was ~because',
      'school started\nlate | school started',
      ',',
      'Harder. Read the first word.',
      [
        [';', '“Because the road was icy” is still waiting for the rest, so a semicolon can’t follow it.'],
        [', so', '*Because* already does the joining. Adding *so* does it twice.'],
        [',', 'Yes. The left side leans, so a comma is enough.', 1],
      ],
      'Can the left side stand alone?',
    ],
  ],
};
