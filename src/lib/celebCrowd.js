// The moves for touchdown celebrations with the crowd: the Lambeau leap with the guys bouncing underneath, and the visitors taunting everybody. Same format as celebMoves;
// sceneCrowd puts them together.
import { F, S, BK, both, UP } from './celebPose.js';

const KNEES = { nt: 78, ns: -4, ft: 70, fs: -12 }, LEG = (s) => (s > 0 ? { rK: 5, rT: 10, rS: -8 } : { lK: 5, lT: 10, lS: -8 });   // sitting up on the wall; a jogging step
const strut = (arms, n = 8) => Array.from({ length: n }, (_, i) => [0.15, F({ ...arms[i % arms.length], ...LEG(i % 2 ? 1 : -1), lift: i % 2 ? 2 : 0, head: i % 2 ? 9 : -5 })]);
const WAVE = [{ rU: 146, rF: 176, lU: 20, lF: -20, long: 1.4 }, { rU: 132, rF: 208, lU: 20, lF: -20, long: 1.4 }], JAB = [{ lU: 104, lF: 98, rU: 20, rF: -30, long: 1.5 }, { lU: 88, lF: 84, rU: 20, rF: -30, long: 1.5 }];

// One thing he does up on the wall, seen three ways. arms: the poses he goes back and forth between.
const wall = (name, arms, d) => { const two = arms.length > 1 ? arms : [arms[0], arms[0]], bob = (i) => ({ rK: i ? 7 : 6, lK: i ? 6 : 7, lean: i ? 4 : -4, lift: i ? 1 : 0 }), side = (a, i) => S({ sit: 1, tilt: i ? -6 : -14, nu: a.rU, nf: a.rF, fu: a.lU, ff: a.lF, ...KNEES, ...(i ? { nt: 84, ns: 12 } : { ft: 78, fs: 8 }) });
  return { [`wall${name}F`]: { loop: 0, keys: two.map((a, i) => [d, F({ ...a, ...bob(i) })]) }, [`wall${name}B`]: { loop: 0, keys: two.map((a, i) => [d, BK({ ...a, ...bob(i) })]) }, [`wall${name}S`]: { loop: 0, keys: two.map((a, i) => [d, side(a, i)]) } }; };
const hop = (up, low) => [[0.13, F({ ...low, lift: 0, rK: 5, lK: 5 })], [0.15, F({ ...up, lift: 11, rK: 2, lK: 2, head: 4 })], [0.13, F({ ...low, lift: 0, rK: 5, lK: 5 })], [0.15, F({ ...up, lift: 11, rK: 2, lK: 2, head: -4 })]];

export const CROWD_MOVES = {
  leapUp: { label: 'Into the stands', loop: 2, keys: [[0.1, S({ tilt: 24, nu: -50, nf: -36, fu: -44, ff: -30, nt: 66, ns: -44, ft: 40, fs: -50 })], [0.16, S({ tilt: -6, nu: 158, nf: 172, fu: 148, ff: 164, nt: 44, ns: -30, ft: -24, fs: -60 })], [0.4, S({ tilt: -14, nu: 164, nf: 176, fu: 156, ff: 170, nt: 56, ns: -20, ft: 6, fs: -50 })]] },
  // up on the wall, legs hanging down, from the side (S), facing us (F) and from behind (B): cheering, the touchdown signal like a ref, a flex, and pointing into the crowd
  ...wall('Cheer', [{ rU: 150, rF: 196, lU: 92, lF: 200 }, { rU: 92, rF: 200, lU: 150, lF: 196 }], 0.2), ...wall('TD', [{ rU: 176, rF: 180, lU: 176, lF: 180, long: 1.7 }], 0.5), ...wall('Flex', [{ rU: 98, rF: 208, lU: 98, lF: 208 }, { rU: 84, rF: 196, lU: 84, lF: 196 }], 0.34), ...wall('Point', [{ rU: 128, rF: 136, lU: 30, lF: -40, long: 1.5 }, { lU: 128, lF: 136, rU: 30, rF: -40, long: 1.5 }], 0.42),
  // the guys underneath him, bouncing up and down
  hopUp: { loop: 0, keys: hop({ ...UP }, { rU: 120, rF: 168, lU: 120, lF: 168, long: 1.4 }) }, hopFists: { loop: 0, keys: hop({ rU: 158, rF: 176, lU: 40, lF: -30, long: 1.5 }, { rU: 100, rF: 190, lU: 40, lF: -30 }) }, hopTD: { loop: 0, keys: hop({ rU: 176, rF: 180, lU: 176, lF: 180, long: 1.7 }, { rU: 170, rF: 178, lU: 170, lF: 178, long: 1.6 }) },
  // the worst throw of his life: a big windup, all arm, and he nearly falls over
  chuck: { loop: 5, keys: [[0.22, S({ tilt: -16, nu: -60, nf: -20, fu: 70, ff: 84, nt: 50, ns: -20, ft: -20, fs: -30 })], [0.24, S({ tilt: -26, nu: -128, nf: 168, fu: 92, ff: 96, nt: 78, ns: -30, ft: -24, fs: -34, x: -3 })], [0.1, S({ tilt: 22, nu: 142, nf: 118, fu: -30, ff: 10, nt: 34, ns: 0, ft: -40, fs: -64, x: 3, lift: 3 })], [0.18, S({ tilt: 48, nu: 40, nf: 14, fu: -64, ff: -40, nt: 40, ns: -14, ft: -58, fs: -40, x: 7 })],
    [0.26, S({ tilt: 20, nu: 70, nf: 90, fu: 60, ff: 80, nt: 20, ns: -8, ft: -12, fs: -24, x: 5 })], [0.3, both(120, 206, { lean: 3 })], [0.3, both(120, 206, { lean: -3, rK: 1 })]] },
  // the visitors: strutting down the wall nodding and waving at everybody, pointing, thumbs down, "I can't hear you", and shushing them
  jawWave: { label: 'Waves bye to the crowd', loop: 0, keys: strut(WAVE) },
  jawPoint: { loop: 0, keys: strut(JAB) },
  jawNod: { loop: 0, keys: [...strut([{ rU: 60, rF: 40, lU: 60, lF: 40 }], 4), ...strut(WAVE, 4), ...strut(JAB, 4)] },
  thumbsDown: { loop: 1, keys: [[0.2, both(96, 100)], [0.18, both(82, 46, { head: 7, lift: 0 })], [0.18, both(98, 62, { head: -4, lift: 2 })]] },
  hearYou: { loop: 1, keys: [[0.2, F({ rU: 100, rF: 214, lU: 30, lF: -40, lean: -10 })], [0.5, F({ rU: 100, rF: 214, lU: 30, lF: -40, lean: -14, head: -8 })], [0.3, F({ rU: 30, rF: -40, lU: 100, lF: 214, lean: 12, head: 8 })]] },
  shush: { loop: 1, keys: [[0.22, F({ rU: 30, rF: -138, lU: 14, lF: 8 })], [0.5, F({ rU: 32, rF: -142, lU: 14, lF: 8, lean: 5, head: 5 })], [0.4, F({ rU: 28, rF: -134, lU: 70, lF: 60, lean: -4, head: -5 })]] },
};
