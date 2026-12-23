// The skeleton: bends the player art (playerArt.js) at the waist, shoulders, elbows, hips and knees to make
// every pose, then plants the lowest foot (or hand, in a 3-point stance) on the ground. Angles are in degrees: the body
// tilts forward when positive; a limb hanging straight down is 0 and swings forward (toward where he faces) when positive.
import { playerArt, numberPixels } from './playerArt.js';
import { shade } from './pixels.js';
import { INK } from './uniformDraw.js';

// [tilt, near upper arm, near forearm, far upper arm, far forearm, near thigh, near shin, far thigh, far shin, lift]
const P = (...a) => a;
// (the near arm swings behind him more than across him, so it never hides his number)
const RUN = [P(12, -46, -8, 48, 104, 52, 4, -36, -84), P(14, -18, 22, 20, 74, 20, -48, 4, -14), P(12, 8, 34, -34, 20, -36, -84, 52, 4), P(14, -14, 20, 12, 70, 4, -14, 20, -48)];
const mid = (a, b) => a.map((v, i) => (v + (b[i] ?? 0)) / 2), eight = (l) => l.flatMap((f, i) => [f, mid(f, l[(i + 1) % l.length])]);   // 8 frames to a stride
const gait = (tilt, k) => eight(RUN).map((f) => [f[0] + tilt, ...f.slice(1).map((v) => v * k)]), JOG = gait(-7, 0.66), SPRINT = gait(9, 1.14);
const tuck = (f) => [f[0], f[1], f[2], 22, 122, ...f.slice(5)];                  // ball tucked high in the front arm, his number clear
const ear = (f) => [f[0] - 4, -100, 175, 50, 140, ...f.slice(5)];                  // ball up by his ear
export const POSES = {
  stand: [P(2, 6, 14, -4, 10, 5, 0, -5, -2)],
  run: eight(RUN), carry: eight(RUN).map(tuck), jog: JOG, jogc: JOG.map(tuck), sprint: SPRINT, sprintc: SPRINT.map(tuck),   // easing along, running, and flat out
  olset: [P(56, -46, 14, 8, 4, 84, -20, 50, -45)],          // 3-point stance: hand down, back flat
  dlset: [P(60, -40, 20, 4, 0, 80, -30, 40, -55)],
  qbset: [P(14, 4, 76, 20, 84, 25, -20, 10, -20)],          // hands ready for the snap
  rbset: [P(30, -4, 30, 26, 0, 50, -28, 34, -30)],          // hands on his knees
  wrset: [P(20, -34, 16, 24, 80, 42, -14, -30, -44)],       // staggered, ready to release
  cbset: [P(18, -16, 40, 26, 70, 40, -28, 16, -36)],
  lbset: [P(24, -12, 40, 30, 50, 46, -28, 26, -34)],
  qbready: [ear(P(8, 0, 0, 0, 0, 15, -5, -15, -15))],
  qbdrop: [ear(P(12, 0, 0, 0, 0, 30, -10, 0, -30)), ear(P(12, 0, 0, 0, 0, 0, -30, 30, -10))],
  throw: [P(-8, -120, 190, 70, 80, 30, 0, -30, -30), P(20, 150, 120, 20, 30, 20, -10, -40, -60), P(28, 60, 20, -10, 30, 15, -15, -45, -70)],
  block: [P(28, 75, 80, 70, 85, 40, -20, -10, -40), P(32, 85, 88, 80, 85, 35, -25, -15, -35)],
  anchor: [P(8, 65, 75, 60, 80, 25, -5, -30, -35), P(10, 70, 80, 64, 78, 28, -8, -26, -38)],
  driven: [P(-12, 55, 95, 50, 90, -10, -20, 30, 5), P(-16, 50, 100, 46, 95, -14, -24, 26, 0)],
  drive: [P(45, 90, 92, 85, 90, 55, -15, -35, -70), P(48, 92, 90, 88, 92, 40, -25, -20, -60)],
  swim: [P(30, 165, 200, 80, 95, 50, -15, -30, -60), P(34, 120, 60, 60, 90, 40, -20, -35, -65)],
  rush: [P(40, 85, 90, 80, 92, 45, -10, -35, -65), P(38, 88, 92, 84, 90, 30, -25, -15, -40)],
  catch: [P(0, 150, 165, 145, 160, 15, -5, -10, -25, 1)],
  reach: [P(10, 80, 100, 75, 95, 30, -5, -20, -40)],
  drop: [P(-4, 60, 40, 50, 30, 15, -5, -10, -25), P(-6, 165, 250, 160, 245, 5, 0, -5, -2)],
  cut: [P(24, -46, 0, 54, 96, 62, 22, -44, -62)],
  juke: [P(-8, -50, -10, 30, 118, 62, 24, -48, -56)],
  stiff: [P(16, -8, 78, 94, 94, 52, 4, -36, -80)],
  kick: [P(-5, -40, -30, 60, 80, -45, -70, 10, 0), P(-15, -50, -40, 80, 100, 100, 95, 5, -5)],
  kneel: [P(5, 20, 70, 20, 70, 90, 0, 0, -90)],
  backpedal: [P(14, -20, 40, 26, 76, 40, -14, -8, -40), P(14, -8, 50, 18, 66, -8, -40, 40, -14)],
  cheer: [P(-4, 170, 175, 165, 170, 5, 0, -5, -2), P(-6, 160, 185, 175, 165, 10, -5, -10, -20, 3)],
  tackle: [P(40, 90, 95, 85, 90, 50, -10, -30, -70)],
  wrap: [P(32, 70, 140, 66, 135, 45, -10, -20, -55)],                      // arms around the carrier, driving through
  layout: [P(20, 100, 95, 95, 92, -20, -30, -45, -40)],                     // a full-out dive (drawn tipped forward)
  stumble: [P(38, 125, 60, -45, -15, 65, 35, -50, -85), P(44, 140, 80, -30, -5, 55, 20, -60, -95)],   // tripped up, arms out for balance
  pump: [P(-6, -110, 185, 60, 75, 28, 0, -28, -30), P(8, 70, 110, 40, 60, 24, -5, -32, -40)],         // the pump fake: cocks it, starts forward, holds
  // catches: the hands go where the ball is (sceneBall puts the ball between them)
  hands: [P(8, 80, 130, 74, 124, 45, 5, -30, -75), P(10, 80, 130, 74, 124, -30, -75, 45, 5)],         // in stride, hands out in front of his face
  shoulder: [P(14, 192, 212, 186, 206, 45, 5, -30, -75), P(14, 192, 212, 186, 206, -30, -75, 45, 5)], // over the shoulder: running away, hands up and back
  highpoint: [P(-6, 132, 150, 126, 144, 60, -35, 20, -60)],                                       // up in the air, both hands up (the jump itself is the scene's hop)
  onehand: [P(-2, 118, 132, -20, 12, 50, -25, 10, -45)],                                           // reaching up with one hand
  scoop: [P(40, 32, 16, 26, 12, 62, -10, -35, -70)],                                                  // a low ball, scooped off his shoe tops
  contest: [P(0, 138, 156, 70, 92, 45, -25, 5, -40)],                                              // a defender going up with him, arm in
  swat: [P(-2, 140, 162, 60, 80, 42, -25, 5, -40, 3), P(14, 92, 48, 60, 80, 42, -25, 5, -40, 2)],      // knocking it away: arm up, then chopping down through it
  stretch: [P(55, 96, 92, 40, 70, 70, 20, -40, -70)],
  // a cut: the near foot (frame 0) or the far foot (frame 1) planted wide out in front, body sunk and leaning into it
  plant: [P(-10, -50, -6, 40, 88, 60, 40, -30, -70), P(20, -20, 30, 50, 90, -44, -60, 60, 34)],                                                 // going down, the ball stretched out over the line
};
POSES.plantc = POSES.plant.map(tuck);   // the same cut with the ball tucked
POSES.breakdown = [P(28, -20, 44, 56, 92, 62, -40, 24, -55), P(30, -14, 50, 60, 94, 48, -45, 40, -50)];   // a tackler's ready stance: hips sunk, arms out, choppy feet
POSES.stutter = [P(14, 0, 0, 30, 60, 40, -30, 20, -40), P(16, 0, 0, 30, 60, 20, -40, 40, -30)].map(tuck);   // the runner's stutter steps, ball tucked
POSES.truck = [tuck(P(42, -62, -20, 78, 62, 55, 5, -30, -75))];                                              // lowering the shoulder into him
POSES.jam = [P(20, 95, 80, 50, 92, 40, -20, -15, -40), P(24, 55, 95, 98, 82, 30, -25, -10, -45)];                       // hand fighting at the line
POSES.shuffle = [P(20, -18, 42, 34, 76, 48, -30, 22, -38), P(20, -12, 46, 38, 80, 22, -38, 50, -28)];                    // low, feet moving, reading it
POSES.deadleg = [tuck(P(4, 0, 0, 55, 80, 70, -20, -20, -70)), tuck(P(10, 0, 0, 60, 85, 20, -80, 10, -10))];             // shows him a leg and takes it away
POSES.hurdle = [tuck(P(14, -40, 10, 60, 60, 84, 20, -30, -100)), tuck(P(22, -54, 0, 70, 50, 62, -10, -10, -96))];                 // up and over him
const TUCKED = new Set(['carry', 'jogc', 'sprintc', 'plantc', 'stutter', 'truck', 'deadleg', 'hurdle', 'juke']);
const GROUND_HANDS = new Set(['olset', 'dlset']);
const rad = (d) => (d * Math.PI) / 180;
const rot = ([x, y], a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]], sub2 = (a, b) => [a[0] - b[0], a[1] - b[1]];

