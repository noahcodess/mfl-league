// The moves of every touchdown celebration, as key poses: [seconds to get into it, pose]. He glides from each pose to the
// next (or snaps, for the robot). lift: off the ground, x: a sidestep (both in sprite pixels). go: yards a second he travels
// the way he's facing, gy: toward the camera. Everything from `loop` on repeats. celebrations.js decides who does which.
import { FRONT0 as REST } from './frontRig.js';
import { SIDE0 as SREST } from './actSprite.js';

const F = (p = {}) => ({ v: 'f', ...p }), S = (p = {}) => ({ v: 's', ...p }), BK = (p = {}) => ({ v: 'b', ...p });
const both = (U, FA, more = {}) => F({ rU: U, rF: FA, lU: U, lF: FA, ...more });   // the same thing with both arms
const UP = { rU: 160, rF: 174, lU: 160, lF: 174, long: 1.6 }, FLEX = { rU: 98, rF: 208, lU: 98, lF: 208 };
const PUMP = [[0.2, F({ ...UP, lift: 6, rK: 3, lK: 3 })], [0.16, F({ ...UP, lean: 5 })], [0.2, F({ ...UP, lift: 6, rK: 3, lK: 3 })], [0.16, F({ ...UP, lean: -5 })]];   // hands up, bouncing
const swing = (s) => (s > 0 ? { rU: -18, rF: -44, lU: 52, lF: 30 } : { rU: 52, rF: 30, lU: -18, lF: -44 });   // both arms thrown to one side
const heel = (s, more = {}) => F({ ...swing(s), lean: s * 5, head: s * -5, x: s * 3, ...(s > 0 ? { rK: 6, rT: 16, rS: 24 } : { lK: 6, lT: 16, lS: 24 }), ...more });
const glide = (a) => S(a ? { tilt: 9, nu: 34, nf: 58, fu: -30, ff: 6, nt: 38, ns: -26, ft: -24, fs: -20, go: -1.25 } : { tilt: 9, nu: -30, nf: 6, fu: 34, ff: 58, nt: -24, ns: -20, ft: 38, fs: -26, go: -1.25 });
const KNEES = { nt: 16, ns: -88, ft: 6, fs: -88 };   // down on both knees

