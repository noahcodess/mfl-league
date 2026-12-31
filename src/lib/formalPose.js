// The numbers behind a formal walk: where the hips, feet, knees and hands are at each moment, on a 32x56 body (feet on row 54). Drawn by formalSprite, moved around by stageActors.
export const FRAMES = 16, STRIDE = 11;   // drawings in one full walk (left step and right step), and how far it carries him across the stage
const TAU = Math.PI * 2, HIP = 40, FLOOR = 53, THIGH = 6.8, SHIN = 6.9;

// Two bones from (ax, ay) to (bx, by): the joint in the middle, bent toward `bend` (1 or -1).
export function joint(ax, ay, bx, by, l1, l2, bend) {
  const dx = bx - ax, dy = by - ay, d = Math.max(0.1, Math.min(l1 + l2 - 0.05, Math.hypot(dx, dy))), a = Math.atan2(dy, dx);
  const c = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  return [ax + Math.cos(a - c * bend) * l1, ay + Math.sin(a - c * bend) * l1];
}

// One foot, p = 0..1 through its step: on the floor it slides back under him exactly as fast as he moves (so it never skates), then it swings through. size: 1 = a full stride, less as he stops.
function foot(p, size) {
  const down = 0.6, reach = STRIDE * down * size;   // in pixels: the stage draws two of them per unit
  if (p < down) { const k = p / down; return { x: reach * (1 - 2 * k), up: 0, tip: k < 0.14 ? -1 : k > 0.8 ? 1 : 0 }; }   // heel first, toe last
  const k = (p - down) / (1 - down), s = k * k * (3 - 2 * k); return { x: reach * (2 * s - 1), up: Math.sin(k * Math.PI) * 2.6 * size, tip: k < 0.35 ? 1 : k > 0.8 ? -1 : 0 };
}

// He's turned to the right. near: the side closer to us.
export function walkPose(frame, size = 1) {
  const p = frame / FRAMES, near = foot(p, size), far = foot((p + 0.5) % 1, size), sink = Math.cos(p * 2 * TAU) * 0.55 * size, hip = HIP + 0.35 * size + sink;
  const leg = (f, x) => { const fx = x + f.x, fy = FLOOR - 1.6 - f.up, [kx, ky] = joint(x, hip, fx, fy, THIGH, SHIN, 1); return { hip: [x, hip], knee: [kx, ky], foot: [fx, FLOOR - f.up], ankle: [fx, fy], tip: f.tip }; };
  const swing = -near.x / (STRIDE * 0.6) * 0.38, sh = [12.5, 27.5 + sink];   // the arm goes with the other leg
  const el = [sh[0] + Math.sin(swing) * 7, sh[1] + Math.cos(swing) * 7], fore = swing + 0.16 + Math.max(0, swing) * 0.5;
  return { near: leg(near, 14.5), far: leg(far, 17), arm: { shoulder: sh, elbow: el, hand: [el[0] + Math.sin(fore) * 7, el[1] + Math.cos(fore) * 7] }, rise: Math.round(sink) };
}

// Facing us, the trophy in the hand on our right. up: 0 = held at his side, 1 = both hands over his head.
const mix = (a, b, k) => a + (b - a) * k, curve = (a, b, c, k) => mix(mix(a, b, k), mix(b, c, k), k);
export function frontHands(up) {
  const R = [curve(27, 29, 19, up), curve(35, 18, -3, up)], L = [curve(5, 0, 12, up), curve(40, 20, -3, up)], over = Math.max(0, (up - 0.55) / 0.45);
  return { right: R, left: L, cup: [mix(R[0], 15.5, over), mix(R[1], -3, over)] };
}
export const WALK_CUP = [25, 33];   // where the front hand carries it while he walks to the right