// Paints one piece turned by angle a (radians) with its pivot at `at`. Inverse mapping keeps it gap-free.
export function paint(piece, a, at, out, tag) {
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  piece.px.forEach((_, k) => { const [x, y] = k.split(',').map(Number); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x + 1); y1 = Math.max(y1, y + 1); });
  const corners = [[x0, y0], [x1, y0], [x0, y1], [x1, y1]].map((p) => add2(at, rot(sub2(p, piece.pivot), a)));
  const bx0 = Math.floor(Math.min(...corners.map((c) => c[0]))), bx1 = Math.ceil(Math.max(...corners.map((c) => c[0])));
  const by0 = Math.floor(Math.min(...corners.map((c) => c[1]))), by1 = Math.ceil(Math.max(...corners.map((c) => c[1])));
  const c = Math.cos(a), s = Math.sin(a);
  for (let y = by0; y < by1; y++) for (let x = bx0; x < bx1; x++) {
    const rx = x + 0.5 - at[0], ry = y + 0.5 - at[1], sx = c * rx + s * ry + piece.pivot[0], sy = -s * rx + c * ry + piece.pivot[1];
    const col = piece.px.get(`${Math.floor(sx)},${Math.floor(sy)}`);
    if (col) out.push([x, y, col, tag]);
  }
}

