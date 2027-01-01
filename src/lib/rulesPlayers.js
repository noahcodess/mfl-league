// The Rulebook's player rules: stars and potential, growth, regression, retirement, morale, uniforms and every injury the
// engine can hand out. From growthRules, regress_players, advance_offseason_core, refresh_morale, drip rules and
// injuryTypes. S: leagueSetting(key, fallback). Sections: { icon, title, rules: [text] }.
import { GROWTH_RULES } from './growthRules.js';
import { INJURIES } from './injuryTypes.js';

const pct = (v) => Math.round(100 * Number(v));
const wk = (n) => `${n} week${n === 1 ? '' : 's'}`;
const weeks = (x) => (x.max >= 99 ? 'out for the season' : x.max === 0 ? 'can return the same game' : x.min === 0 ? `day to day, up to ${wk(x.max)}` : x.min === x.max ? wk(x.min) : `${x.min} to ${x.max} weeks`);

export const playerRules = (S) => [
  { icon: '⭐', title: 'Stars and Potential', rules: [
    'Every player is rated 1 to 5 stars in half stars, built from his attribute ratings.',
    'Every rating on a player\'s card does something in a game. Tap one on his card to see what.',
    'A 10 in Speed is rare. No more than 4 players in the league can have one at a time, and a spot opens when one of them slows down or retires.',
    'Stars mean the same thing for everyone in a game. A quarterback\'s Short Accuracy matters more than his Speed, so each rating counts for what it\'s worth at his position, and a player whose stars oversell or undersell him is evened out by a point or two (never more than five). His strengths and weaknesses stay his own.',
    'Potential is how high his stars can ever go. Potential never changes once it\'s set.',
    'Once a player reaches his potential, it stops showing next to him.',
  ] },
  { icon: '🌱', title: 'Growth', rules: GROWTH_RULES },
  { icon: '📉', title: 'Regression', rules: [
    'Only players 25 to 27 who have already reached their potential can slow down. It happens on their birthday.',
    ...(S('regression_from_season', 8) > S('current_season', 8) ? [`It starts in Season ${S('regression_from_season', 8)}. Nobody slips before that.`] : []),
    'How likely: at 25 it depends on him, from about 5% for a star who starts to about 45% for a weak backup. At 26 it\'s 85% (72% for a 4.5★ or better). At 27 it always happens.',
    'A slowdown is half a star to a star and a half, and never more than 2 stars below his best or under 1 star.',
  ] },
  { icon: '👋', title: 'Retirement', rules: [
    `Nobody plays past ${S('max_age', 27)}. A player retires on the birthday he would turn ${S('max_age', 27) + 1}.`,
    `Turning ${S('max_age', 27)}: ${pct(S('retire_chance_27', 0.2)) ? `about a ${pct(S('retire_chance_27', 0.2))}% chance to retire (stars a little less, fading low-paid players more).` : 'nobody retires yet.'}`,
    `Turning ${S('max_age', 27) - 1}: ${pct(S('retire_chance_26', 0)) ? `about a ${pct(S('retire_chance_26', 0))}% chance to retire (stars a little less).` : 'nobody retires yet.'}`,
    'Retirements happen at Birthday & Farewell.',
    'Retired players keep having birthdays, a year older every season. Their height and weight never change.',
  ] },
  { icon: '😊', title: 'Morale', rules: [
    'Every player has a mood: Angry, Unhappy, Normal, Happy or Excited.',
    'Moods move one step at a time, once a week, toward what the player feels.',
    'What moves it: winning (veterans and ring chasers care most), how much he plays, his contract, playing for his favorite team, and his personality. Young players on a rebuilding team are more patient.',
    'A good backup (3★ or better) gets unhappier the longer he sits. How much depends on how much he cares about playing time. One who mostly wants to win minds it half as much on a winning team.',
    `When a player\'s mood drops to Unhappy there\'s a ${S('trade_request_unhappy_pct', 15)}% chance he asks for a trade, and a ${S('trade_request_angry_pct', 90)}% chance when it drops to Angry. It\'s decided once each time, not every week, and only while trading is open.`,
    'Every player cares about money, playing time and winning in his own mix. That\'s what decides how he takes a season on the bench, a small contract or a losing team.',
    'A player with an open trade request can\'t be happier than Unhappy.',
  ] },
  { icon: '🏛️', title: 'The Hall of Fame', rules: [
    'A player can only go in after he retires. The vote happens at Birthday & Farewell, and there is no waiting period.',
    'Every season is graded against everyone at his own position that year, using the same scoring as the awards. An average season adds nothing, so a long, ordinary career will not get him in.',
    'One great season isn\'t enough, no matter how great. He needs at least 3 seasons at a Pro Bowl level (about the best 1 in 9 at his position), and at least half of his seasons have to be that good.',
    'Awards and Craft Bowl wins as a regular add to his case, but no single season can count for too much. He also has to have reached 4 stars at some point.',
    'Up to 6 players a year get in, and there is no minimum. Most years it\'s 1 or 2. If more than 6 deserve it, the rest wait for the next class.',
    'Offensive linemen have fewer stats to pile up, so their bar is a little lower.',
    'The first classes are different, because the site hasn\'t kept stats for a whole career yet. Season 9 goes mostly by rating: up to 2 players who reached 4.5 stars and just had a great year. Season 10 takes up to 3, and they need two great years. From Season 11 on it\'s the full bar.',
    'The league has 10 founders: the 10 best rated players who retired before the site had any stats on them. There will never be more than 10.',
  ] },
  { icon: '👕', title: 'Uniforms and Gear', rules: [
    'Smart drip: every player, rookies too, shows up in gear that fits his position. Almost every receiver and corner wears gloves and almost no quarterback does. Some pile on sleeves, half sleeves and wristbands, and some just come to play. It all shows on the field, and he\'s drawn at his own height and weight.',
    'A coach can request one gear change at a time for a player, and the commissioner approves it.',
    `After a change, that player has to wait ${S('drip_cooldown', 2)} weeks or offseason steps before the next one.`,
    'Only quarterbacks wear a play sheet.',
    'Almost everybody wants to keep his number on a new team, stars most of all. If nobody there has it, he usually gets it.',
    'If someone on the new team already wears it, he might give it up for a player who has 4 stars or more and is at least 1 star better than him. Players with 4 stars or more never give theirs up, and 3.5 star players almost never do.',
    'The higher a player\'s potential, the harder he is to talk into it. Rookies hold on to theirs too. Happy players say yes more often, and angry players never do.',
    'A star who can\'t get his number takes one close to it, like 21 instead of 12.',
    'Number changes are requests too. Jerseys and end zones are changed only by the commissioner, so just ask him.',
  ] },
  { icon: '🩹', title: 'Every Injury', rules: INJURIES.map((x) => `${x.name}: ${weeks(x)}.`) },
];