export const MOVES = {
  handsUp: { label: 'Hands up', loop: 1, keys: [[0.22, F(UP)], ...PUMP] },
  spike: { label: 'The spike', loop: 5, cues: [[0.5, 'spike']], keys: [[0.24, F({ rU: 158, rF: 192, lU: 60, lF: 40, lean: -12, lK: 5, long: 1.6 })], [0.18, F({ rU: 164, rF: 200, lU: 66, lF: 44, lean: -15, lK: 7, long: 1.6 })],
    [0.09, F({ rU: 20, rF: -26, lU: 34, lF: 40, lean: 15, rK: 3, lK: 3, long: 1.5 })], [0.3, F({ rU: 18, rF: -20, lU: 36, lF: 44, lean: 14, rK: 3, lK: 3, long: 1.4 })],
    [0.22, both(56, 112, { rK: 1, lK: 1 })], [0.24, both(50, 24, { rK: 2, lK: 2, head: -6 })], [0.24, both(54, 34, { head: 6 })]] },
  griddy: { label: 'The griddy', loop: 1, cues: [[0.02, 'toss']], keys: [[0.16, F()], ...[1, -1, 1, -1, 1, -1, 1, -1].flatMap((s) => [[0.11, heel(s, { gy: 0.7 })], [0.09, F({ ...swing(s), lean: s * 2, gy: 0.7 })]]),
    [0.2, both(66, 226, { lean: 6, rK: 1, lK: 1 })], [0.22, both(66, 226, { lean: -6, rK: 1, lK: 1 })], [0.22, both(66, 226, { lean: 6 })], [0.22, both(66, 226, { lean: -6 })]] },
  flex: { label: 'Flex', loop: 1, cues: [[0.02, 'toss']], keys: [[0.18, both(92, 92)], [0.18, F(FLEX)], [0.38, F({ ...FLEX, head: 12, rF: 214 })], [0.2, F(FLEX)], [0.38, F({ ...FLEX, head: -12, lF: 214 })],
    [0.2, both(70, 60)], [0.2, both(48, -46, { rK: 2, lK: 2 })], [0.16, both(44, -56, { rK: 3, lK: 3, head: 5 })], [0.16, both(48, -46, { rK: 2, lK: 2, head: -5 })], [0.3, both(44, -56, { rK: 3, lK: 3 })], [0.2, both(80, 86)]] },
  shuffle: { label: 'The shuffle', loop: 9, cues: [[2.02, 'spike']], keys: [[0.2, F()], ...[1, -1, 1].flatMap((s) => [[0.24, F({ rU: s > 0 ? 88 : 20, rF: s > 0 ? 92 : -40, lU: s > 0 ? 20 : 88, lF: s > 0 ? -40 : 92, x: -8 * s, lean: 7 * s, lift: 3, ...(s > 0 ? { rT: 26, rS: 18 } : { lT: 26, lS: 18 }) })], [0.14, F({ rU: 30, rF: 10, lU: 30, lF: 10, x: -8 * s })]]),
    [0.2, F({ rU: 160, rF: 178, lU: 40, lF: -30, rK: 7, lift: 6, long: 1.5 })], [0.26, F({ rU: 160, rF: 196, lU: 40, lF: -30, rK: 7, lean: -10, long: 1.6 })],
    [0.12, F({ rU: 20, rF: -26, lU: 40, lF: 40, lean: 14, rK: 3, lK: 3, long: 1.5 })], [0.28, F({ rU: 22, rF: -20, lU: 40, lF: 44, lean: 12, rK: 2, lK: 2 })], [0.2, F(UP)], ...PUMP.slice(0, 2)] },
  robot: { label: 'The robot', snap: 1, loop: 1, cues: [[0.02, 'toss']], keys: [[0.2, F()], [0.26, F({ rU: 90, rF: 178, lU: 90, lF: 4 })], [0.26, F({ rU: 90, rF: 178, lU: 90, lF: 4, lean: 8, head: -8 })], [0.26, F({ rU: 90, rF: 4, lU: 90, lF: 178, head: 8 })], [0.26, F({ rU: 90, rF: 4, lU: 90, lF: 178, lean: -8, head: 8 })],
    [0.26, both(90, 90, { rK: 3, lK: 3 })], [0.26, both(90, 4, { rK: 3, lK: 3, head: 10 })], [0.26, both(90, 178, { head: -10 })], [0.26, F({ rU: 40, rF: -50, lU: 90, lF: 90, lean: 8 })], [0.26, F({ rU: 90, rF: 90, lU: 40, lF: -50, lean: -8 })]] },
  campfire: { label: 'Too hot', loop: 2, cues: [[0.42, 'spin']], keys: [[0.24, both(18, -20, { rK: 5, lK: 5, lean: 4 })], [0.3, both(26, -34, { rK: 7, lK: 7 })], ...[1, -1, 1, -1].flatMap((s) => [[0.24, F({ rU: 34, rF: -30 + s * 8, lU: 34, lF: -30 - s * 8, rK: 7, lK: 7, head: s * 6 })]]),
    [0.2, both(62, 226, { rK: 7, lK: 7, head: 5 })], [0.3, both(62, 230, { rK: 7, lK: 7, head: -5 })]] },
  backflip: { label: 'Backflip', run: 1, loop: 6, cues: [[0.62, 'toss']], keys: [[0.12, S({ tilt: 10, nu: 60, nf: 80, fu: 50, ff: 70, nt: 20, ns: -10, ft: -15, fs: -30 })], [0.16, S({ tilt: 32, nu: -50, nf: -40, fu: -44, ff: -34, nt: 58, ns: -34, ft: 46, fs: -40 })],
    [0.3, S({ tilt: 6, nu: 120, nf: 130, fu: 112, ff: 126, nt: 88, ns: -22, ft: 80, fs: -30, lift: 40, turn: 175 })], [0.3, S({ tilt: 10, nu: 70, nf: 90, fu: 62, ff: 82, nt: 40, ns: -20, ft: 30, fs: -26, lift: 2, turn: 360 })],
    [0.14, S({ tilt: 30, nu: 60, nf: 70, fu: 50, ff: 64, nt: 60, ns: -36, ft: 44, fs: -44, turn: 360 })], [0.24, F(UP)], ...PUMP] },
  kneeSlide: { label: 'Knee slide', run: 1, loop: 3, cues: [[0.5, 'toss']], keys: [[0.16, S({ tilt: 8, nu: 60, nf: 80, fu: 50, ff: 70, nt: 50, ns: -40, ft: 10, fs: -80 })], [0.16, S({ ...KNEES, tilt: -18, nu: 104, nf: 112, fu: -78, ff: -64 })], [0.55, S({ ...KNEES, tilt: -26, nu: 112, nf: 122, fu: -86, ff: -72 })],
    [0.24, S({ ...KNEES, tilt: 2, nu: 92, nf: 196, fu: 86, ff: 190 })], [0.24, S({ ...KNEES, tilt: -8, nu: 100, nf: 206, fu: 94, ff: 200 })], [0.24, S({ ...KNEES, tilt: 2, nu: 92, nf: 196, fu: 86, ff: 190 })], [0.3, S({ ...KNEES, tilt: -16, nu: 160, nf: 172, fu: 30, ff: 100 })], [0.4, S({ ...KNEES, tilt: -18, nu: 166, nf: 176, fu: 30, ff: 100 })]] },
  moonwalk: { label: 'The moonwalk', loop: 1, cues: [[0.02, 'toss']], keys: [[0.2, S()], ...[1, 0, 1, 0, 1, 0].map((a) => [0.3, glide(a)]), [0.1, F({ rU: 60, rF: 40, lU: 60, lF: 40, lift: 2 })], [0.1, BK({ rU: 50, rF: 20, lU: 50, lF: 20, lift: 3 })], [0.1, F({ rU: 60, rF: 40, lU: 60, lF: 40, lift: 2 })],
    [0.22, F({ rU: 82, rF: 214, lU: 30, lF: 60, lean: 8, lK: 4, lT: 10 })], [0.42, F({ rU: 82, rF: 218, lU: 34, lF: 66, lean: 10, lK: 4, lT: 10 })]] },
  // the parts players take in the team ones, and what the rest of the team does around him
  hype: { loop: 0, keys: PUMP },
  clap: { loop: 0, keys: [[0.15, both(50, -46, { rK: 1 })], [0.15, both(58, 2, { lK: 1, lift: 1 })]] },
  fists: { loop: 0, keys: [[0.2, F({ rU: 156, rF: 176, lU: 30, lF: -40, long: 1.5, lift: 3 })], [0.2, F({ rU: 100, rF: 190, lU: 30, lF: -40 })]] },
  wave: { loop: 0, keys: [[0.22, F({ rU: 140, rF: 170, lU: 20, lF: 20, long: 1.5 })], [0.22, F({ rU: 120, rF: 210, lU: 20, lF: 20, long: 1.4 })]] },   // calling the others over
  bump: { loop: 5, keys: [[0.2, S({ tilt: 26, nu: -44, nf: -30, fu: -38, ff: -24, nt: 52, ns: -30, ft: 40, fs: -38 })], [0.24, S({ tilt: -8, nu: 120, nf: 150, fu: 110, ff: 142, nt: 20, ns: -30, ft: -10, fs: -50, lift: 26, go: 2.6 })], [0.08, S({ tilt: -18, nu: 132, nf: 160, fu: 122, ff: 152, nt: 26, ns: -40, ft: -6, fs: -56, lift: 27 })],
    [0.24, S({ tilt: 4, nu: 70, nf: 90, fu: 60, ff: 80, nt: 20, ns: -10, ft: -10, fs: -30, go: -2.2 })], [0.12, S({ tilt: 24, nu: 40, nf: 60, fu: 30, ff: 50, nt: 50, ns: -30, ft: 36, fs: -40 })], ...PUMP] },
  bowl: { loop: 7, keys: [[0.3, S({ tilt: 6, nu: 70, nf: 150, fu: 66, ff: 144 })], [0.4, S({ tilt: 4, nu: 66, nf: 146, fu: 62, ff: 140 })], [0.3, S({ tilt: 26, nu: -72, nf: -66, fu: 60, ff: 70, nt: 30, ns: -10, ft: -20, fs: -40, go: 1.4 })], [0.14, S({ tilt: 44, nu: 56, nf: 48, fu: -40, ff: -30, nt: 66, ns: 2, ft: -44, fs: -70, go: 1.2 })],
    [0.16, S({ tilt: 34, nu: 130, nf: 140, fu: -44, ff: -30, nt: 62, ns: 0, ft: -44, fs: -70 })], [0.5, S({ tilt: 30, nu: 136, nf: 148, fu: -44, ff: -30, nt: 60, ns: 0, ft: -44, fs: -70 })], [0.2, F(FLEX)], ...PUMP] },
  pin: { loop: 0, keys: [[0.3, both(2, 0, { lean: 3 })], [0.3, both(2, 0, { lean: -3 })]] },
  row: { loop: 1, keys: [[0.3, S({ sit: 1, tilt: 10, nu: 60, nf: 84, fu: 56, ff: 80, nt: 80, ns: 62, ft: 74, fs: 54 })], [0.42, S({ sit: 1, tilt: 34, nu: 78, nf: 84, fu: 74, ff: 80, nt: 96, ns: 40, ft: 90, fs: 32 })], [0.46, S({ sit: 1, tilt: -26, nu: 4, nf: 96, fu: 0, ff: 92, nt: 76, ns: 72, ft: 70, fs: 64 })]] },
  photoStar: { loop: 5, keys: [[0.2, F({ rU: 100, rF: 104, lU: 100, lF: 104, rK: 6, lK: 6 })], [0.75, both(102, 108, { rK: 6, lK: 6, head: 4 })], [0.14, F({ ...FLEX, rK: 6, lK: 6 })], [0.7, F({ ...FLEX, rK: 6, lK: 6, head: -5 })], [0.14, F({ rU: 160, rF: 178, lU: 34, lF: -44, rK: 4, lK: 4, long: 1.5 })], [0.7, F({ rU: 160, rF: 178, lU: 34, lF: -44, rK: 4, lK: 4, long: 1.5, head: 6 })]] },
  photoA: { loop: 5, keys: [[0.2, both(34, -62)], [0.75, both(34, -62, { head: -5 })], [0.14, F(FLEX)], [0.7, F({ ...FLEX, head: 6 })], [0.14, F(UP)], [0.7, F({ ...UP, lean: 4 })]] },
  photoB: { loop: 5, keys: [[0.2, F({ rU: 60, rF: -54, lU: 14, lF: 6 })], [0.75, F({ rU: 60, rF: -54, lU: 14, lF: 6, lean: 6 })], [0.14, F({ rU: 40, rF: -56, lU: 120, lF: 124 })], [0.7, F({ rU: 40, rF: -56, lU: 120, lF: 124, lean: 5 })], [0.14, F({ rU: 160, rF: 178, lU: 34, lF: -44, long: 1.5 })], [0.7, F({ rU: 160, rF: 178, lU: 34, lF: -44, long: 1.5, lean: -4 })]] },
};
const JUMPY = new Set(['v', 'sit', 'arms', 'go', 'gy']);

