// The on-field player in every pose. He only ever faces left or right with his chest to the camera, so his number always
// shows (playerArt draws him, fieldRig bends him). Big men are drawn wider and tall men get longer legs. Every pose is drawn
// once per player and reused, so a full game costs almost nothing.
import { HURT_TURN } from './hurtPoses.js';
import { frontRig } from './frontRig.js';
import { rigFrame } from './fieldRig.js';

// wide: extra pixels on each side of his body (0 slim, 1 average, 2 big, 3 huge). tall: extra pixels of leg (0 to 2).
export function buildOf(p) {
  const h = p.height || 73, w = p.weight || 215, bmi = (w / (h * h)) * 703;
  return { wide: bmi < 26.5 ? 0 : bmi < 30 ? 1 : bmi < 34 ? 2 : 3, tall: h >= 77 ? 2 : h >= 74 ? 1 : 0 };
}

export const STRIDES = new Set(['run', 'carry', 'jog', 'jogc', 'sprint', 'sprintc']);   // 8-frame running cycles
function turned(img, deg) { // lying on the turf (90) or diving (about 60)
  const r = (deg * Math.PI) / 180, w = Math.ceil(Math.abs(img.width * Math.cos(r)) + Math.abs(img.height * Math.sin(r))), h = Math.ceil(Math.abs(img.width * Math.sin(r)) + Math.abs(img.height * Math.cos(r)));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false;
  ctx.translate(w / 2, h / 2); ctx.rotate(r); ctx.drawImage(img, -img.width / 2, -img.height / 2);
  c.footX = w / 2; c.footY = Math.abs(deg) >= 80 ? h * 0.62 : h * 0.85; c.hand = Math.abs(deg) >= 80 ? [w / 2, c.footY - 3] : [w / 2 + 6 * Math.sign(deg), c.footY - 6]; c.hand2 = c.hand;   // a downed carrier keeps it tucked against him
  return c;
}

// Tipped over by deg, turning around a point that slides from his feet (deg 0) to his middle (k = 1), so a fall starts at
// his feet and ends with him lying where he went down.
function tipped(img, deg, k) {
  const r = (deg * Math.PI) / 180, D = Math.ceil(Math.hypot(img.width, img.height)) + 4, c = document.createElement('canvas'); c.width = D; c.height = D;
  const px = img.footX + (img.width / 2 - img.footX) * k, py = img.footY + (img.height * 0.56 - img.footY) * k;
  const ctx = c.getContext('2d'); ctx.imageSmoothingEnabled = false; ctx.translate(D / 2, D / 2); ctx.rotate(r); ctx.drawImage(img, -px, -py);
  const turn = ([x, y]) => [D / 2 + (x - px) * Math.cos(r) - (y - py) * Math.sin(r), D / 2 + (x - px) * Math.sin(r) + (y - py) * Math.cos(r)];
  c.footX = D / 2; c.footY = D / 2 + 6 * k; c.hand = turn(img.hand); c.hand2 = turn(img.hand2);
  return c;
}
const FALL = [22, 46, 68, 84];
const seat = (c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, at = (x, y) => d[(y * c.width + x) * 4 + 3];   // a sitting man's seat: the bottom of the sprite
  for (let y = c.height - 1; y > 0; y--) { const xs = []; for (let x = 0; x < c.width; x++) if (at(x, y)) xs.push(x); if (xs.length) { c.footY = y - 1; c.footX = xs[0] + (xs[xs.length - 1] - xs[0]) * 0.25; return; } } };

const HANDS_UP = [{ rU: 160, rF: 174, lU: 160, lF: 174, long: 1.6 }, { rU: 150, rF: 168, lU: 150, lF: 168, rK: 2, lK: 2, long: 1.5 }];   // hands up, joined at the shoulders (frontRig)
const cache = new Map();
// look: { key, colors (the game uniform), face (portrait looks), number, drip, design, wide, tall }. pose: any name in
// fieldRig POSES, plus down, fallen and flying ones. face: 1 right, -1 left.
export function sprite(look, pose, frame, face) {
  const k = `${look.key}|${pose}|${frame}|${face}`;
  let c = cache.get(k);
  if (!c) {
    if (pose === 'down') c = turned(rigFrame(look, 'stand', 0, face), 90 * face);
    else if (pose === 'downB') c = turned(rigFrame(look, 'kneel', 0, face), -90 * face);                       // flat on his back, a knee up
    else if (pose === 'fallF') c = tipped(rigFrame(look, 'reach', 0, face), FALL[frame] * face, frame / 3);   // pitching forward, hands out to break the fall
    else if (pose === 'fallB') c = tipped(rigFrame(look, 'driven', 1, face), -FALL[frame] * face, frame / 3);   // going over backward
    else if (pose === 'rocked') c = tipped(rigFrame(look, 'driven', 0, face), -40 * face, 0.5);              // blown up off his feet
    else if (pose === 'flip') c = tipped(rigFrame(look, 'stumble', 0, face), [40, 110, 180, 240][frame] * face, 1);   // his feet cut out from under him: head over heels
    else if (pose === 'dive') c = turned(rigFrame(look, 'tackle', 0, face), 50 * face);
    else if (pose === 'layout') c = turned(rigFrame(look, 'layout', 0, face), 72 * face);   // flying through the air
    else if (HURT_TURN[pose]) { c = turned(rigFrame(look, pose, frame, face), HURT_TURN[pose] * face); if (pose === 'hurtAnkle') seat(c); }   // hurt, down on the field (hurtPoses); sitting up sits on his seat
    else if (pose === 'cheer') c = frontRig(look, HANDS_UP[frame % 2], view);
    else c = rigFrame(look, pose, frame, face);
    cache.set(k, c);
  }
  return c;
}
