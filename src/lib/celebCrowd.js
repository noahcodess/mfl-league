// The moves for touchdown celebrations with the crowd: jumping into the stands, chucking the ball to a fan, "on your head", and the visitors taunting everybody. Same format as celebMoves;
// sceneCrowd puts them together.
import { F, S, BK, both, UP } from './celebPose.js';

const KNEES = { nt: 78, ns: -4, ft: 70, fs: -12 }, LEG = (s) => (s > 0 ? { rK: 5, rT: 10, rS: -8 } : { lK: 5, lT: 10, lS: -8 });   // sitting up on the wall; a jogging step
const strut = (arms, n = 8) => Array.from({ length: n }, (_, i) => [0.15, F({ ...arms[i % arms.length], ...LEG(i % 2 ? 1 : -1), lift: i % 2 ? 2 : 0, head: i % 2 ? 9 : -5 })]);
const WAVE = [{ rU: 146, rF: 176, lU: 20, lF: -20, long: 1.4 }, { rU: 132, rF: 208, lU: 20, lF: -20, long: 1.4 }], JAB = [{ lU: 104, lF: 98, rU: 20, rF: -30, long: 1.5 }, { lU: 88, lF: 84, rU: 20, rF: -30, long: 1.5 }];

export const CROWD_MOVES = {
  leapUp: { label: 'Into the stands', loop: 2, keys: [[0.1, S({ tilt: 24, nu: -50, nf: -36, fu: -44, ff: -30, nt: 66, ns: -44, ft: 40, fs: -50 })], [0.16, S({ tilt: -6, nu: 158, nf: 172, fu: 148, ff: 164, nt: 44, ns: -30, ft: -24, fs: -60 })], [0.4, S({ tilt: -14, nu: 164, nf: 176, fu: 156, ff: 170, nt: 56, ns: -20, ft: 6, fs: -50 })]] },
  // sitting on the wall with everybody hanging all over him: from the side, facing us, and from behind
  wallSide: { loop: 0, keys: [[0.22, S({ sit: 1, tilt: -14, nu: 160, nf: 172, fu: 150, ff: 166, ...KNEES })], [0.2, S({ sit: 1, tilt: -6, nu: 128, nf: 160, fu: 160, ff: 178, ...KNEES, nt: 84, ns: 14 })], [0.24, S({ sit: 1, tilt: -20, nu: 164, nf: 178, fu: 120, ff: 150, ...KNEES })], [0.2, S({ sit: 1, tilt: -8, nu: 96, nf: 190, fu: 92, ff: 186, ...KNEES, ft: 80, fs: 10 })]] },
  wallFront: { loop: 0, keys: [[0.22, F({ ...UP, rK: 7, lK: 7, lean: 6 })], [0.2, F({ rU: 96, rF: 206, lU: 158, lF: 172, rK: 7, lK: 6, lean: -4, long: 1.4 })], [0.24, F({ ...UP, rK: 6, lK: 7, lean: -7 })], [0.2, F({ rU: 158, rF: 172, lU: 96, lF: 206, rK: 6, lK: 7, lean: 5, long: 1.4 })]] },
  wallBack: { loop: 0, keys: [[0.22, BK({ ...UP, rK: 6, lK: 6, lean: 6 })], [0.2, BK({ rU: 120, rF: 160, lU: 158, lF: 172, rK: 6, lK: 6, lean: -4 })], [0.24, BK({ ...UP, rK: 6, lK: 6, lean: -7 })]] },
  // the worst throw of his life: a big windup, all arm, and he nearly falls over
  chuck: { loop: 5, keys: [[0.22, S({ tilt: -16, nu: -60, nf: -20, fu: 70, ff: 84, nt: 50, ns: -20, ft: -20, fs: -30 })], [0.24, S({ tilt: -26, nu: -128, nf: 168, fu: 92, ff: 96, nt: 78, ns: -30, ft: -24, fs: -34, x: -3 })], [0.1, S({ tilt: 22, nu: 142, nf: 118, fu: -30, ff: 10, nt: 34, ns: 0, ft: -40, fs: -64, x: 3, lift: 3 })], [0.18, S({ tilt: 48, nu: 40, nf: 14, fu: -64, ff: -40, nt: 40, ns: -14, ft: -58, fs: -40, x: 7 })],
    [0.26, S({ tilt: 20, nu: 70, nf: 90, fu: 60, ff: 80, nt: 20, ns: -8, ft: -12, fs: -24, x: 5 })], [0.3, both(120, 206, { lean: 3 })], [0.3, both(120, 206, { lean: -3, rK: 1 })]] },
  // three fingers tapping the top of his helmet: right on your head
  dome: { loop: 1, keys: [[0.2, F({ rU: 124, rF: 206, lU: 20, lF: -24 })], [0.12, F({ rU: 122, rF: 226, lU: 20, lF: -24, head: -4 })], [0.12, F({ rU: 130, rF: 198, lU: 20, lF: -24, head: 3, lift: 1 })]] },
  domePoint: { loop: 1, keys: [[0.2, F({ rU: 124, rF: 206, lU: 122, lF: 130, long: 1.5 })], [0.13, F({ rU: 122, rF: 228, lU: 126, lF: 134, long: 1.5, head: -4 })], [0.13, F({ rU: 130, rF: 198, lU: 116, lF: 124, long: 1.5, head: 4 })]] },
  pointUp: { loop: 0, keys: [[0.24, F({ lU: 128, lF: 136, rU: 40, rF: -40, long: 1.5, lift: 2 })], [0.24, F({ lU: 116, lF: 120, rU: 40, rF: -40, long: 1.5, lean: 4 })]] },
  // the visitors: strutting down the wall nodding and waving at everybody, pointing, thumbs down, "I can't hear you", and shushing them
  jawWave: { label: 'Waves bye to the crowd', loop: 0, keys: strut(WAVE) },
  jawPoint: { loop: 0, keys: strut(JAB) },
  jawNod: { loop: 0, keys: [...strut([{ rU: 60, rF: 40, lU: 60, lF: 40 }], 4), ...strut(WAVE, 4), ...strut(JAB, 4)] },
  thumbsDown: { loop: 1, keys: [[0.2, both(96, 100)], [0.18, both(82, 46, { head: 7, lift: 0 })], [0.18, both(98, 62, { head: -4, lift: 2 })]] },
  hearYou: { loop: 1, keys: [[0.2, F({ rU: 100, rF: 214, lU: 30, lF: -40, lean: -10 })], [0.5, F({ rU: 100, rF: 214, lU: 30, lF: -40, lean: -14, head: -8 })], [0.3, F({ rU: 30, rF: -40, lU: 100, lF: 214, lean: 12, head: 8 })]] },
  shush: { loop: 1, keys: [[0.22, F({ rU: 30, rF: -138, lU: 14, lF: 8 })], [0.5, F({ rU: 32, rF: -142, lU: 14, lF: 8, lean: 5, head: 5 })], [0.4, F({ rU: 28, rF: -134, lU: 70, lF: 60, lean: -4, head: -5 })]] },
};
