// The on-field player in every pose. He only ever faces left or right with his chest to the camera, so his number always
// shows (playerArt draws him from his own height and weight, fieldRig bends him). Every picture is drawn once per player and
// reused, so a full game costs almost nothing.
import { HURT_TURN } from './hurtPoses.js';
import { frontRig } from './frontRig.js';
import { rigFrame, between } from './fieldRig.js';
import { ballStyle } from './ballArt.js';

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
  o.low = y1 - y0; o.cutY = y0; o.footX = c.footX - x0; o.footY = c.footY - y0; for (const k of ['mid', 'hand', 'hand2']) o[k] = [c[k][0] - x0, c[k][1] - y0]; o.res = c.res; return o;
}
const lying = (img, deg) => { const c = spun(img, deg, img.mid[0], img.mid[1]); c.footY = c.low - 1 / c.res; return c; };   // flat on the grass: the bottom of the picture is the ground
// Falling over: he turns around a point that slides from his feet (k 0) to his middle (k 1), so it starts at his feet and ends lying where he went down.
const tipped = (img, deg, k) => spun(img, deg, img.footX + (img.mid[0] - img.footX) * k, img.footY + (img.mid[1] - img.footY) * k, 7 * k);
const FALL = [14, 30, 48, 64, 78, 86];
const seated = (img, deg) => { const c = spun(img, deg, img.mid[0], img.mid[1]); c.footY = c.low - 1; return c; };   // sitting up: his seat is on the grass

const rig = (l, pose, f, s, o) => rigFrame(l, pose, f, s, false, pose, o);
const HANDS_UP = [{ rU: 160, rF: 174, lU: 160, lF: 174 }, { rU: 150, rF: 168, lU: 150, lF: 168, rK: 2, lK: 2 }];   // hands up (frontRig)
const LET_GO = [-34, 8, 54, 92];   // both arms crossing low in front of him and sweeping out wide
const TURNED = {
  down: (l, f, s, o) => lying(rig(l, o.ball ? 'glance' : 'stand', 0, s, o), 90 * s),
  downB: (l, f, s, o) => lying(rig(l, 'kneel', 0, s, o), -90 * s),                                  // flat on his back, a knee up
  downS: (l, f, s, o) => rig(l, 'slide', 2, s, o),                                                   // where a slide ends
  fallF: (l, f, s, o) => tipped(rig(l, o.ball ? 'held' : 'reach', 0, s, o), FALL[f] * s, f / 5),                       // pitching forward, hands out to break the fall
  fallB: (l, f, s, o) => tipped(rig(l, o.ball ? 'heldB' : 'driven', f & 1, s, o), -FALL[f] * s, f / 5),                 // going over backward
  fallH: (l, f, s, o) => tipped(rig(l, 'hug', f > 2 ? 1 : 0, s, o), FALL[f] * s, f / 5),                    // going down with his arms around him
  downH: (l, f, s, o) => lying(rig(l, 'hug', 1, s, o), 82 * s),                                       // still holding on
  flatB: (l, f, s, o) => tipped(rig(l, 'flat', 0, s, o), -[20, 44, 66, 82, 92, 88][f] * s, f / 5),     // run over
  ankles: (l, f, s, o) => lying(rig(l, 'hugLow', f, s, o), 34 * s),                                   // on his belly, hanging on to a leg
  rocked: (l, f, s, o) => tipped(rig(l, 'driven', 0, s, o), -40 * s, 0.5),                           // blown up off his feet
  flip: (l, f, s, o) => tipped(rig(l, 'stumble', 0, s, o), [40, 85, 130, 175, 220, 255][f] * s, 1),    // his feet cut out from under him: head over heels
  dive: (l, f, s, o) => tipped(rig(l, 'tackle', 0, s, o), 42 * s, 0.6),
  spear: (l, f, s, o) => tipped(rig(l, 'spear', 0, s, o), 52 * s, 0.7),                                // diving at his legs
  layout: (l, f, s, o) => tipped(rig(l, 'layout', 0, s, o), 66 * s, 0.9),                            // flying through the air
  superman: (l, f, s, o) => tipped(rig(l, 'superman', 0, s, o), 70 * s, 0.9),                          // laid out flat, the ball in front of him
  divearm: (l, f, s, o) => tipped(rig(l, 'divearm', 0, s, o), 66 * s, 0.9),                            // one arm all the way out
  layone: (l, f, s, o) => tipped(rig(l, 'layone', 0, s, o), 62 * s, 0.9),
  overtop: (l, f, s, o) => tipped(rig(l, 'overtop', f, s, o), [16, 58, 96][f] * s, 0.9),               // up, over and headfirst
  copter: (l, f, s, o) => tipped(rig(l, 'stumble', f & 1, s, o), [70, 16, -74, -20][f] * s, 0.95),     // spun around in the air
  downR: (l, f, s, o) => lying(rig(l, 'superman', 0, s, o), 82 * s),               // face down with his arms still out
  smother: (l, f, s, o) => lying(rig(l, 'curl', 0, s, { ...o, ball: false }), 74 * s),               // curled up around a loose ball: nobody's getting that
  pancake: (l, f, s) => lying(rigFrame(l, 'pancake', f, s), 30 * s),                                // on top of the man he just flattened
  waveoff: (l, f) => frontRig(l, { rU: LET_GO[f], rF: LET_GO[f], lU: LET_GO[f], lF: LET_GO[f] }),
  cheer: (l, f) => frontRig(l, HANDS_UP[f % 2]),
};
const cache = new Map(); let held = 0;
// look: { key, colors (the game uniform), face (portrait looks), number, drip, design, frame, logo }. pose: any name in the
// pose book, plus down, fallen and flying ones. face: 1 right, -1 left. from: { pose, frame, k }: still on his way out of another pose.
// opt.ball: he's carrying it. opt.arm: just the arm he has around somebody.
export function sprite(look, pose, frame, face, from = null, opt = {}) {
  const k = `${look.key}|${pose}|${frame}|${face}${from ? `|${from.pose}|${from.frame}|${from.k}` : ''}${opt.ball ? `|${ballStyle()}` : ''}${opt.arm ? '|arm' : ''}`;
  let c = cache.get(k); if (c) return c;
  if (TURNED[pose]) { c = TURNED[pose](look, frame, face, opt); if (opt.arm) { const f = sprite(look, pose, frame, face); c.footY = f.footY + f.cutY - c.cutY; } }
  else if (HURT_TURN[pose]) c = (pose === 'hurtAnkle' ? seated : lying)(rigFrame(look, pose, frame, face), HURT_TURN[pose] * face);   // hurt, down on the field (hurtPoses)
  else c = from ? rigFrame(look, between(from.pose, from.frame, pose, frame, from.k), 0, face, false, pose, opt) : rigFrame(look, pose, frame, face, false, pose, opt);
  held += c.width * c.height; if (held > 3e7) { cache.clear(); held = c.width * c.height; }   // about 120 MB of pictures at most
  cache.set(k, c); return c;
}
export const FALL_FRAMES = FALL.length;
export const isTurned = (pose) => !!TURNED[pose] || !!HURT_TURN[pose];
