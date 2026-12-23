// The two calls right after a score: kick the extra point or go for two, and kick off deep or try the onside kick. Both come
// from the same win chances as everything else (coachView), so the coach goes for two exactly when the extra point matters
// more, and kicks it onside only when there isn't time to kick deep, get a stop and get the ball back.
import { view, afterScore, deepKick, onsideKickOff } from './coachView.js';
import { TWO_POINT } from './winChance.js';
import { kickGuess } from './simKicks.js';

// diff: the scoring team's lead right after the six points. True = go for two.
export function goForTwo(G, diff) {
  const s = G.s, side = s.patSide || s.poss, plan = G.teams[side]?.plan || {};
  if (s.ot >= 2) return true;
  const v = view(G, side), make = kickGuess(G, side, 33);
  if (v.half === 2 && v.t <= 0 && diff > 0) return false;                               // already won
  const two = TWO_POINT * afterScore(v, v.t, diff + 2) + (1 - TWO_POINT) * afterScore(v, v.t, diff), one = make * afterScore(v, v.t, diff + 1) + (1 - make) * afterScore(v, v.t, diff);
  if (diff === -1 && v.half === 2 && v.t < 60) return G.R.chance(0.35 + (plan.aggression || 0));   // a coin flip either way: some coaches go for the win right now
  const care = v.half === 1 ? 0.014 : v.t > 220 ? 0.01 : v.t > 100 ? 0.006 : 0.004;                       // early on, just take the point
  return two > one + care - Math.max(-0.01, Math.min(0.012, (plan.aggression || 0) * 0.04)) + G.R.gauss(0, 0.001);
}

export function wantOnside(G) {
  const s = G.s, v = view(G, s.kicker);
  if (s.freeKick || v.lead >= 0 || v.half === 1 || v.lead < -24) return false;
  const deep = deepKick(v, v.t, v.lead), on = onsideKickOff(v, v.t, v.lead);
  return on > deep + 0.002 || (deep < 0.05 && v.t < 130 && on > deep * 1.03) || (v.t <= 45 && on >= deep - 0.001);
}
