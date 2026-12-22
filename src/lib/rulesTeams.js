// The Rulebook's team-building rules: rosters, the cap, contracts, re-signing, free agency, the draft, trades, trade
// requests and holdouts. From the league settings and the database rules (make_fa_offer, negotiate_resign, rookie_deal,
// run_fa_round_core, propose_trade, execute_trade, trade_request_holdouts...). S: leagueSetting(key, fallback).
import { money } from './format.js';

const $ = (n) => money(n).replace('.00', '');

export const teamRules = (S) => [
  { icon: '📋', title: 'Rosters', rules: [
    `A roster can have up to ${S('max_roster', 45)} players.`,
    'Starters per position: QB 1, RB 1, WR 2, TE 1, OT 2, OG 2, C 1 on offense. DL 1, DT 2, DE 2, LB 2, CB 2, SS 1 on defense. K 1.',
    'The kicker kicks and punts.',
    'Jersey numbers are 0 to 99, and no two players on a team can wear the same number. Number changes need the commissioner\'s okay.',
  ] },
  { icon: '💰', title: 'Salary Cap and Contracts', rules: [
    `The salary cap is ${$(S('cap_limit', 4000000))} a season. It counts every active contract plus deals waiting for the commissioner.`,
    'Contracts are 1 to 3 years.',
    'The minimum salary is $10K a year. A contract can\'t total more than $1M.',
    `A contract can't run past the max age (${S('max_age', 27)}): a 26-year-old can sign for 2 years at most, a 27-year-old for 1.`,
    'Every offer names a role, starter or backup. Starters cost more.',
    'Better players, younger players with high potential, and some positions cost more. Kickers cost the least.',
  ] },
  { icon: '🎓', title: 'Rookie Contracts', rules: [
    'Drafted players sign their rookie contract automatically. Coaches don\'t negotiate them.',
    'Round 1: 3 years. The 1st pick gets $60K a year, and each pick after gets a little less (rounded to $5K).',
    'Round 2: 3 years at $35K a year. Round 3: 2 years at $25K a year.',
    'Rookie contracts can put a team over the cap. A team over the cap can\'t re-sign anyone or make free agent offers until it\'s back under.',
  ] },
  { icon: '✍️', title: 'Re-signing', rules: [
    'While the re-signing window is open a coach can offer new deals to his players whose contracts ran out.',
    'Every player opens above what he\'d really take. How far above is different for every player, every year.',
    'Every player has patience. An offer under about 70% of his price costs 2 patience and makes him want more, a closer one costs 1. At 0 he walks to free agency.',
    'A close offer gets a counter, and he always honors his own counter. His counters drop as his patience runs out.',
    'Every expiring player wants something different that year (a raise, security, a starting job, to stay home...). It changes his price, and he never wants the same thing twice in a row.',
    'Winning costs money: the more a team wins over 4 seasons, the more its players ask for to stay, up to 15%.',
    'You can\'t pay everyone: after a team has a few 4★+ players on regular contracts (rookie deals don\'t count), each star after that costs more, up to 35%.',
    'Players like joining and staying with winners. A team\'s record over its last 4 seasons counts most, so a team that keeps losing pays more for the same player.',
    'Salaries go up across the league when teams have a lot of unspent money, and positions that are short on good players cost more.',
    'Every player with a contract ending has a stay meter, 0 to 100. What moves it: his morale, how strong the team is, its last 3 seasons, its titles, his loyalty, his hometown, whether he starts, and whether he\'s been underpaid.',
    'The higher his stay meter, the cheaper he is to keep (up to 8% off). The lower it is, the more he wants (up to 35% more).',
    'A player under 42 is testing the market. A coach can always still make him an offer, he just costs more.',
    'A coach with a high Recruiting rating pays a little less for players, and a low one pays a little more (7% at most).',
    'Only a player holding out over a trade request won\'t talk at all.',
    'Agreed deals wait for the commissioner\'s approval.',
  ] },
  { icon: '🛒', title: 'Free Agency', rules: [
    `Free agency is ${S('fa_rounds', 3)} rounds. Coaches make offers, then each round settles them.`,
    'Offers a coach can have out: 3 in round 1, 10 in round 2, then up to his open roster spots.',
    'A player takes the offer that beats his asking price by the most (the interest meter). An offer under his price never wins.',
    'Asking prices drop 9% every round after the first.',
    'Some stars wait in round 1 for more offers, and divas may wait while 3 or more teams are bidding.',
    'An offer that would put a team over the cap or the roster limit is skipped.',
    'A coach\'s winning deal waits for the commissioner\'s approval. Bot teams sign right away.',
    'Coaches can scout a limited number of free agents and draft prospects.',
  ] },
  { icon: '📜', title: 'The Draft', rules: [
    'Three rounds, held after free agency. Every team picks in the same order each round.',
    'Order: teams that missed the playoffs first (fewest wins first, then point differential), then Quarterfinal losers, Semifinal losers, the Craft Bowl loser, and the champion last.',
    `The draft class has ${S('draft_class_size', 80)} prospects.`,
    'College grades can fool everyone: every class has a few busts who look like stars and a few steals who don\'t. A scout shows his real potential.',
    'Pick clock: 4 minutes for the top 5 picks, 3 minutes for the rest of round 1, 2 minutes after that. If time runs out, the commissioner makes the pick.',
    'Draft picks can be traded until they are used or on the clock.',
  ] },
  { icon: '🔄', title: 'Trades', rules: [
    'Trading is open from free agency through the regular season until the trade deadline: the date the commissioner sets on the schedule, or Week 9 if none is set.',
    'Trading is closed from the deadline through the playoffs and the start of the offseason. The commissioner can open or close it by hand.',
    `Each side of a trade needs at least 1 player or pick, and at most ${S('trade_max_items', 5)}.`,
    'A trade can\'t put either team over the salary cap or the roster limit.',
    'The other coach accepts or declines. Accepted trades happen right away. Bot teams answer on their own within a few minutes.',
    `Each team can mark up to ${S('untouchable_max', 2)} players untouchable. Untouchable players can't be traded.`,
    'The trade block shows players a team is willing to deal.',
  ] },
  { icon: '📣', title: 'Trade Requests and Holdouts', rules: [
    'Unhappy players can ask for a trade while trading is open (before the deadline). Angry players are much more likely to.',
    'A player who asks for a trade is locked on his team\'s trade block and can\'t be made untouchable.',
    'His team has 2 weeks to trade him. Weeks count only while trading is open, and both game weeks and offseason steps count. The countdown pauses while trading is closed.',
    'The coach gets a notice when he asks, a warning with 1 week left, and a notice when he starts holding out.',
    'Not traded in time: he holds out. He refuses to play (not even if someone gets hurt), sits below the backups with a Holding out badge, and won\'t re-sign.',
    'A holdout ends when he\'s traded or the commissioner calls off the request. A player who leaves the team (released or his contract runs out) closes his request.',
  ] },
];
