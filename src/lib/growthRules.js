// How players grow, in plain words, so the Desk, the offseason steps and the Rulebook all say the same thing. From develop_players and regress_players.
export const GROWTH_SHORT = 'Every player turns a year older. Anybody still under his potential goes up a star, players 25 and up who already reached theirs can slip, and some retire.';

export const GROWTH_RULES = [
  'Growing up: on his birthday, a player who is still under his potential goes up 1 full star, whatever his age. He never goes past his potential, so a 4★ with 4.5★ potential stops at 4.5★.',
  'Reaching his potential: he\'s done growing. From then on he stays where he is, until he turns 25 and can start to slip.',
  'Once he has reached his potential and slipped, he doesn\'t grow back.',
  'His ratings grow with him. They move toward his own ceilings, so a player who gets better gets better at what he\'s good at. He can also put on or lose a little weight.',
  'Birthdays are the only time stars go up. How a player does during the season doesn\'t change them.',
];
