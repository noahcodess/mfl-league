// Draws a player acting out a pose made on the spot (a touchdown celebration), instead of one of the named field poses:
// facing us or away (frontRig) or from the side (fieldRig), sitting, or turned over in the air. Each one is drawn once per
// player and kept, with the angles rounded a little so a dance that repeats costs nothing after its first time through.
import { frontRig, FRONT0 } from './frontRig.js';
import { rigFrame } from './fieldRig.js';

// The two kinds of pose. v: f (facing us), b (his back) or s (side on). Side angles work like fieldRig: hanging is 0 and
// limbs swing forward as they go up; n is the near arm or leg, f the far one. sit: his seat is on the grass. turn: how far he's flipped.
export const SIDE0 = { tilt: 2, nu: 6, nf: 14, fu: -4, ff: 10, nt: 5, ns: 0, ft: -5, fs: -2, sit: 0, turn: 0 };
const FK = Object.keys(FRONT0), SK = Object.keys(SIDE0), STEP = { sit: 1, arms: 1, long: 0.08, rK: 1, lK: 1, turn: 15 };
const round = (k, v) => { const s = STEP[k] || 4; return Math.round(v / s) * s; };

// Turned over in the air around the middle of his body; his feet stay the anchor, so standing up it matches the plain pose.
function flipped(img, deg) {
  const r = (deg * Math.PI) / 180, D = Math.ceil(Math.hypot(img.width, img.height)), c = document.createElement('canvas'); c.width = D; c.height = D;
  const px = img.footX, py = img.footY - 27, ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.translate(D / 2, D / 2); ctx.rotate(r); ctx.drawImage(img, -px, -py);
  const at = ([x, y]) => [D / 2 + (x - px) * Math.cos(r) - (y - py) * Math.sin(r), D / 2 + (x - px) * Math.sin(r) + (y - py) * Math.cos(r)];
  c.footX = D / 2; c.footY = D / 2 + 27; c.hand = at(img.hand); c.hand2 = at(img.hand2); return c;
}

const cache = new Map();
// look: his field look. pose: { v, ...angles }. face: 1 right, -1 left (side poses).
export function actSprite(look, pose, face = 1) {
  const side = pose.v === 's', keys = side ? SK : FK, base = side ? SIDE0 : FRONT0, q = keys.map((k) => round(k, pose[k] ?? base[k])), id = `${look.key}|${pose.v}|${side ? face : 1}|${q.join()}`;
  let c = cache.get(id); if (c) return c;
  if (side) { c = rigFrame(look, q.slice(0, 9), 0, face, !!q[9]); if (q[10] % 360) c = flipped(c, -q[10] * face); }   // a backflip goes over backward
  else c = frontRig(look, Object.fromEntries(keys.map((k, i) => [k, q[i]])), pose.v === 'b' ? 'back' : 'front');
  if (cache.size > 900) cache.clear();
  cache.set(id, c); return c;
}
