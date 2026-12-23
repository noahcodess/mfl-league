// The Rulebook's player rules: stars and potential, growth, regression, retirement, morale, uniforms and every injury the
// engine can hand out. From growthRules, regress_players, advance_offseason_core, refresh_morale, drip rules and
// injuryTypes. S: leagueSetting(key, fallback). Sections: { icon, title, rules: [text] }.
import { GROWTH_RULES } from './growthRules.js';
import { INJURIES } from './injuryTypes.js';

const wk = (n) => `${n} week${n === 1 ? '' : 's'}`;
const weeks = (x) => (x.max >= 99 ? 'out for the season' : x.max === 0 ? 'can return the same game' : x.min === 0 ? `day to day, up to ${wk(x.max)}` : x.min === x.max ? wk(x.min) : `${x.min} to ${x.max} weeks`);

export const playerRules = (S) => [
  { icon: '⭐', title: 'Stars and Potential', rules: [
    'Every player is rated 1 to 5 stars in half stars, built from his attribute ratings.',
    'A 10 in Speed is rare. No more than 4 players in the league can have one at a time, and a spot opens when one of them slows down or retires.',
    'Stars mean the same thing for everyone in a game. A quarterback\'s Short Accuracy matters more than his Speed, so each rating counts for what it\'s worth at his position, and a player whose stars oversell or undersell him is evened out by a point or two (never more than five). His strengths and weaknesses stay his own.',
    'Potential is how high his stars can ever go. Potential never changes once it\'s set.',
    'Once a player reaches his potential, it stops showing next to him.',
  ] },
  { icon: '🌱', title: 'Growth', rules: GROWTH_RULES.map(([icon, head, text]) => `${icon} ${head} ${text}`) },
  { icon: '📉', title: 'Regression', rules: [
    'Only players 25 to 27 who have already reached their potential can slow down. It happens on their birthday.',
    '25: a small chance (backups and weaker players more likely, starters and stars less). 26: very likely. 27: always.',
    'A slowdown is half a star to a star and a half, and never more than 2 stars below his best or under 1 star.',
  ] },
  { icon: '👋', title: 'Retirement', rules: [
    `Players who turn ${S('max_age', 27) + 1} retire.`,
    `Players who turn ${S('max_age', 27)} have about a ${Math.round(100 * S('retire_chance_27', 0.2))}% chance to retire (stars a little less, fading low-paid players more).`,
    'Retirements happen at Birthday & Farewell.',
  ] },
  { icon: '😊', title: 'Morale', rules: [
    'Every player has a mood: Angry, Unhappy, Normal, Happy or Excited.',
    'Moods move one step at a time, once a week, toward what the player feels.',
    'What moves it: winning (veterans and ring chasers care most), how much he plays, his contract, playing for his favorite team, and his personality. Young players on a rebuilding team are more patient.',
    'A good backup (3★ or better) gets unhappier the longer he sits. How much depends on how much he cares about playing time. One who mostly wants to win minds it half as much on a winning team.',
    `Unhappy players may ask for a trade (about ${S('trade_request_unhappy_pct', 15)}% a week) and angry players almost always do (about ${S('trade_request_angry_pct', 90)}%), but only while trading is open before the deadline.`,
    'A player with an open trade request can\'t be happier than Unhappy.',
  ] },
  { icon: '👕', title: 'Uniforms and Gear', rules: [
    'Every player shows up with his own gear (helmet, sleeves, gloves and so on), and it all shows on the field in games. He\'s drawn at his own height and weight too.',
    'A coach can request one gear change at a time for a player, and the commissioner approves it.',
    `After a change, that player has to wait ${S('drip_cooldown', 2)} weeks or offseason steps before the next one.`,
    'Only quarterbacks wear a play sheet.',
    'Number changes are requests too. Jerseys and end zones are changed only by the commissioner, so just ask him.',
  ] },
  { icon: '🩹', title: 'Every Injury', rules: INJURIES.map((x) => `${x.name}: ${weeks(x)}.`) },
];
