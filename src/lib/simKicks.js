// Kicking plays: college-style kickoffs (everybody runs, touchbacks to the 25), punts, field goals and extra points, all by
// the team's kicker. kickMath says what his leg does (range, makes, touchbacks, punt distance, shanks); the coverage, the
// fair catch and the return are played out live by the players (liveKick). This writes down what happened.
import { addEvent } from './simReport.js';
import { clamp, stat } from './simCore.js';
import { liveKickoff, livePunt } from './liveKick.js';
import { legRating as leg, longest, makeOdds, touchbackOdds, kickoffOobOdds, puntDistance, puntHang, shankOdds, pinOdds } from './kickMath.js';

export const kickerOf = (G, side) => G.teams[side].kick.fieldGoal.kicker;
// The longest field goal this kicker would ever try (his comfortable range plus a couple of yards on a must-have kick).
// What a coach believes, from his kicker's ratings alone: he doesn't know if today is one of the kicker's good days.
export const kickRange = (G, side) => Math.min(68, Math.floor(longest(kickerOf(G, side)?.r?.kick_power ?? 40) + 1));
export const kickGuess = (G, side, dist) => { const r = kickerOf(G, side)?.r || {}; return makeOdds(dist, r.kick_power ?? 40, r.kick_accuracy ?? 40); };

// The return, written down: stats, the event the graphics read, a touchdown's lift.
function returned(G, play, ret, out, t, kr) {
  const [n, y, td] = kr ? ['kr', 'kryds', 'krtd'] : ['pr', 'pryds', 'prtd'];
  addEvent(play, 'ret', t, { by: ret.id, yards: out.yards, fair: false, touchback: false, tackler: out.tackler?.id ?? null, kickerSave: out.saved });
  stat(play, ret, n); stat(play, ret, y, out.yards); if (out.td) { stat(play, ret, td); play.headline = kr ? 'KICK RETURN TD' : 'PUNT RETURN TD'; }
}
const yds = (n) => `${n} yard${Math.abs(n) === 1 ? '' : 's'}`;

// kicking: the side kicking off. from: 35, or 20 after a safety. Returns { ballOn (for the receiving team), td, time }.
export function kickoff(G, play, kicking, from = 35) {
  const { R } = G, K = G.teams[kicking].kick.kickoff, Rcv = G.teams[kicking === 'home' ? 'away' : 'home'].kick.kickReturn, ret = Rcv.returner, kicker = K.kicker, kp = leg(G, kicker, 'kick_power'), ka = leg(G, kicker, 'kick_accuracy');
  const oob = R.chance(kickoffOobOdds(ka)), long = !oob && from === 35 && R.chance(touchbackOdds(kp)), toGoal = 100 - from, hang = clamp(3.5 + (kp - 70) * 0.012 + R.gauss(0, 0.13), 3.3, 4.3);
  const land = oob ? R.int(4, 22) : long ? -R.int(5, 11) : clamp(Math.round(R.gauss(from === 35 ? 2 + (75 - kp) * 0.25 : 22, 5)), 0, 40), y = oob ? (R.chance(0.5) ? -28.6 : 28.6) : clamp(R.gauss(0, 6.5), -17, 17);
  play.kind = 'kickoff'; addEvent(play, 'kick', 0, { kind: 'kickoff', by: kicker?.id, dist: toGoal, oob });
  const out = liveKickoff(G, play, K, Rcv, { x: toGoal - land, y, hang, toGoal, from, dead: oob ? 'oob' : long ? 'touchback' : null });
  if (oob) { play.text = `${kicker?.last || 'The kick'} sends it out of bounds. Ball at the 40.`; return { ballOn: 40, time: 0 }; }
  if (long) { play.text = `Deep kickoff. ${ret.last} lets it go. Touchback, ball at the 25.`; return { ballOn: 25, time: 0 }; }
  returned(G, play, ret, out, hang, true);
  play.text = out.td ? `${ret.last} takes the kickoff... ALL THE WAY! TOUCHDOWN!` : `${ret.last} returns the kickoff ${yds(out.yards)} to the ${out.ballOn > 50 ? 100 - out.ballOn : out.ballOn}.${out.saved ? ` The kicker ${out.tackler.last} saves a touchdown!` : out.tackler ? ` Tackle by ${out.tackler.last}.` : ''}`;
  return { ballOn: Math.max(1, out.ballOn), td: out.td, time: 5 + Math.max(0, out.yards) / 8 };
}