// The pose `name` is in, el seconds after it started. Returns { pose, go, gy, lift, x }.
export function moveAt(name, el) {
  const m = MOVES[name], K = m.keys, lens = K.map(([d]) => d), head = lens.slice(0, m.loop).reduce((a, b) => a + b, 0), body = lens.slice(m.loop).reduce((a, b) => a + b, 0);
  let t = Math.max(0, el), i = 0, first = true; if (t >= head + body) { t = head + ((t - head) % body); first = false; }
  while (i < K.length - 1 && t >= lens[i]) { t -= lens[i]; i++; }
  const to = K[i][1], prev = i === m.loop && !first ? K[K.length - 1][1] : i ? K[i - 1][1] : { v: to.v }, u = m.snap ? 1 : Math.min(1, t / lens[i]), e = u * u * (3 - 2 * u), out = {};
  if (prev.v !== to.v) return { pose: to, go: to.go || 0, gy: to.gy || 0, lift: to.lift || 0, x: to.x || 0 };   // turning around: a new view, no in-between
  for (const k of new Set([...Object.keys(prev), ...Object.keys(to)])) { if (JUMPY.has(k)) { out[k] = to[k]; continue; } const d = REST[k] ?? 0, a = prev[k] ?? (to.v === 's' ? SREST[k] : d) ?? 0, b = to[k] ?? (to.v === 's' ? SREST[k] : d) ?? 0; out[k] = k === 'lift' ? a + (b - a) * (b > a ? 1 - (1 - u) * (1 - u) : u * u) : a + (b - a) * e; }   // a jump leaves fast and lands fast
  return { pose: out, go: to.go || 0, gy: to.gy || 0, lift: out.lift || 0, x: out.x || 0 };
}
