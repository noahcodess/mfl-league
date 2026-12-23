// Momentum: a hidden tug of war between the teams, -1 (visitors rolling) to +1 (home rolling). Every play is judged once, right
// after it ends (feel): how much it really changed who's going to win (coachView), plus how it felt: a takeaway, a sack, a
// 4th down stop, a long strike, a kick run back. So a touchdown that ties it late moves everything and one when you're down 30
// hardly moves a thing. Good things in a row build on each other, an answer kills the other side's run, a timeout and
// halftime cool it off, and it always drifts back toward even (a hair toward the home team).
// What it does: the crowd rides it (stadiumPulse), and players play a touch better with it, the stars a touch more (lift).
// It can never take over a game: most snaps it's worth under half a rating point, never more than about one and a half, and a
// team already well ahead barely gets any of it, so a lead doesn't feed itself.
import { view, worth, afterScore, afterTouchdown } from './coachView.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), other = (side) => (side === 'home' ? 'away' : 'home');
// Where it settles when nothing is happening: a small home edge, bigger with a big loud crowd.
export const momentumBase = (G) => 0.02 + 0.04 * (G.crowdE || 0);
export const momentumStart = (G) => 0.06 + 0.04 * (G.crowdE || 0);

// Rating points for this player right now. stars: the better he is, the more of it he can use, and the less it hurts him.
export function lift(G, p) {
  const m = p.side === 'home' ? G.mom : -G.mom, size = Math.abs(m) - 0.1; if (!(size > 0)) return 0;   // small swings do nothing
  const star = clamp(((p.stars || 2) - 2) / 3, 0, 1), s = G.s, ahead = s ? s.score[p.side] - s.score[other(p.side)] : 0;
  if (m < 0) return -size * (1 - 0.5 * star) * (ahead <= -14 ? 0.4 : 1);
  return size * (0.9 + 0.8 * star) * (ahead >= 14 ? 0.3 : ahead >= 9 ? 0.6 : 1);
}

// The home team's chance to win from where the game stands now.
function homeChance(G) {
  const s = G.s, side = s.phase === 'kickoff' ? s.kicker : s.phase === 'pat' ? s.patSide : s.poss, v = view(G, side);
  const c = s.phase === 'kickoff' ? afterScore(v, v.t, v.lead) : s.phase === 'pat' ? afterTouchdown(v, v.t) : worth(v);
  return side === 'home' ? c : 1 - c;
}
// How a play feels, on top of what it was worth: [the side it lifts, how much].
function feeling(play) {
  const r = play.result, o = play.off, d = play.def, b = play.before, kick = play.events.find((e) => e.type === 'kick');
  if (play.crowdHit && play.kind === 'penalty') return ['home', 0.05];                         // the noise got to them
  if (play.onside) return play.headline === 'ONSIDE RECOVERED' ? [o, 0.14] : [d, 0.03];
  if (r.td && r.points) return [r.points.side, r.points.side === o && play.kind !== 'kickoff' ? 0.09 : 0.14];   // a score by the defense or on a return hits hardest
  if (r.safety) return [d, 0.12];
  if (r.turnover) return [d, 0.11];
  if (kick && !kick.good && (play.kind === 'fg' || play.kind === 'xp')) return [d, 0.06];
  if (play.kind === 'two') return r.points ? [o, 0.04] : [d, 0.04];
  if (play.kind === 'sack') return [d, b.down >= 3 ? 0.07 : 0.05];
  if (play.kind === 'punt') return b.down === 4 && play.drivePlays <= 3 ? [d, 0.04] : null;      // three and out
  if (play.flagged || !['run', 'pass'].includes(play.kind)) return null;
  if (b.down === 4 && r.firstDown) return [o, 0.08];
  if (r.gain >= 40) return [o, 0.1]; if (r.gain >= 20) return [o, 0.06];
  if (b.down === 3 && r.firstDown && b.toGo >= 7) return [o, 0.04];
  return play.kind === 'run' && r.gain <= -3 ? [d, 0.03] : null;
}

// After every play: work out who it lifted and by how much.
export function feel(G, play) {
  const s = G.s, base = momentumBase(G); G.driveN = G.driveOff === play.off ? (G.driveN || 0) + 1 : 1; G.driveOff = play.off; play.drivePlays = G.driveN;
  const was = G.chance ?? 0.5, now = s.ot ? was : homeChance(G), gut = feeling(play); G.chance = now; delete play.drivePlays;
  G.mom = base + (G.mom - base) * 0.96;                                                          // it drifts back every play
  const quiet = play.kind === 'xp' || (play.kind === 'kickoff' && !gut);                          // an ordinary kickoff moves nobody
  const real = quiet ? 0 : (now - was) * 0.9, felt = gut ? (gut[0] === 'home' ? gut[1] : -gut[1]) * 1.35 : 0;
  let push = Math.abs(real) > 0.02 || gut ? real + felt : 0; if (Math.abs(push) < 0.02) return;
  const alive = s.ot ? 1 : clamp(8 * was * (1 - was), 0.3, 1), dir = Math.sign(push), side = dir > 0 ? 'home' : 'away';
  push = Math.min(0.3, Math.abs(push)) * alive * (dir > 0 ? 1 + 0.3 * (G.crowdE || 0) : 1);        // a loud house lands the home team's moments harder
  const run = (G.roll ||= { side: null, n: 0 }); if (run.side === side) run.n += 1; else { if (dir * G.mom < -0.25) G.mom *= 0.75; G.roll = { side, n: 1 }; }   // an answer takes the air out of their run
  push *= 1 + 0.1 * Math.min(3, G.roll.n - 1);
  G.mom = clamp(G.mom + dir * push * (1 - 0.7 * Math.max(0, dir * G.mom)), -1, 1);                 // the further it's gone, the harder it is to push
}
// A break in the action settles everybody down: a timeout a little, the end of a quarter a little more, halftime a lot.
export function cool(G, keep) { const b = momentumBase(G); G.mom = b + (G.mom - b) * keep; }
