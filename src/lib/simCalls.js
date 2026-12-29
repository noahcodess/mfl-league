// The offensive play caller: run or pass and how deep, every snap. It starts from what real teams do on each down and
// distance (run about half the time on 1st and 10, throw on 3rd and long), then leans: his scheme (a little), his players
// (more: skills outweigh the playbook), his personality, what's been working today, the score and the clock (two-minute
// drill, killing clock, way behind), and a hot or cold quarterback. Fourth downs go to fourthDown, the play to pickPlay.
import { pickPlay } from './simPlaybook.js';
import { fourthDown } from './fourthDown.js';
import { working, schemePull, soften } from './coachPlan.js';
import { underFire } from './coachEyes.js';
import { SCHEME_LEAN } from './playbookFormations.js';
import { clockGoal } from './simClock.js';
import { canKneel, kickNow } from './clockStop.js';

const secondsLeft = (s) => (s.ot ? 0 : (4 - s.quarter) * s.qlen + s.clock);
const leadOf = (s) => s.score[s.poss] - s.score[s.poss === 'home' ? 'away' : 'home'];
const pickW = (R, w) => { const sum = Object.values(w).reduce((a, b) => a + b, 0); let r = R.r() * sum; for (const [k, v] of Object.entries(w)) { r -= v; if (r <= 0) return k; } return Object.keys(w)[0]; };

// Returns a call: { type: 'run' | 'pass' | 'punt' | 'fg' | 'kneel' | 'spike', ... }.
export function offenseCall(G) {
  const { s } = G, spike = G.spikeNow; G.spikeNow = false;
  if (canKneel(G)) return { type: 'kneel' };                       // the knees left run out the clock (clockStop)
  if (spike && s.down < 4) return { type: 'spike' };
  if (s.down === 4) { const d = fourthDown(G); return d === 'go' ? play(G, true) : { type: d }; }
  return kickNow(G) ? { type: 'fg' } : play(G, false);              // no time for another snap: kick it now
}

function play(G, must) {
  const { R, s } = G, side = s.poss, plan = G.teams[side].plan || { off: 'balanced', run: 0, risk: 0, sharp: 1, report: { fam: {} } };
  const up = leadOf(s), t = secondsLeft(s), toGoal = 100 - s.ballOn, late = s.quarter === 4 && !s.ot;
  const goal = clockGoal(G), hurry = goal === 'stop', clock = goal === 'run' && up < 24;   // same clock plan as the tempo and the runners
  const half = s.quarter === 2 || late, own = s.to[side], end = half && s.clock <= 7 && (s.quarter === 2 || up < 0);   // end: this snap is the last one
  const ctx = { short: s.toGo <= 2, red: toGoal <= 20, goal: toGoal <= 4, clock, hurry, long: s.toGo >= 8 && s.down >= 3,
    hail: end && toGoal > 32 && toGoal < 66 };
  if (ctx.hail) return pickPlay(G, 'pass', 'deep', ctx);
  // where real offenses start: chance of a pass by down and distance
  let pass = s.down === 1 ? (s.toGo > 10 ? 0.58 : ctx.goal ? 0.4 : 0.43)
    : s.toGo <= 1 ? 0.3 : s.toGo <= 3 ? (s.down === 2 ? 0.38 : 0.5) : s.toGo <= 6 ? (s.down === 2 ? 0.55 : 0.75) : s.down === 2 ? 0.68 : 0.88;
  // the leans, added up and capped so no team turns into a pure passing or pure running team on normal downs
  const runWorks = (working(plan, 'inside') + working(plan, 'outside')) / 2, passWorks = (working(plan, 'short') + working(plan, 'medium') + working(plan, 'quick')) / 3;
  const lean = (SCHEME_LEAN[plan.off]?.pass || 0) * schemePull(G) - (plan.run || 0)     // scheme (a small boost) and personality
    + (G.O.passEdge || 0)                                                              // what his players do best (bigger)
    + Math.max(-0.09, Math.min(0.09, (passWorks - runWorks) * 0.3))                    // keep doing what's working
    - 0.05 * underFire(plan)                                                           // can't protect him: hand it off a little more
    + (hurry ? 0 : Math.max(-0.05, Math.min(0.05, (G.hot?.[side] || 0) * 0.015)));     // a hot quarterback keeps throwing
  pass += Math.max(-0.16, Math.min(0.16, lean));
  const backed = s.ballOn <= 4 && !hurry, answer = s.ot && G.otSecond && up === 0;   // backed: his own end zone is right behind him. answer: overtime, and any score wins it
  if (backed) pass -= 0.14; if (answer) pass -= s.down === 3 && s.toGo > 6 ? 0.1 : 0.28;   // nothing that can lose the game: get closer and kick it
  if (hurry) pass = Math.max(pass, 0.85);
  // racing the clock: throw it, unless a field goal is enough and he's close (then a safe run to set it up is fine) or there are
  // timeouts and room for a draw to catch them dropping. Needing a touchdown late, there's no time for runs at all.
  const halfLeft = half ? s.clock : 999, needTd = late && up < -3 && up >= -16 && t < 130, inRange = 117 - s.ballOn <= 44 && (s.quarter === 2 || up >= -3);
  if (hurry && halfLeft < 70 && !inRange) pass = own >= 2 && halfLeft > 25 && !needTd ? 0.92 : 1;
  else if (needTd && !(toGoal <= 3 && own)) pass = 1;
  else if (hurry && inRange && halfLeft < 25) pass = own ? 0.6 : 1;
  else if (clock) pass -= late && t < 150 ? (s.down === 3 && s.toGo >= 4 && up <= 8 ? 0.12 : up <= 8 && s.to[G.defSide] >= 2 && s.clock > 30 ? 0.24 : 0.4) : 0.25;   // protect the lead: run, stay in bounds, but a first down ends it, so 3rd and medium is a throw, and against 2 or 3 timeouts he needs that first down
  else if (up <= -14 && s.quarter >= 3) pass += 0.15;
  if (up >= 24) pass = Math.min(pass, 0.25);                                      // way ahead: run it and get out of here
  if (must && s.toGo >= 4) pass = Math.max(pass, 0.8);
  if (pass >= 1) return pickPlay(G, 'pass', depth(G, plan, ctx, must, up, t), ctx);
  if (s.down === 4 && s.toGo <= 1 && !needTd && !hurry) pass = Math.min(pass, 0.18);   // 4th and inches: the low-risk call is a push up the middle
  if (ctx.short && !hurry && s.toGo <= 1 && R.chance(s.down === 4 ? 0.4 : 0.16)) return pickPlay(G, 'run', 'sneak', ctx);
  if (!R.chance(Math.max(0.08, Math.min(0.95, pass)))) return pickPlay(G, 'run', 'any', ctx);
  return pickPlay(G, 'pass', depth(G, plan, ctx, must, up, t), ctx);
}