// The first man down there had been out of bounds: 5 yards, tacked on to where he touched it.
function touching(G, play, at) {
  const id = play.foul?.by, p = id && Object.values(G.teams[play.off].kick.punt.players).find((x) => x?.id === id); if (!p) return null; const yards = Math.min(5, 50 - at);
  addEvent(play, 'flag', play.foul.t, { name: 'Illegal touching', on: p.id, team: play.off, yards, accepted: true, at: play.foul.t }); stat(play, p, 'pen'); stat(play, p, 'penyds', yards);
  play.headline = 'FLAG'; play.text += ` FLAG: Illegal touching on ${p.last}, ${yards} yards. He'd been out of bounds.`; return { ballOn: at + yards, time: 6 };
}
// Returns { ballOn (for the receiving team), td, time }.
export function punt(G, play) {
  const { R, s } = G, me = G.teams[s.poss].kick.punt, them = G.teams[G.defSide].kick.puntReturn, P = me.punter, ret = them.returner, toGoal = 100 - s.ballOn;
  const pp = leg(G, P, 'punt_power'), pa = leg(G, P, 'punt_accuracy'), shank = R.chance(shankOdds(pa));
  let gross = Math.min(toGoal + 8, Math.round(R.gauss(puntDistance(pp), 4.5) * (shank ? 0.55 : 1))), spot = s.ballOn + gross;   // spot: where it comes down, from the punting side
  const pinned = spot >= 100 && !shank && R.chance(pinOdds(pa)); if (pinned) { spot = 100 - R.int(3, 12); gross = spot - s.ballOn; }
  const hang = clamp(puntHang(pp) + R.gauss(0, 0.22), 3, 5.2) * (shank ? 0.6 : 1), deep = !pinned && !shank && spot < 100 && spot > 93;   // inside the 7 he lets it bounce and hopes
  const roll = deep ? Math.max(0, Math.round(R.gauss(4, 3.5))) : 0, dead = shank || pinned || spot >= 100 || deep, y = shank ? (R.chance(0.5) ? -28 : 28) : clamp(R.gauss(0, 7), -18, 18);
  play.kind = 'punt'; stat(play, P, 'punts'); stat(play, P, 'puntyds', Math.min(gross, toGoal)); addEvent(play, 'kick', 1.95, { kind: 'punt', by: P.id, dist: gross, hang, shank });
  const out = livePunt(G, play, me, them, { x: gross, y, hang, toGoal, dead, roll: shank ? 0.5 : 1.3, down: !shank && spot + roll < 100 && dead ? { roll } : null });
  if (pinned || (deep && spot + roll < 100)) { const at = 100 - spot - roll; stat(play, P, 'in20'); play.text = `${pinned ? 'Beautiful punt' : 'Punt'} by ${P.last}, downed at the ${at}.`; return touching(G, play, at) || { ballOn: at, time: 6 }; }
  if (spot + roll >= 100) { play.text = `Punt of ${Math.min(gross, toGoal)} into the end zone. Touchback.`; return { ballOn: 20, time: 6 }; }
  if (shank) { play.text = `${P.last} shanks it! Only ${gross} yards, out of bounds at the ${spot > 50 ? 100 - spot : spot}.`; return { ballOn: 100 - spot, time: 4 }; }
  if (100 - spot <= 20) stat(play, P, 'in20');
  if (out.fair) { addEvent(play, 'ret', 1.95 + hang, { by: ret.id, yards: 0, fair: true }); play.text = `Punt of ${gross}. Fair catch by ${ret.last} at the ${100 - spot}.`; return { ballOn: 100 - spot, time: 6 }; }
  returned(G, play, ret, out, 1.95 + hang, false);
  play.text = out.td ? `Punt of ${gross}. ${ret.last} takes it back... TOUCHDOWN!` : `Punt of ${gross}. ${ret.last} ${out.yards > 0 ? `returns it ${yds(out.yards)}` : out.yards ? `is dropped for a loss of ${-out.yards}` : 'gets nothing'}.${out.saved ? ` The punter ${out.tackler.last} saves a touchdown!` : out.tackler ? ` Tackle by ${out.tackler.last}.` : ''}`;
  return { ballOn: Math.max(1, out.ballOn), td: out.td, time: 7 + Math.max(0, out.yards) / 8 };
}

// The chance a field goal from `dist` yards is good for this side's kicker today.
export const kickOdds = (G, side, dist) => { const K = kickerOf(G, side); return makeOdds(dist, leg(G, K, 'kick_power'), leg(G, K, 'kick_accuracy')); };
export function fieldGoal(G, play) {
  const { R, s } = G, K = kickerOf(G, s.poss), dist = 100 - s.ballOn + 17, good = R.chance(kickOdds(G, s.poss, dist) * (1 - 0.07 * (G.pul?.p || 0)));   // a visiting kicker in a loud house
  play.kind = 'fg'; stat(play, K, 'fga'); if (good) { stat(play, K, 'fgm'); stat(play, K, 'fglong', dist); }
  addEvent(play, 'kick', 1.2, { kind: 'fg', by: K.id, dist, good });
  play.text = good ? `The ${dist}-yard field goal is GOOD.` : `The ${dist}-yard field goal is NO GOOD.`; play.headline = good ? 'FIELD GOAL' : 'NO GOOD';
  return { good, time: 5 };
}
export function extraPoint(G, play, side) {
  const K = kickerOf(G, side), good = G.R.chance(kickOdds(G, side, 33));
  play.kind = 'xp'; stat(play, K, 'xpa'); if (good) stat(play, K, 'xpm');
  addEvent(play, 'kick', 1.2, { kind: 'xp', by: K.id, dist: 33, good });
  play.text = good ? 'The extra point is good.' : 'The extra point is NO GOOD!';
  return { good };
}
