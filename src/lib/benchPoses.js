// How players sit and stand on the sideline, added to the book of poses (fieldPoses) so the same skeleton bends them.
import { POSES } from './fieldPoses.js';

const P = (...a) => a;
Object.assign(POSES, {
  // on the bench: elbows on his knees, sitting up, a drink of water, clapping, head down
  bench: [P(22, 34, 78, 30, 84, 80, 4, 74, -6), P(4, 12, 42, 18, 50, 82, 2, 76, -4), P(-2, 50, 158, 16, 48, 80, 4, 74, -6), P(8, 52, 96, 46, 92, 80, 2, 74, -6), P(8, 58, 84, 52, 80, 80, 2, 74, -6), P(40, 40, 92, 34, 98, 80, 6, 74, -4)],
  // on his feet: arms folded, hands on his hips, clapping (two), leaning out to see
  sidefold: [P(0, 26, 98, 20, 106, 4, 0, -4, -2)], sidehips: [P(-1, -44, 40, 40, -30, 5, 0, -5, -2)], sideclap: [P(6, 56, 100, 50, 96, 6, 0, -6, -4), P(6, 64, 86, 58, 82, 6, 0, -6, -4)], sidelean: [P(16, -18, 10, 22, 44, 14, -4, -8, -10)],
});
export const BENCH = { knees: 0, up: 1, drink: 2, clapA: 3, clapB: 4, down: 5 };