// Builds one side-view frame (poseName: a name in POSES, or the numbers themselves; sit: he's sitting or lying, so the lowest
// part of him is on the ground, not just his feet). Returns a canvas with footX/footY (where his feet meet the ground) and hand/hand2 (canvas
// spots of his near and far hand, for carrying the ball).
export function rigFrame(look, poseName, frame, face, sit = false) {
  const rigs = (look.rig ||= {}), art = rigs[face] || (rigs[face] = playerArt(look, face));
  const list = Array.isArray(poseName) ? [poseName] : POSES[poseName] || POSES.stand, f = list[frame % list.length], [tilt, nu, nf, fu, ff, nt, ns, ft, fs, lift = 0] = f;
  const hip = art.body.pivot, pts = [], ab = rad(tilt);
  const shoulder = add2(hip, rot(sub2(art.nu.pivot, hip), ab)), limb = (deg) => rad(-deg);
  const armAt = (U, F, du, df, at) => { paint(U, limb(du), at, pts, 'arm'); const el = add2(at, rot(sub2(U.end, U.pivot), limb(du))); paint(F, limb(df), el, pts, 'hand'); return add2(el, rot(sub2(F.end, F.pivot), limb(df))); };
  const legAt = (T, S, dt, ds, at) => { paint(T, limb(dt), at, pts, 'leg'); const kn = add2(at, rot(sub2(T.end, T.pivot), limb(dt))); paint(S, limb(ds), kn, pts, 'foot'); };
  const hand2 = armAt(art.fu, art.ff, fu, ff, art.chest ? add2(hip, rot(sub2(art.fu.pivot, hip), ab)) : add2(shoulder, [-1, 0]));
  legAt(art.ft, art.fs, ft, fs, art.ft.pivot);
  const b0 = pts.length; paint(art.body, ab, hip, pts, 'body');
  if (art.chest && art.number != null) {   // his number: always upright and never backwards, wherever his chest is
    const on = new Set(pts.slice(b0).map(([x, y]) => `${x},${y}`)), c = add2(hip, rot(sub2(art.chest, hip), ab)), cx = Math.round(c[0]), cy = Math.round(c[1]), C = look.colors, edge = shade(C.jersey, 0.62);
    for (const [dx, dy, ink] of numberPixels(art.number)) { const x = cx + (face < 0 ? -dx : dx), y = cy + dy; if (on.has(`${x},${y}`)) pts.push([x, y, ink ? C.numbers : edge, 'body']); }
  }
  legAt(art.nt, art.ns, nt, ns, art.nt.pivot);
  const n0 = pts.length, hand = armAt(art.nu, art.nf, nu, nf, shoulder);
  let ground = -1e9, xmin = 1e9, xmax = -1e9, ymin = 1e9;
  pts.forEach(([x, y, , tag]) => { if (tag === 'foot' || (sit && tag !== 'hand' && tag !== 'arm') || (tag === 'hand' && GROUND_HANDS.has(poseName))) ground = Math.max(ground, y); xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); ymin = Math.min(ymin, y); });
  const cw = 92, ch = 88, ox = Math.round(cw / 2 - hip[0]), oy = ch - 3 - ground - lift * 2;
  const px = new Array(cw * ch).fill(null);
  pts.forEach(([x, y, c]) => { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < cw && Y < ch) px[Y * cw + (face < 0 ? cw - 1 - X : X)] = c; });
  const near = new Set();   // look.armEdge: the near arm gets its own dark edge where it crosses his body (the officials' bare arms)
  if (look.armEdge || art.chest) pts.slice(n0).forEach(([x, y]) => { const X = x + ox, Y = y + oy; if (X >= 0 && Y >= 0 && X < cw && Y < ch) near.add(Y * cw + (face < 0 ? cw - 1 - X : X)); });
  const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
  const ctx = cv.getContext('2d');
  for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
    const k = px[y * cw + x], i = y * cw + x;
    if (k && near.size && !near.has(i) && (near.has(i - 1) || near.has(i + 1) || near.has(i - cw) || near.has(i + cw))) { ctx.fillStyle = INK; ctx.fillRect(x, y, 1, 1); continue; }
    if (k) { ctx.fillStyle = k; ctx.fillRect(x, y, 1, 1); continue; }
    if ((x > 0 && px[y * cw + x - 1]) || (x < cw - 1 && px[y * cw + x + 1]) || (y > 0 && px[(y - 1) * cw + x]) || (y < ch - 1 && px[(y + 1) * cw + x])) { ctx.fillStyle = INK; ctx.fillRect(x, y, 1, 1); }
  }
  const flipX = (x) => (face < 0 ? cw - 1 - x : x);
  cv.footX = flipX(cw / 2); cv.footY = ch - 3 + lift * 0;
  cv.hand = [flipX(hand[0] + ox), hand[1] + oy]; cv.hand2 = [flipX(hand2[0] + ox), hand2[1] + oy]; if (TUCKED.has(poseName)) cv.hand = cv.hand2;
  return cv;
}
