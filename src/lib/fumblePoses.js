// The poses a fumble needs, added to the book of poses (fieldPoses): the punch at the ball, a runner grabbing at a ball that isn't there anymore, picking it up on the run, and curling up
// around it on the ground.
import { POSES, TWO_HANDS } from './fieldPoses.js';

const P = (...a) => a;
Object.assign(POSES, {
  peanut: [P(14, -78, 24, 60, 92, 46, -14, -30, -62), P(26, 84, 78, 56, 100, 54, -10, -36, -70), P(38, 58, 12, 40, 96, 58, -16, -34, -72)],   // the fist cocked back, right through the ball, and following through
  peanutHook: [P(10, 128, 170, 60, 92, 42, -14, -28, -58), P(26, 72, 46, 56, 100, 50, -12, -34, -66), P(36, 30, -14, 40, 96, 54, -18, -32, -70)],   // the same thing from up top: a hammer down on it
  lostit: [P(6, 70, 20, 96, 60, 48, -10, -34, -72), P(24, 96, 44, 60, 14, 30, -34, -12, -58)],   // both hands after it, but it's gone
  jarred: [P(-24, -58, -86, 118, 146, 30, 4, -22, -46), P(-34, -74, -96, 134, 160, 44, 20, -8, -40)],   // his arms fly open
  pickup: [P(70, 22, 8, 14, -2, 74, -34, 10, -66), P(44, 40, 66, 30, 84, 58, -18, -26, -74)],   // way down to get it, and up again with it
  curl: [P(46, 58, 128, 52, 134, 104, -26, 92, -40)],   // wrapped around it, knees up
});
for (const k of ['pickup', 'curl']) TWO_HANDS.add(k);
