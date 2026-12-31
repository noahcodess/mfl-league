// Which touchdown celebration a scorer does. Each game shuffles the list once, so every touchdown in it gets a different one
// until they've all been used, and a rewind or a replay always shows the same one. The team ones need enough teammates
// close enough to get there; a big man leaves the backflip to somebody else. S.tdNo: how many touchdowns came before this one.
import { rng } from './sceneCore.js';
import { TEAM_ACTS } from './celebTeam.js';
import { CROWD_HOME, CROWD_AWAY } from './sceneCrowd.js';

export const SOLO = ['griddy', 'spike', 'backflip', 'flex', 'moonwalk', 'handsUp', 'shuffle', 'kneeSlide', 'campfire', 'robot'];
export const TEAM = Object.keys(TEAM_ACTS), ALL = [...SOLO, ...TEAM];
const shuffled = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// How likely he is to celebrate at all (0 to 1). Down big, a touchdown doesn't feel like much: from 14 down it drops off, about 1 in 3 at 20 and 1 in 20 from 35 on. If his team has been
// scoring and they're on their way back, it comes right back up. S.streak: points in a row for his side before this one (PixelGame).
export function mood(S, side) {
  const a = S.play.after?.score; if (!a) return 1; const down = a[side === 'home' ? 'away' : 'home'] - a[side], base = down <= 14 ? 1 : down <= 20 ? 1 - ((down - 14) / 6) * 0.66 : down < 35 ? 0.34 - ((down - 20) / 15) * 0.29 : 0.05;
  return down < 35 && S.streak >= 7 ? Math.min(1, base + 0.2 + S.streak * 0.012) : base;
}
// etas: seconds until each teammate could be there, soonest first. down: he scored going to the ground (nothing at full speed then).
export function pickCelebration(S, c, etas, down) {
  if (S.forceCeleb) return S.forceCeleb;   // tests ask for one by name (pace.celeb)
  if (rng((S.gameSeed || 1) * 977 + S.play.n * 131)() > mood(S, c.side)) return 'quiet';
  const n = S.tdNo ?? S.play.n, list = [...ALL, ...(c.side === 'home' ? CROWD_HOME : [CROWD_AWAY[(S.gameSeed || 1) % 2]])], order = shuffled(list, rng((S.gameSeed || 1) * 31 + 5)), big = (c.p?.weight || 215) >= 265;
  const can = (k) => (CROWD_HOME.includes(k) || CROWD_AWAY.includes(k) ? !down && !(big && k === 'leap') : TEAM_ACTS[k] ? !(down && k === 'bowling') && (etas[TEAM_ACTS[k].min - 1] ?? 99) < 2.7 : k === 'backflip' || k === 'kneeSlide' ? !down && !(big && k === 'backflip') : true);
  if (can(order[n % order.length])) return order[n % order.length];
  const alone = order.filter((k) => SOLO.includes(k) && can(k)); return alone[(n * 3 + 1) % alone.length];   // nobody close enough: he does one on his own
}
