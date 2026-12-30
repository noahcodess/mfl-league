// Who plays on kicks. Every unit is the 10 best men for that exact job from the whole healthy roster, starters or backups: the fastest good tacklers on the edges of a
// kickoff, linemen who can block and then run on a punt, the best blockers in front of a returner, and so on. A quarterback never plays special teams.
// A coach can pick who returns punts and kickoffs himself (pick). The team's kicker does both jobs (kicks and punts). No kicker on the roster means an emergency kicker: a backup who has
// never kicked, so every kicking bar reads as the floor and he's bad at it.
import { rate } from './simLineup.js';

const SKILL = ['TE', 'WR', 'SS', 'CB', 'RB', 'LB'];
export function teamKicker(lineup) {
  const ks = lineup.all.filter((p) => p.pos === 'K').sort((a, b) => (b.starter - a.starter) || (a.slot ?? 9) - (b.slot ?? 9));
  if (ks[0]) return ks[0];
  const subs = lineup.all.filter((p) => p.pos !== 'QB' && !p.starter);
  return subs.sort((a, b) => SKILL.indexOf(a.pos) - SKILL.indexOf(b.pos) + (SKILL.indexOf(a.pos) < 0 ? 9 : 0) - (SKILL.indexOf(b.pos) < 0 ? 9 : 0))[0]
    || lineup.all.find((p) => p.pos !== 'QB') || null;
}

const avg = (p, keys) => keys.reduce((s, k) => s + rate(p, k), 0) / keys.length, most = (p, keys) => Math.max(...keys.map((k) => p.r?.[k] ?? 0));
const sure = (p) => avg(p, ['tackling', 'pursuit']), hold = (p) => most(p, ['run_block', 'pass_block', 'lead_block', 'impact_block']) * 0.75 + rate(p, 'strength') * 0.25;
const SCORE = {
  edge: (p) => rate(p, 'speed') * 0.6 + sure(p) * 0.4,                         // a gunner, or the outside man on a kickoff: get there first and make the tackle
  cover: (p) => rate(p, 'speed') * 0.42 + sure(p) * 0.58,                      // the inside lanes: still runs, but he has to be a sure tackler
  front: (p) => rate(p, 'speed') * 0.4 + Math.max(hold(p), rate(p, 'strength') * 0.7) * 0.6,   // the front line of a kick return: turn, run with his man and block him in space
  wedge: (p) => rate(p, 'speed') * 0.2 + hold(p) * 0.8,                        // right in front of the returner: the best blockers
  punt: (p) => rate(p, 'speed') * 0.4 + hold(p) * 0.6,                         // the punt line: block for the punter for a second, then run
  protect: (p) => avg(p, ['pass_block', 'strength', 'anchor']),                // a field goal: nobody runs anywhere, just hold the line
  jam: (p) => most(p, ['press', 'strength']) * 0.45 + rate(p, 'speed') * 0.55, // across from the gunners
  rush: (p) => avg(p, ['speed', 'block_shed', 'jumping']),                     // come after the kick
  hands: (p) => avg(p, ['catching', 'awareness']),                             // hold for the kicker
  recover: (p) => Math.max(...['catching', 'ball_skills', 'catch_traffic', 'play_rec'].map((k) => p.r?.[k] ?? 0)) + rate(p, 'speed') * 0.25,   // go get an onside kick
};
// Returning kicks is speed plus his best move (elusiveness, run after catch or agility), half and half: the same thing simKicks uses on every return.
// returnerFit turns it into 0 to 100 for the picker. Linemen, quarterbacks and kickers don't return kicks.
export const RETURNERS = ['WR', 'RB', 'CB', 'SS', 'TE', 'LB'];
export const returnSkill = (r = {}) => Math.max(...['elusiveness', 'run_after_catch', 'agility'].map((k) => r?.[k] ?? 0), 0) * 0.5 + (r?.speed ?? 55) * 0.5 + (['elusiveness', 'run_after_catch', 'agility'].some((k) => r?.[k] != null) ? 0 : 25);
export const returnerFit = (r) => Math.max(3, Math.min(99, Math.round((returnSkill(r) - 45) * 1.85)));
const best = (pool, score, n, skip = new Set()) => pool.filter((p) => !skip.has(p.id)).sort((a, b) => score(b) - score(a)).slice(0, n);

// lineup: from buildLineup. Returns seven units, each { key: label, players: [...] } with any specialist named.
// pick: the player id a coach chose to return kicks (ignored if he can't play).
export function buildKickTeams(lineup, pick = null) {
  const K = teamKicker(lineup), P = K, pool = lineup.all.filter((p) => p.pos !== 'QB' && p.pos !== 'K' && p.id !== K?.id);
  const able = pool.filter((p) => RETURNERS.includes(p.pos)), returner = able.find((p) => p.id === pick) || best(able, (p) => returnSkill(p.r), 1)[0] || null, noRet = new Set([returner?.id]);
  const holder = best(pool.filter((p) => ['TE', 'WR', 'SS'].includes(p.pos) && !p.starter), SCORE.hands, 1)[0] || best(pool, SCORE.hands, 1)[0] || null;
  const ids = (l) => new Set([returner?.id, ...l.map((p) => p.id)]), gunners = best(pool, SCORE.edge, 2), line = best(pool, SCORE.punt, 7, new Set(gunners.map((p) => p.id)));
  const wide = best(pool, SCORE.edge, 4), inside = best(pool, SCORE.cover, 5, new Set(wide.map((p) => p.id)));   // nine lanes, left to right: the fastest two on the sidelines, the next two beside them
  const wedge = best(pool, SCORE.wedge, 4, noRet), front = best(pool, SCORE.front, 5, ids(wedge)), jam = best(pool, SCORE.jam, 2, noRet), rush = best(pool, SCORE.rush, 3, ids(jam)), stay = best(pool, SCORE.front, 4, ids([...jam, ...rush]));
  return {
    kickoff: { label: 'Kickoff', kicker: K, players: [K, wide[0], wide[2], ...inside, wide[3], wide[1]].filter(Boolean) },
    hands: { label: 'Hands team', players: best(pool.filter((p) => SKILL.includes(p.pos)), SCORE.recover, 10) },   // out there when an onside kick is coming: no linemen
    kickReturn: { label: 'Kick return', returner, players: [returner, ...front, ...wedge].filter(Boolean) },   // five up front, four in front of the returner
    punt: { label: 'Punt', punter: P, players: [P, ...gunners, ...line].filter(Boolean) },
    puntReturn: { label: 'Punt return', returner, players: [returner, ...rush, ...stay, ...jam].filter(Boolean) },   // seven at the line, then the two on the gunners
    fieldGoal: { label: 'Field goal', kicker: K, holder, players: [K, holder, ...best(pool, SCORE.protect, 8, new Set([holder?.id]))].filter(Boolean) },
    fieldGoalBlock: { label: 'Field goal block', players: best(pool, SCORE.rush, 10) },
  };
}
