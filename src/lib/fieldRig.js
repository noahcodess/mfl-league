// The skeleton: bends the player art (playerArt.js) at the waist, shoulders, elbows, hips and knees into any pose from the book
// (fieldPoses.js), draws his number upright on his chest, puts a dark outline around him, and plants the lowest foot (or
// hand, in a 3-point stance) on the ground. The officials (refArt) bend the same way.
import { playerArt, numberPixels } from './playerArt.js';
import { sheet, stamp, num, tone } from './pixelPiece.js';
import { POSES, TUCKED, GROUND_HANDS, SEATED, carryOf } from './fieldPoses.js';
import { ballPiece } from './ballArt.js';
import { INK } from './uniformDraw.js';

export { POSES };
const rad = (d) => (d * Math.PI) / 180, rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];
const DARK = num(INK), FARM = 1, FLEG = 2, FFOOT = 3, BODY = 4, NLEG = 5, NFOOT = 6, NARM = 7, NHAND = 8, FHAND = 9, BALL = 10;
const ARM = new Set([NARM, NHAND]);   // the arm that goes around the man in front of him
const poseOf = (name, frame) => { if (Array.isArray(name)) return name; const list = POSES[name] || POSES.stand; return list[frame % list.length]; };

// A pose partway between two others (k: 0 to 1), so he moves from one to the next instead of popping.
export const between = (a, fa, b, fb, k) => { const p = poseOf(a, fa), q = poseOf(b, fb); return Array.from({ length: 11 }, (_, i) => (p[i] || 0) + ((q[i] || 0) - (p[i] || 0)) * k); };

// Builds one frame (poseName: a name in POSES, or the numbers themselves; sit: he's sitting or lying, so the lowest part of
// him is on the ground, not just his feet; as: whose hands hold the ball when the numbers are in between two poses).
// Returns a canvas with footX/footY (where he meets the ground), mid (the middle of his body), hand/hand2 (his near and far hand, for
// carrying the ball) and res (how big one of its pixels is).
// opt.ball: he has the ball, so it's drawn in his arms: in front of his body, under the arm that's holding it. opt.front: he's facing the camera. opt.arm: only his near arm (it's
// drawn again over the man he's tackling, so he really has his arms around him).
export function rigFrame(look, poseName, frame, face, sit = false, as = poseName, opt = {}) {
  const rigs = (look.rig ||= {}), art = rigs[face] || (rigs[face] = playerArt(look, face)), res = art.res || 1, big = 1 / res;
  let [tilt, nu, nf, fu, ff, nt, ns, ft, fs, lift = 0, ext = 0] = poseOf(poseName, frame); const carry = opt.ball ? carryOf(as) : null;
  if (carry === 'tuck' && !TUCKED.has(as)) { fu = 22; ff = 122; } else if (carry === 'near') { nu = -36; nf = 96; }
  const hip = art.body.pivot, ab = rad(tilt), limb = (deg) => rad(-deg);
  const S = sheet(Math.round(112 * big), Math.round(116 * big), Math.round(56 * big - hip[0]), Math.round(66 * big - hip[1])), onBody = (p) => add2(hip, rot(sub2(p, hip), ab));
  const elbow = (U, du, at) => add2(at, rot(sub2(U.end, U.pivot), limb(du))), handOf = (F, df, el) => add2(el, rot(sub2(F.end, F.pivot), limb(df)));
  const armAt = (U, F, du, df, at, t1, t2, before) => { stamp(S, U, limb(du), at, t1); const el = elbow(U, du, at); before?.(el); stamp(S, F, limb(df), el, t2); if (!ext || df < 125) return handOf(F, df, el);
    const a = limb(df), out = add2(el, [-Math.sin(a) * ext * big, Math.cos(a) * ext * big]); stamp(S, F, a, out, t2); return handOf(F, df, out); };   // ext: reaching as high as he can, up over his helmet
  const ball = (at, deg) => stamp(S, ballPiece(), rad(deg), at, BALL), inArm = (el, h, df) => { const a = limb(df), n = 4.6 * Math.min(1, art.res ? 1 : 0.67); ball([el[0] * 0.55 + h[0] * 0.45 - Math.cos(a) * n, el[1] * 0.55 + h[1] * 0.45 - Math.sin(a) * n], 90 - df); };   // tucked: along his forearm, the arm over it
  const legAt = (T, C, dt, ds, at, t1, t2) => { stamp(S, T, limb(dt), at, t1); stamp(S, C, limb(ds), add2(at, rot(sub2(T.end, T.pivot), limb(dt))), t2); };
  const shoulder = onBody(art.nu.pivot), farAt = art.chest ? onBody(art.fu.pivot) : add2(shoulder, [-1, 0]), hand2 = armAt(art.fu, art.ff, fu, ff, farAt, FARM, FHAND);
  legAt(art.ft, art.fs, ft, fs, art.ft.pivot, FLEG, FFOOT); stamp(S, art.body, ab, hip, BODY);
  if (art.chest && art.number != null) {   // his number: always upright and never backwards, wherever his chest is
    const c = onBody(art.chest), cx = Math.round(c[0]) + S.ox, cy = Math.round(c[1]) + S.oy, C = look.colors, edge = num(tone(C.jersey, 0.5)), ink = num(C.numbers);
    for (const [dx, dy, fill] of numberPixels(art.number)) { const i = (cy + dy) * S.w + cx + (face < 0 ? -dx : dx); if (S.tag[i] === BODY) S.px[i] = fill ? ink : edge; }
  }
  legAt(art.nt, art.ns, nt, ns, art.nt.pivot, NLEG, NFOOT);
  const far = elbow(art.fu, fu, farAt), over = () => stamp(S, art.ff, limb(ff), far, NHAND);   // his front forearm again, now over the ball
  if (opt.front && ff < -20) { stamp(S, art.fu, limb(fu), farAt, NHAND); over(); }   // facing us with that arm across his body: it's in front of him
  if (carry === 'tuck') { inArm(far, hand2, ff); over(); } else if (carry === 'two') over();
  const hand = armAt(art.nu, art.nf, nu, nf, shoulder, NARM, NHAND, (el) => { const h = handOf(art.nf, nf, el); if (carry === 'near') inArm(el, h, nf); else if (carry === 'two') ball([(h[0] + hand2[0]) / 2, (h[1] + hand2[1]) / 2], -24); });
  if (carry === 'hand') ball(add2(hand, [1.5, -1]), -30);
  const g = finish(S, face, art.chest || look.armEdge, sit || SEATED.has(as), GROUND_HANDS.has(as), opt.arm ? ARM : null);
  const flip = ([x, y]) => [(face < 0 ? S.w - 1 - (x + S.ox) : x + S.ox) - g.x0 + 1, y + S.oy - g.y0 + 1], cv = g.cv;
  [cv.footX] = flip(hip); cv.footY = g.ground - g.y0 + 1 + lift * big; cv.mid = flip(add2(hip, rot([0, -11 * big], ab))); cv.hand = flip(hand); cv.hand2 = flip(hand2); cv.res = res;
  if (TUCKED.has(as)) cv.hand = cv.hand2;
  return cv;
}

