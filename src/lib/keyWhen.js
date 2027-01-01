// Which snaps go to a coach. The engine measures what's riding on every snap (stakes, keyMoment: how much the chance to win swings if it works or doesn't), and the bigger it is the surer a
// coach gets asked. The further apart the teams are, the less anything can change, so it slows down from 3 possessions on and hardly ever happens at 5. Same play, same answer, every time.
const SNAPS = ['run', 'pass', 'sack', 'punt', 'fg', 'penalty'], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const roll = (play, salt) => { let h = (play.n * 7919 + play.before.quarter * 104729 + salt) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d) >>> 0; h = Math.imul(h ^ (h >>> 12), 0x297a2d39) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
const real = (play) => play && !play.rush && (SNAPS.includes(play.kind) || play.scramble);   // never a no-huddle snap (there's no time to ask). Kickoffs, tries, kneels and spikes aren't theirs to call

// How many possessions apart they are, and how much that leaves: 1 up to 2 possessions, then less and less.
export const possessions = (play) => Math.ceil(Math.abs(play.before.score.home - play.before.score.away) / 8);
const LEFT = [1, 1, 1, 0.5, 0.25, 0.07], alive = (play) => LEFT[Math.min(5, possessions(play))];
const spot = (b) => (b.ballOn >= 80 ? 0.14 : 0) + (b.quarter === 4 ? 0.08 : 0) + ((b.quarter === 2 || b.quarter === 4) && b.clock <= 120 ? 0.1 : 0);   // in the red zone, in the 4th, and as a half runs out

// The offense's coach: every real 4th down choice, most 3rd downs, and a good share of the early downs. Never an obvious punt.
export function isCoachMoment(play) {
  if (!real(play)) return false; const b = play.before, big = play.stakes || 0;
  if (b.quarter >= 5) return b.down >= 3 || roll(play, 0) < 0.85;
  if (b.down === 4) return big >= 0.03 && roll(play, 0) < Math.sqrt(alive(play)) + 0.02;
  return roll(play, 0) < alive(play) * clamp((b.down === 3 ? 0.8 : b.down === 2 ? 0.5 : 0.37) + big * 1.1 + spot(b), 0, 0.97);
}
// The defense's coach: a lot rarer, mostly 3rd downs and 4th downs they go for. It doesn't matter whether the offense's coach was asked. The offense has to run a real play (useKeyPlay makes sure).
export function isDefenseMoment(play) {
  if (!real(play)) return false; const b = play.before, big = play.stakes || 0;
  if (b.quarter >= 5) return roll(play, 977) < (b.down >= 3 ? 0.7 : 0.35);
  return roll(play, 977) < alive(play) * clamp((b.down === 4 ? 0.6 : b.down === 3 ? 0.3 : b.down === 2 ? 0.1 : 0.06) + big * 0.55 + spot(b) * 0.6, 0, 0.8);
}
