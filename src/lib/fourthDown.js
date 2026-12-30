// Fourth down: go for it, kick it, or punt. The coach takes his chance to win after each one (coachView: where the ball ends
// up, who has it, the score, the clock, the timeouts, who gets the ball after halftime), weighs how likely each is to work
// with his own players against this defense, and takes the best. That's why nobody goes for it on 4th and 19 unless it's
// the last chance they'll get. His personality (and a shaky coach's nerves) only decide the close ones.
// The coach never knows how a play will turn out: only how confident he is.
import { kickGuess, kickRange } from './simKicks.js';
import { working } from './coachPlan.js';
import { view, ours, theirs, afterScore, afterTouchdown, ifItEnded } from './coachView.js';
import { convertChance } from './winChance.js';

// The chance his offense picks this up: the league's rate at this distance, his team against theirs, and how it's moving today.
function convert(G) {
  const s = G.s, plan = G.teams[s.poss].plan || {}, foe = G.teams[G.defSide].plan || {};
  const today = plan.report ? (working(plan, 'inside') + working(plan, 'short') + working(plan, 'quick') + working(plan, 'medium')) / 4 : 1;
  return Math.max(0.01, Math.min(0.9, convertChance(Math.min(s.toGo, 100 - s.ballOn), s.ballOn + s.toGo >= 100) * (1 + ((plan.edge || 0) - (foe.edge || 0)) * 0.08) * (0.8 + today * 0.2)));
}
// The chance his kicker makes it. A kicker who's missed one today gets a little less trust.
export function kickChance(G) {
  const s = G.s, dist = 100 - s.ballOn + 17; if (dist > kickRange(G, s.poss)) return 0;
  const missed = G.plays.some((p) => p.off === s.poss && (p.kind === 'fg' || p.kind === 'xp') && p.events.some((e) => e.type === 'kick' && e.good === false));
  return kickGuess(G, s.poss, dist) * (missed ? 0.92 : 1);
}
// What each choice is worth: { go, fg, punt } as chances to win. A choice he doesn't have is -1. wait: seconds he lets run off first.
// Punting from in close is giving up: it saves 20 yards of field at best. Real teams did it 15 times from inside the 40 in all of 2024, so a coach needs a very good reason (sitting on a lead late).
function shame(v, y, left) { const late = v.half === 2 && left < 260 && v.lead > 0; return y < 53 ? 0 : (0.004 + Math.max(0, y - 53) * 0.0045) * (late ? 0.3 : 1); }
export function fourthOptions(G, wait = 0) {
  const s = G.s, v = view(G), pc = convert(G), pk = kickChance(G), y = s.ballOn, left = v.t - 6 - wait;
  if (s.ot) return overtimeOptions(G, v, pc, pk);
  const go = pc * (y + s.toGo >= 100 ? afterTouchdown(v, left) : ours(v, left, v.lead, Math.min(99, y + s.toGo + 3))) + (1 - pc) * theirs(v, left, v.lead, 100 - y);
  const fg = pk ? pk * afterScore(v, left, v.lead + 3) + (1 - pk) * theirs(v, left, v.lead, Math.max(20, 107 - y)) : -1;
  return { go, fg, punt: left <= 0 ? ifItEnded(v) : theirs(v, left, v.lead, Math.max(y > 55 ? 14 : 16, 62 - y)) - shame(v, y, left) };
}
// The kicking unit is coming on (a punt or a field goal, not going for it): is the clock his friend? Above 0, every second he lets run helps him
// (tied, ahead, or nobody left to answer); below 0, he needs the time himself. null: he's going for it.
export function kickPatience(G) {
  const now = fourthOptions(G), kind = now.fg >= now.punt ? 'fg' : 'punt'; if (now.go > now[kind]) return null;
  return fourthOptions(G, 23)[kind] - fourthOptions(G, 7)[kind];
}
// Overtime has no clock and no punts: each side gets the ball at the 30.
function overtimeOptions(G, v, pc, pk) {
  const need = -v.lead;   // going second: how far behind
  if (!G.otSecond) return { go: pc * 0.55 + (1 - pc) * 0.17, fg: pk ? pk * 0.36 + (1 - pk) * 0.17 : -1, punt: -1 };
  return { go: pc * (need > 3 ? 0.4 : need === 3 ? 0.74 : 0.93), fg: pk ? (need > 3 ? 0 : need === 3 ? pk * 0.5 : pk) : -1, punt: -1 };
}

// Returns 'go' | 'fg' | 'punt'.
export function fourthDown(G) {
  const { s, R } = G, plan = G.teams[s.poss].plan || {}, w = fourthOptions(G), v = view(G), kick = Math.max(w.fg, w.punt);
  const nerves = R.gauss(0, 0.005) * (1.5 - (plan.clutch ?? 0.6)), taste = Math.max(-0.014, Math.min(0.014, (plan.aggression || 0) * 0.05)) - 0.009;   // most coaches lean a hair safe
  if (!s.ot && v.half === 2 && v.lead < 0 && Math.max(w.go, kick) < 0.004 && v.t < 125) return 'go';                  // nothing left to lose
  const early = v.half === 1 || v.t > 150 || (v.lead >= -8 && (v.t > 150 || (v.to >= 2 && v.t > 75))), safe = early ? Math.max(0, 48 - s.ballOn) * 0.0028 + Math.max(0, s.toGo - 3) * 0.0065 + (s.toGo >= 9 ? 0.03 : 0) * (s.ballOn >= 60 ? 0.35 : 1) + (w.fg >= w.punt ? Math.min(0.03, (s.toGo - 1) * 0.007) : 0) : 0;   // plenty of game left: nobody gambles in his own end
  const edge = ((s.toGo >= 8 ? Math.min(0, taste + nerves) - 0.006 : taste + nerves) - safe) * Math.min(1, Math.max(early ? 0.6 : 0, Math.max(w.go, kick) * 4));   // long yardage has to clearly be the best call
  if (w.go + edge > kick) return 'go';
  return w.fg >= w.punt ? 'fg' : 'punt';
}
