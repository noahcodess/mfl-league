// Celebration poses that open up to the camera (hands up, dancing, flexing), given as how far each arm and leg swings out from
// his body. Drawn with the same player and the same skeleton as everything else on the field (fieldRig).
import { rigFrame } from './fieldRig.js';

// Arms and legs hang at 0 and swing OUT, away from his body, as the number goes up (90 straight out, 180 straight up; below 0
// crosses in front of him). rU/rF: his right arm (left of the picture), upper and forearm. lU/lF: his left. rT/rS, lT/lS:
// thigh and shin. rK/lK: how far that knee is picked up (0 to 9). lean and head: how far he tips. long: how far he reaches.
export const FRONT0 = { lean: 0, head: 0, rU: 8, rF: 4, lU: 8, lF: 4, rT: 0, rS: 0, lT: 0, lS: 0, rK: 0, lK: 0, arms: 0, long: 1.28 };
export function frontRig(look, pose) {
  const p = { ...FRONT0, ...pose };
  return rigFrame(look, [p.lean + p.head * 0.4, -p.rU, -p.rF, p.lU, p.lF, -p.rT + p.rK * 9, -p.rS - p.rK * 8, p.lT + p.lK * 9, p.lS - p.lK * 8], 0, 1, false, undefined, { front: true });
}
