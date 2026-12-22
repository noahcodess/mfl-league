// Which touchdown celebration a scorer does. Each game shuffles the list once, so every touchdown in it gets a different one
// until they've all been used, and a rewind or a replay always shows the same one. The team ones need enough teammates
// close enough to get there; a big man leaves the backflip to somebody else. S.tdNo: how many touchdowns came before this one.
import { rng } from './sceneCore.js';
import { TEAM_ACTS } from './celebTeam.js';

export const SOLO = ['griddy', 'spike', 'backflip', 'flex', 'moonwalk', 'handsUp', 'shuffle', 'kneeSlide', 'campfire', 'robot'];
export const TEAM = Object.keys(TEAM_ACTS), ALL = [...SOLO, ...TEAM];
const shuffled = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// etas: seconds until each teammate could be there, soonest first. down: he scored going to the ground (nothing at full speed then).
export function pickCelebration(S, c, etas, down) {
  if (S.forceCeleb) return S.forceCeleb;   // tests ask for one by name (pace.celeb)
  const n = S.tdNo ?? S.play.n, order = shuffled(ALL, rng((S.gameSeed || 1) * 31 + 5)), big = (c.p?.weight || 215) >= 265;
  const can = (k) => (TEAM_ACTS[k] ? !(down && k === 'bowling') && (etas[TEAM_ACTS[k].min - 1] ?? 99) < 2.7 : k === 'backflip' || k === 'kneeSlide' ? !down && !(big && k === 'backflip') : true);
  if (can(order[n % ALL.length])) return order[n % ALL.length];
  const alone = order.filter((k) => !TEAM_ACTS[k] && can(k)); return alone[(n * 3 + 1) % alone.length];   // nobody close enough: he does one on his own
}
