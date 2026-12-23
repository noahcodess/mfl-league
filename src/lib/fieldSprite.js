// The on-field player in every pose. He only ever faces left or right with his chest to the camera, so his number always
// shows (playerArt draws him from his own height and weight, fieldRig bends him). Every picture is drawn once per player and
// reused, so a full game costs almost nothing.
import { HURT_TURN } from './hurtPoses.js';
import { frontRig } from './frontRig.js';
import { rigFrame, between } from './fieldRig.js';

const rad = (d) => (d * Math.PI) / 180;
// Turned over by deg around a point (px, py) that ends up at (footX, footY + drop): lying on the turf, diving, falling.
export function spun(img, deg, px, py, drop = 0) {
  const r = rad(deg), D = Math.ceil(Math.hypot(img.width, img.height)) * 2, c = document.createElement('canvas'), h = Math.ceil(D / 2); c.width = D; c.height = D;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.translate(h, h); ctx.rotate(r); ctx.drawImage(img, -px, -py);
  const at = ([x, y]) => [h + (x - px) * Math.cos(r) - (y - py) * Math.sin(r), h + (x - px) * Math.sin(r) + (y - py) * Math.cos(r)];
  c.footX = h; c.footY = h + drop / (img.res || 1); c.mid = at(img.mid); c.hand = at(img.hand); c.hand2 = at(img.hand2); c.res = img.res; return trim(c);
}
// Cuts away the empty edges (kept pictures stay small).
function trim(c) {
  const W = c.width, H = c.height, d = new Uint32Array(c.getContext('2d').getImageData(0, 0, W, H).data.buffer); let x0 = W, x1 = 0, y0 = H, y1 = 0;
  for (let i = 0; i < d.length; i++) if (d[i]) { const x = i % W, y = (i / W) | 0; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  const o = document.createElement('canvas'); o.width = Math.max(1, x1 - x0 + 1); o.height = Math.max(1, y1 - y0 + 1); o.getContext('2d').drawImage(c, -x0, -y0);
  o.low = y1 - y0; o.footX = c.footX - x0; o.footY = c.footY - y0; for (const k of ['mid', 'hand', 'hand2']) o[k] = [c[k][0] - x0, c[k][1] - y0]; o.res = c.res; return o;
}
const lying = (img, deg) => { const c = spun(img, deg, img.mid[0], img.mid[1]); c.footY = c.low - 1 / c.res; return c; };   // flat on the grass: the bottom of the picture is the ground
// Falling over: he turns around a point that slides from his feet (k 0) to his middle (k 1), so it starts at his feet and ends lying where he went down.
const tipped = (img, deg, k) => spun(img, deg, img.footX + (img.mid[0] - img.footX) * k, img.footY + (img.mid[1] - img.footY) * k, 7 * k);
const FALL = [14, 30, 48, 64, 78, 86];
const seated = (img, deg) => { const c = spun(img, deg, img.mid[0], img.mid[1]); c.footY = c.low - 1; return c; };   // sitting up: his seat is on the grass

const HANDS_UP = [{ rU: 160, rF: 174, lU: 160, lF: 174 }, { rU: 150, rF: 168, lU: 150, lF: 168, rK: 2, lK: 2 }];   // hands up (frontRig)
const TURNED = {
  down: (l, f, s) => lying(rigFrame(l, 'stand', 0, s), 90 * s),
  downB: (l, f, s) => lying(rigFrame(l, 'kneel', 0, s), -90 * s),                                  // flat on his back, a knee up
  downS: (l, f, s) => rigFrame(l, 'slide', 2, s),                                                   // where a slide ends
  fallF: (l, f, s) => tipped(rigFrame(l, 'reach', 0, s), FALL[f] * s, f / 5),                       // pitching forward, hands out to break the fall
  fallB: (l, f, s) => tipped(rigFrame(l, 'driven', f & 1, s), -FALL[f] * s, f / 5),                 // going over backward
  rocked: (l, f, s) => tipped(rigFrame(l, 'driven', 0, s), -40 * s, 0.5),                           // blown up off his feet
  flip: (l, f, s) => tipped(rigFrame(l, 'stumble', 0, s), [40, 85, 130, 175, 220, 255][f] * s, 1),    // his feet cut out from under him: head over heels
  dive: (l, f, s) => tipped(rigFrame(l, 'tackle', 0, s), 42 * s, 0.6),
  layout: (l, f, s) => tipped(rigFrame(l, 'layout', 0, s), 66 * s, 0.9),                            // flying through the air
  pancake: (l, f, s) => lying(rigFrame(l, 'pancake', f, s), 30 * s),                                // on top of the man he just flattened
  cheer: (l, f) => frontRig(l, HANDS_UP[f % 2]),
};
const cache = new Map(); let held = 0;
// look: { key, colors (the game uniform), face (portrait looks), number, drip, design, frame, logo }. pose: any name in the
// pose book, plus down, fallen and flying ones. face: 1 right, -1 left. from: { pose, frame, k }: still on his way out of another pose.
export function sprite(look, pose, frame, face, from = null) {
  const k = `${look.key}|${pose}|${frame}|${face}${from ? `|${from.pose}|${from.frame}|${from.k}` : ''}`;
  let c = cache.get(k); if (c) return c;
  if (TURNED[pose]) c = TURNED[pose](look, frame, face);
  else if (HURT_TURN[pose]) c = (pose === 'hurtAnkle' ? seated : lying)(rigFrame(look, pose, frame, face), HURT_TURN[pose] * face);   // hurt, down on the field (hurtPoses)
  else c = from ? rigFrame(look, between(from.pose, from.frame, pose, frame, from.k), 0, face, false, pose) : rigFrame(look, pose, frame, face);
  held += c.width * c.height; if (held > 3e7) { cache.clear(); held = c.width * c.height; }   // about 120 MB of pictures at most
  cache.set(k, c); return c;
}
export const FALL_FRAMES = FALL.length;
export const isTurned = (pose) => !!TURNED[pose] || !!HURT_TURN[pose];