// How deep to throw: what the yardage asks for, then his scheme's taste, his risk appetite, momentum, and what's working.
function depth(G, plan, ctx, must, up, t) {
  const { R, s } = G, goalNow = (s.quarter === 2 || (s.quarter === 4 && !s.ot && up < 0)) && s.clock <= 7, need = goalNow ? 100 - s.ballOn : must ? s.toGo + 1 : s.toGo * 0.8, roomDeep = 100 - s.ballOn > 22, mine = G.mom * (s.poss === 'home' ? 1 : -1);
  const w = need > 12 ? { quick: 0.2, short: 0.6, medium: 2, deep: 3 } : need > 6 ? { quick: 0.6, short: 1.3, medium: 2, deep: 1.5 }
    : need > 3 ? { quick: 1.3, short: 1.9, medium: 1.2, deep: 0.95 } : { quick: 2, short: 1.7, medium: 0.7, deep: 0.75 };   // shots down the field keep defenses honest
  if (s.down === 2 && s.toGo <= 3) w.deep *= 2.2;                                 // 2nd and short: the shot play
  if (ctx.hurry && t < 40 && roomDeep) { w.deep *= 1.6; w.medium *= 1.3; }
  if (ctx.clock) { w.deep *= 0.4; w.quick *= 1.4; }
  if (s.ballOn <= 4 && !ctx.hurry) { w.deep *= 0.45; w.quick *= 1.8; }            // no long drops in his own end zone: that's a safety
  if (s.ot && G.otSecond && up === 0) { w.deep *= 0.4; w.medium *= 0.7; w.quick *= 1.4; }
  const lean = SCHEME_LEAN[plan.off]?.depth || {}, pull = schemePull(G);
  for (const k of Object.keys(w)) w[k] *= soften(lean[k], pull) * working(plan, k);
  const fire = underFire(plan); w.quick *= 1 + 1.6 * fire; w.short *= 1 + 0.5 * fire; w.deep *= 1 - 0.4 * fire; w.medium *= 1 - 0.15 * fire;   // sacked a lot lately: get it out of his hands
  w.deep *= Math.exp((plan.risk || 0) * 1.5 + Math.max(0, mine) * 0.4) * (up < -10 ? 1.4 : 1);
  if (must || goalNow) { if (need > 6) w.quick = 0; if (need > 10) w.short *= 0.25; }   // it has to get there: throw it past the sticks
  if (!roomDeep) { w.deep = 0; w.medium *= 0.6; }
  return pickW(R, w);
}