// Outlines him, finds the ground, and copies just the part that's him onto a canvas (mirrored if he faces left).
function finish(S, face, armEdge, sit, hands, only) {
  const { w, h, px, tag } = S; let ground = -1, x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = tag[y * w + x]; if (!t) continue; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    const arm = t === NARM || t === FARM || t === NHAND || t === FHAND; if (t === FFOOT || t === NFOOT || (sit && !arm) || (hands && (t === NHAND || t === FHAND))) ground = y;
  }
  if (face < 0) [x0, x1] = [w - 1 - x1, w - 1 - x0];
  const W = x1 - x0 + 3, H = y1 - y0 + 3, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d'), im = ctx.createImageData(W, H), out = new Uint32Array(im.data.buffer), at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : tag[y * w + x]);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W; X++) {
    const xx = x0 + X - 1, x = face < 0 ? w - 1 - xx : xx, y = y0 + Y - 1, t = at(x, y), a = at(x - 1, y), b = at(x + 1, y), c = at(x, y - 1), d = at(x, y + 1);
    if (only && !only.has(t)) { if (only.has(a) || only.has(b) || only.has(c) || only.has(d)) out[Y * W + X] = DARK; continue; }
    if (!t) { if (a || b || c || d) out[Y * W + X] = DARK; continue; }
    // the near arm gets its own dark edge where it crosses his body, and the near leg where it crosses the other one
    const over = (n) => (t === BALL && (n === NHAND || n === NARM || n === FHAND)) || (armEdge && n >= NARM && n < FHAND && t < NARM) || (armEdge && (n === NLEG || n === NFOOT) && (t === FLEG || t === FFOOT));
    out[Y * W + X] = over(a) || over(b) || over(c) || over(d) ? DARK : px[y * w + x];
  }
  ctx.putImageData(im, 0, 0); return { cv, x0, y0, ground };
}
