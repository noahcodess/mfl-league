// Free agent personality types and what an expiring player wants this offseason: the label and what it means for an offer. Text only, no logic (the server decides).
export const PERSONALITIES = {
  none: { label: 'Balanced', note: 'Weighs money, role and team about evenly.' },
  ring_chaser: { label: 'Ring chaser', note: 'Takes less to join a winner. Wants more from a bad team.' },
  prove_it: { label: 'Prove-it', note: 'Wants a 1-year deal to prove himself. Longer deals cost a lot more.' },
  hometown: { label: 'Hometown', note: 'Gives a discount to the team he grew up rooting for.' },
  starter_only: { label: 'Starter or bust', note: 'Wants to start. A backup role costs way more.' },
  diva: { label: 'Knows his worth', note: 'When several teams want him, he waits longer for the best deal.' },
  mercenary: { label: 'Money first', note: 'Only the money matters. Role and team don\'t move him.' },
};

export const LEFT_HOW = {
  let_go: 'You let him go without an offer. He wants a lot more from you this offseason.',
  talks_failed: 'Your re-signing talks fell apart. He wants a bit more from you.',
  walked: 'He walked out to test the market. He\'ll listen, but he wants more.',
};

// Every expiring player has one of these for the offseason (the server picks, never the same one twice in a row).
export const ANGLES = {
  payday: { label: 'Wants a raise', note: 'He thinks he earned it. Prefers a long deal.' },
  bet_on_self: { label: 'Betting on himself', note: '1 year is cheapest. Every extra year costs more.' },
  security: { label: 'Wants security', note: 'The longest deal is the cheapest.' },
  starter_promise: { label: 'Wants the job', note: 'Cheaper as a starter, a lot more as a backup.' },
  spotlight: { label: 'Face of the team', note: 'Wants to be paid like the star.' },
  rival_call: { label: 'Another team called', note: 'Less patience. A strong first offer ends it.' },
  run_it_back: { label: 'Run it back', note: 'Takes a little less to win here again.' },
  family: { label: 'This is home', note: 'Takes a little less, with extra patience.' },
  respect: { label: 'Wants respect', note: 'Lowballs hurt more. A fair first offer closes it.' },
  market: { label: 'Testing the market', note: 'He wants to see what other teams offer. You can still change his mind, it just takes more.' },
  quiet: { label: 'Keeping it simple', note: 'Just get close to his number.' },
};
