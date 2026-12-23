// What a player wants from a deal, one short sentence each. Text only, no logic (the server decides). Shown when a coach opens up "More".
// Free agents: by personality.
export const PERSONALITIES = {
  ring_chaser: 'Takes less money to join a winner.',
  prove_it: 'Wants a 1-year deal. Longer ones cost a lot more.',
  hometown: 'Takes less from the team he grew up watching.',
  starter_only: 'Wants to start.',
  diva: 'Waits longer when a lot of teams want him.',
  mercenary: 'Goes where the money is.',
};

// Your own expiring players: each has one of these for the offseason (the server picks, never the same one twice in a row).
export const ANGLES = {
  payday: 'Wants a raise and a long deal.',
  bet_on_self: 'Wants 1 year. Every extra year costs more.',
  security: 'Wants a long deal. More years cost less.',
  starter_promise: 'Costs more because he didn\'t play enough.',
  spotlight: 'Wants to be paid like a star.',
  rival_call: 'Another team called him. A strong first offer ends it.',
  run_it_back: 'Takes a little less to win here again.',
  family: 'Takes a little less, and he won\'t rush you.',
  respect: 'Low offers bother him more than most.',
  thin_market: 'Knows he\'d be hard to replace.',
  last_dance: 'Takes less for a short deal.',
  core: 'Takes a little less because your best players are staying.',
  coach: 'Takes a little less to play for you.',
  market: 'Wants to see other offers first. You can still change his mind.',
  quiet: 'Just get close to his price.',
};
