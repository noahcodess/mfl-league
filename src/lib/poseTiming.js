// When each picture of a move shows, and the in-betweens. Moves that happen once run through their pictures on a clock, moves
// that go on (blocking, hand fighting) sway back and forth, and every change from one pose to the next is blended over a tenth
// of a second. That's what keeps everybody from popping between pictures.
import { POSES, STRIDES } from './fieldPoses.js';
import { isTurned, FALL_FRAMES } from './fieldSprite.js';
import { JUKES, JUKE_TIMES } from './jukePoses.js';

const STEPS = 4, MELT = 0.11, FAST = 0.05;   // FAST: into a juke
// Seconds into the move that each picture is fully reached.
const ONCE = { peanut: [0.05, 0.14, 0.27], peanutHook: [0.05, 0.14, 0.27], pickup: [0.12, 0.34], jarred: [0.06, 0.2], lostit: [0.08, 0.26], spikeOver: [0.1, 0.27, 0.4], spikeChop: [0.07, 0.2, 0.32], spikeTwo: [0.11, 0.28, 0.42], spikeSide: [0.09, 0.24, 0.36], spikeDrop: [0.06, 0.18, 0.4], throw: [0.13, 0.33, 0.5], qbpat: [0.06, 0.15, 0.27], qbhitch: [0.06, 0.17, 0.3], trip: [0.09, 0.27, 0.46], truck: [0.07, 0.17, 0.36], shed: [0.1, 0.26], square: [0.05, 0.15], chop: [0.07, 0.17, 0.3], armover: [0.1, 0.27], pump: [0.12, 0.26], kick: [0.03, 0.09, 0.17, 0.34], swat: [0.08, 0.2], batjump: [0.1, 0.24, 0.46], battwo: [0.1, 0.24, 0.46], batswat: [0.12, 0.24, 0.36], batreach: [0.1, 0.32, 0.52], drop: [0.12, 0.55], jumpcut: [0.05, 0.12, 0.2], rockstep: [0.06, 0.16], hurdle: [0.12, 0.34], deadleg: [0.06, 0.15],
  slide: [0.08, 0.2, 0.36], fireout: [0.05, 0.16, 0.32], punch: [0.07, 0.2], rip: [0.08, 0.2, 0.34], tossref: [0.12, 0.26, 0.4], escape: [0.1, 0.24], faircatch: [0.14, 0.3] };
const SWAY = { wave: 6, block: 3.6, anchor: 2.6, driven: 3, drive: 5, swim: 3.4, rush: 3.6, jam: 5, jersey: 3.6, handsup: 5, hug: 4.4, hugB: 3, hugLow: 4, heldB: 3.4, qbready: 1.7, shuffle: 6, breakdown: 9, stutter: 10, stumble: 6, seal: 3, bull: 5, kickstep: 5.5, cheer: 2.6, track: 2, pancake: 2, hands: 8, shoulder: 8, highstep: 7, refarmjog: 0 };   // trips a second... and back
const FLIP = 0.36;

// a: the live player. pose: what he's doing. t: now. off: his own little head start (0 to 1), so nobody moves in step.
export function frameFor(a, pose, t, off) {
  const el = t - a.poseAt, n = POSES[pose]?.length || 1;
  if (STRIDES.has(pose)) return { frame: Math.floor((a.step || 0) * 2 + off * 16) & 15 };
  if (pose === 'held') return { frame: Math.floor((a.step || 0) / 2) & 3 };
  if (pose === 'flip') return { frame: Math.min(FALL_FRAMES - 1, Math.max(0, Math.floor((el / FLIP) * FALL_FRAMES))) };
  if (pose === 'overtop') return { frame: el < 0.12 ? 0 : el < 0.3 ? 1 : 2 };
  if (pose === 'copter') return { frame: Math.floor(el / 0.085) & 3 };
  if (pose === 'plant' || pose === 'plantc') return { frame: a.plantFoot > 0 ? 1 : 0 };   // cutting toward the camera plants the far foot
  if (pose === 'stiffrun') return { frame: Math.floor((a.step || 0) / 2) & 3 };
  if (pose === 'waveoff') return { frame: [0, 1, 2, 3, 3, 2, 1][Math.floor(el * 13) % 7] };   // both arms swinging across and out
  const T = ONCE[pose] || (a.juke && JUKES[pose] && JUKE_TIMES[a.juke.how]);
  if (T) {
    let i = 0; while (i < n - 1 && el >= T[i]) i++; if (!i || el >= T[n - 1]) return { frame: i };
    const k = Math.round(((el - T[i - 1]) / (T[i] - T[i - 1])) * STEPS) / STEPS; return k >= 1 ? { frame: i } : { frame: i, from: { pose, frame: i - 1, k } };
  }
  if (SWAY[pose] && n > 1) { const u = (Math.sin((t * SWAY[pose] * 0.5 + off * 2) * Math.PI * 2 * 0.5) + 1) / 2, k = Math.round(u * STEPS) / STEPS; return k <= 0 ? { frame: 0 } : k >= 1 ? { frame: 1 } : { frame: 1, from: { pose, frame: 0, k } }; }
  return { frame: 0 };
}

// Blends out of whatever he was doing a moment ago.
export function melt(a, now, t) {
  const last = a.wore || (a.wore = { pose: now.pose, frame: now.frame, face: now.face, at: -9, was: null });
  if (last.pose !== now.pose) { last.was = last.face === now.face && !isTurned(last.pose) && !isTurned(now.pose) ? { pose: last.pose, frame: last.frame } : null; last.at = t; last.pose = now.pose; }
  last.frame = now.frame; last.face = now.face;
  const k = Math.ceil(((t - last.at) / (JUKES[now.pose] ? FAST : MELT)) * STEPS) / STEPS; if (last.was && k > 0 && k < 1) return { ...now, from: { ...last.was, k } };
  return now;
}
