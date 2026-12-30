// The plays that loop on the Home screen: a made-up game between two teams is played on the real engine, and the best looking plays are cut out of it (a deep catch first).
// Nothing here is a real result, and which teams it shows is random every time.
import { playGame } from './simGame.js';

const clean = (p) => !p.events.some((e) => ['flag', 'injury'].includes(e.type)) && !p.onside && ['run', 'pass', 'sack'].includes(p.kind);
const caught = (p) => p.kind === 'pass' && p.events.some((e) => e.type === 'catch' && e.result === 'catch') && !p.result.turnover;
const KINDS = [   // how good each kind of clip is: the first match from the top of every list makes the reel
  (p) => (caught(p) && p.result.td ? 40 + Math.min(45, p.result.gain) : 0),
  (p) => (p.kind === 'run' && (p.result.td || p.result.gain >= 12) ? 20 + Math.min(45, p.result.gain) + (p.result.td ? 10 : 0) : 0),
  (p) => (caught(p) && !p.result.td && p.result.gain >= 16 ? 20 + p.result.gain : 0),
  (p) => (p.kind === 'sack' ? 25 : p.kind === 'pass' && p.result.turnover ? 34 : 0),
];

// Up to 4 plays, one of each kind, from the best of the game.
export function homeReel(home, away, seed) {
  const plays = playGame(home, away, seed, { crowd: { fill: 0.9 } }).plays.filter(clean), used = new Set();
  return KINDS.map((score) => { const best = plays.filter((p) => !used.has(p.n)).map((p) => [score(p), p]).filter(([v]) => v > 0).sort((a, b) => b[0] - a[0])[0]?.[1]; if (best) used.add(best.n); return best; }).filter(Boolean);
}
export const shuffled = (list) => list.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map(([, x]) => x);
