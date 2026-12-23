// Celebrations that belong to the defense: strapping up, no fly zone, lock and key, pounding his chest, get off the field, and the selfie with a
// quarterback he just sacked. Same format as celebMoves; celebPlay.js decides who does which, and when.
import { F, S, both } from './celebPose.js';

const DONE = [0.24, F()], seq = (keys, more = {}) => ({ keys, loop: keys.length - 1, ...more });
const REST = { rU: 12, rF: 2, lU: 12, lF: 2 };
// One side of the belt: his hand goes up to the far shoulder, drags it down across his chest and clicks it in at the hip.
const belt = (me, off) => { const U = `${me}U`, A = `${me}F`, P = (u, f, more = {}) => F({ ...REST, ...off, [U]: u, [A]: f, ...more }), tip = me === 'r' ? 4 : -4; return [[0.2, P(-62, -128, { head: tip })], [0.14, P(-66, -136, { head: tip, lean: -tip })], [0.16, P(-44, -92, { head: tip })], [0.14, P(-14, -44, { lean: tip })], [0.09, P(22, -6, { lean: tip * 2, rK: 2, lK: 2 })], [0.08, P(16, -2)]]; };
const SIT = { sit: 1, nt: 96, ns: 68, ft: 82, fs: 40 };

export const DEFENSE = {
  strap: seq([[0.14, F()], ...belt('r', {}), ...belt('l', {}), [0.14, both(-10, -96, { head: -6 })], [0.3, both(-4, -84, { rK: 2, lK: 2, head: 7 })], [0.14, both(-12, -100)], DONE], { label: 'Strapped up' }),
  noFly: seq([[0.18, both(92, 92)], [0.24, both(96, 96, { lean: 12, x: 5 })], [0.24, both(96, 96, { lean: -12, x: -5 })], [0.22, both(94, 94, { lean: 8, x: 3 })], [0.14, both(40, -20)], ...[0, 1].flatMap(() => [[0.16, both(-20, -112, { rK: 2, lK: 2 })], [0.14, both(80, 80)]]), DONE], { label: 'No fly zone' }),
  lockUp: seq([[0.2, both(-10, -70)], [0.12, both(-22, -84, { rK: 3, lK: 3 })], [0.28, both(-22, -88, { rK: 3, lK: 3, head: -6 })], [0.12, both(-14, -74, { lean: 5 })], [0.12, both(-22, -86, { lean: -5 })], [0.16, F({ rU: -14, rF: -80, lU: 40, lF: 20 })], [0.14, F({ rU: -14, rF: -80, lU: -10, lF: -60, lean: 4 })], [0.16, F({ rU: -14, rF: -80, lU: 90, lF: 120, lean: -6 })], [0.3, F({ rU: 14, rF: -40, lU: 120, lF: 150, long: 1.5 })], DONE], { label: 'Locks it and throws away the key' }),
  pound: seq([[0.16, both(60, 60)], ...[0, 1, 2, 3].map((i) => [0.13, F(i % 2 ? { rU: 60, rF: 84, lU: -8, lF: -112, lean: -3 } : { rU: -8, rF: -112, lU: 60, lF: 84, lean: 3 })]), [0.16, both(74, 40, { rK: 3, lK: 3 })], [0.2, both(66, 30, { rK: 4, lK: 4, head: 8 })], [0.2, both(72, 36, { rK: 4, lK: 4, head: -8 })], DONE], { label: 'Pounds his chest' }),
  outOfHere: seq([[0.18, F({ rU: 70, rF: 160, lU: 18, lF: -40 })], ...[0, 1, 2].flatMap(() => [[0.13, F({ rU: 80, rF: 96, lU: 18, lF: -40, lean: -7 })], [0.13, F({ rU: 72, rF: 158, lU: 18, lF: -40, lean: 3 })]]), [0.3, F({ rU: 92, rF: 92, lU: 18, lF: -40, lean: -9, long: 1.5 })], DONE], { label: 'Get off the field' }),
  // still on the ground with him: a hand on his chest, the other one out with the phone, a big smile, twice
  selfie: seq([[0.4, S({ ...SIT, tilt: 10, nu: 40, nf: 20, fu: 40, ff: 60 })], [0.3, S({ ...SIT, tilt: -8, nu: 34, nf: 10, fu: 118, ff: 138 })], [0.5, S({ ...SIT, tilt: -13, nu: 34, nf: 10, fu: 122, ff: 146 })], [0.16, S({ ...SIT, tilt: -4, nu: 74, nf: 170, fu: 116, ff: 134 })], [0.55, S({ ...SIT, tilt: -12, nu: 78, nf: 178, fu: 122, ff: 148 })], [0.3, S({ ...SIT, tilt: 12, nu: 40, nf: 20, fu: 50, ff: 60 })]], { label: 'A selfie with the quarterback' }),
};
