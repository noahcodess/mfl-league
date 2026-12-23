// Draws a player acting out a pose made on the spot (a touchdown celebration), instead of one of the named field poses:
// facing us or away (frontRig) or from the side (fieldRig), sitting, or turned over in the air. Each one is drawn once per
// player and kept, with the angles rounded a little so a dance that repeats costs nothing after its first time through.
import { frontRig, FRONT0 } from './frontRig.js';
import { rigFrame } from './fieldRig.js';
import { spun } from './fieldSprite.js';

// The two kinds of pose. v: f (facing us), b (his back) or s (side on). Side angles work like fieldRig: hanging is 0 and
// limbs swing forward as they go up; n is the near arm or leg, f the far one. sit: his seat is on the grass. turn: how far he's flipped.
export const SIDE0 = { tilt: 2, nu: 6, nf: 14, fu: -4, ff: 10, nt: 5, ns: 0, ft: -5, fs: -2, sit: 0, turn: 0 };
const FK = Object.keys(FRONT0), SK = Object.keys(SIDE0), STEP = { sit: 1, arms: 1, long: 0.08, rK: 1, lK: 1, turn: 15 };
const round = (k, v) => { const s = STEP[k] || 4; return Math.round(v / s) * s; };

const cache = new Map();
// look: his field look. pose: { v, ...angles }. face: 1 right, -1 left (side poses).
export function actSprite(look, pose, face = 1) {
  const side = pose.v === 's', keys = side ? SK : FK, base = side ? SIDE0 : FRONT0, q = keys.map((k) => round(k, pose[k] ?? base[k])), id = `${look.key}|${pose.v}|${side ? face : 1}|${q.join()}`;
  let c = cache.get(id); if (c) return c;
  if (side) { c = rigFrame(look, q.slice(0, 9), 0, face, !!q[9]); if (q[10] % 360) { const up = c.footY - c.mid[1]; c = spun(c, -q[10] * face, c.mid[0], c.mid[1]); c.footY = c.mid[1] + up; } }   // a backflip goes over backward
  else c = frontRig(look, Object.fromEntries(keys.map((k, i) => [k, q[i]])));
  if (cache.size > 1500) cache.clear();
  cache.set(id, c); return c;
}
