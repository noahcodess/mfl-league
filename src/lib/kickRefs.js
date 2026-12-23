// The two officials under the goal posts on field goals and extra points: one at each upright. The moment the kick crosses they
// walk out a few steps together and make the call, both arms up for good or waved off for no good, and the camera goes in on them.
import { HALF_WIDE } from './goalPost.js';
import { YD } from './fieldLayout.js';
import { signal } from './sceneRefs.js';

const WALK = 0.85, OUT = 2.6;   // seconds and yards they walk before the call

// Call after the officials are on the field (sceneRefs). S.postCam, S.postCall: when and where the camera looks (broadcastCam).
export function stageKickRefs(S) {
  if (S.tKick == null) return;
  const d = S.dir, goalX = d > 0 ? 110 : -10, good = S.play.events.find((e) => e.type === 'kick')?.good;
  ['BJ', 'FJ'].forEach((code, i) => {
    const r = S.refs.find((x) => x.code === code), y = ((i ? 1 : -1) * HALF_WIDE) / YD, x = goalX + d * 0.4;
    Object.assign(r, { x, y, x0: x, y0: y, face: -d, post: { x: goalX - d * OUT, y, at: S.tCross } });
    S.when(S.tCross + WALK, (s) => signal(r, good ? 'td' : 'incomplete', s.t));
  });
  S.postCam = { x: goalX, y: -3.6, zoom: 1.5, from: S.tCross - 0.75, to: S.tCross + 0.25 };                 // first the kick coming down at the posts
  S.postCall = { x: goalX - d * 1.2, y: -0.9, zoom: 2.15, from: S.tCross + 0.25, to: S.tCross + 3.1 };     // then the two of them
}
