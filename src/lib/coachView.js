// How a coach sees the game right now, from the side of the team with the ball: score, clock, down, spot, both teams' timeouts
// and who gets the second half kickoff, turned into win chances (winChance) for "if we have it there" and "if they have it
// there". Every decision (4th downs, two-point tries, tempo, timeouts, onside kicks, knees) is a comparison of these.
import { tableFor, read, convertChance, KICK_SPOT, ONSIDE } from './winChance.js';

// The view from `side` (the team with the ball, unless told otherwise). half 2 means the clock that decides the game.
export function view(G, side = G.s.poss) {
  const s = G.s, foe = side === 'home' ? 'away' : 'home', half = s.quarter <= 2 ? 1 : 2;
  return { half, t: s.ot ? 0 : s.clock + (s.quarter === 1 || s.quarter === 3 ? s.qlen : 0), lead: s.score[side] - s.score[foe], y: s.ballOn, down: s.down, toGo: s.toGo,
    to: s.to[side], toD: s.to[foe], mine: half === 1 && !!G.openingReceiver && G.openingReceiver !== side, ot: s.ot };
}
// A timeout is worth time. For the team racing the clock with the ball it saves a run to the line; for a defense that needs the
// ball back it saves the whole play clock.
function clockLeft(t, half, lead, to, toD) {
  if (t <= 0) return t;
  if (half === 2 && lead > 0) return Math.min(t + 18 * toD, t * 3);
  return Math.min(t + 6 * to, t * 1.6);
}
// We have the ball at y, ahead by lead with t seconds left in the half (name: which kind of moment, see winChance read).
export const ours = (v, t, lead = v.lead, y = v.y, name = 'V', to = v.to, toD = v.toD) => read(tableFor(v.half, v.mine), name, clockLeft(t, v.half, lead, to, toD), lead, y);
// They have it at their own y; lead is still ours.
export const theirs = (v, t, lead = v.lead, y = KICK_SPOT, to = v.to, toD = v.toD) => 1 - read(tableFor(v.half, !v.mine), 'V', clockLeft(t, v.half, -lead, toD, to), -lead, y);
// What the score is worth if the half ended right here.
export const ifItEnded = (v, lead = v.lead) => read(tableFor(v.half, v.mine), 'V', 0, lead, 50);
// We just scored and lead by `lead`: kick it deep, or try the onside kick.
export const deepKick = (v, t, lead) => theirs(v, t - 4, lead, KICK_SPOT);
export const onsideKickOff = (v, t, lead, from = 35) => ONSIDE * ours(v, t - 3, lead, from + 11) + (1 - ONSIDE) * theirs(v, t - 3, lead, 100 - from - 11);
export const afterScore = (v, t, lead) => Math.max(deepKick(v, t, lead), onsideKickOff(v, t, lead));
export const afterTouchdown = (v, t, lead = v.lead) => ours(v, t, lead, 50, 'TD');

// The chance this set of downs ends up moving the chains.
export function moveChains(down, toGo) {
  if (down >= 3) return convertChance(toGo);
  if (down === 2) return Math.min(0.93, 0.1 + 0.45 * convertChance(toGo) + 0.55 * convertChance(Math.max(1, toGo - 5)));
  return Math.max(0.35, Math.min(0.88, 0.69 - (toGo - 10) * 0.02));
}
// What this exact spot is worth with t seconds left: this down and distance, not just the yard line.
export function worth(v, t = v.t, to = v.to, toD = v.toD) {
  if (t <= 0) return ifItEnded(v);
  if (v.down === 1 && v.toGo === 10) return ours(v, t, v.lead, v.y, 'V', to, toD);
  const c = moveChains(v.down, v.toGo), snaps = Math.max(1, 4 - v.down), next = Math.max(0.01, t - 7), done = Math.max(0.01, t - 7 * snaps);
  return c * ours(v, next, v.lead, Math.min(99, v.y), 'C', to, toD) + (1 - c) * ours(v, done, v.lead, v.y, 'F', to, toD);
}
