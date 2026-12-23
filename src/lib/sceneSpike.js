// Spiking the ball: the clock play. Everybody packs in tight like victory formation (linemen shoulder to shoulder, the tight
// end and a receiver on the wings, the back behind him, under center), the ball is snapped and in one motion (a quick step back) he fires it straight
// into the ground. Five ways to do it. Then the referee waves it dead and he looks to the sideline for the next call.
import { B } from './sceneCore.js';
import { lineup } from './sceneLineup.js';
import { signal } from './sceneRefs.js';

// The spots: [yards past the ball (minus is behind it), yards from the middle].
const TIGHT = { OT1: [-1.4, -3.4], OG1: [-1.3, -1.7], C: [-1.2, 0], OG2: [-1.3, 1.7], OT2: [-1.4, 3.4], TE: [-1.5, 5.2], QB: [-2.3, 0], RB: [-6, 1.6], WR1: [-1.6, -5.4], WR2: [-1.2, 11] };
const LOOSE = { DE1: [1.9, -4.6], DT1: [1.8, -2], DL: [1.8, 0], DT2: [1.8, 2], DE2: [1.9, 4.6], LB1: [4.6, -3.4], LB2: [4.6, 3.4], CB1: [6, -6.5], CB2: [6, 11], SS: [11, 0.5] };
// pose, when the ball leaves his hand, how hard it comes back up, and where it kicks to.
export const SPIKES = [
  { pose: 'spikeOver', at: 0.27, up: 11, out: 0.7 },     // over the top, as hard as he can
  { pose: 'spikeChop', at: 0.2, up: 8, out: 1 },      // a quick chop, no windup
  { pose: 'spikeTwo', at: 0.28, up: 10, out: -0.4 },      // both hands, a slam
  { pose: 'spikeSide', at: 0.24, up: 6.5, out: -2.2 },    // sidearm, off to the side
  { pose: 'spikeDrop', at: 0.18, up: 3.6, out: 0.8 },     // no emotion: turns it over and drops it at his feet
];

export function buildSpike(S, lineups) {
  const { A, D } = lineup(S, lineups, { under: true, huddle: false }), qb = A.QB, k = SPIKES[(S.gameSeed * 7 + S.play.n * 13) % SPIKES.length], d = S.dir;
  for (const [men, spots] of [[A, TIGHT], [D, LOOSE]]) for (const [key, [al, lat]] of Object.entries(spots)) if (men[key]) [men[key].x, men[key].y] = S.at(al, lat);
  S.lines = { ...S.lines };
  if (!qb) { S.tEnd = S.T0 + 1.4; return; }
  S.when(S.T0, (s) => s.give(qb)); S.when(S.T0 + 0.03, () => { qb.brain = B.to(qb.x - d * 1.7, qb.y + 0.2, 8.5); });   // one quick step out from under center
  S.when(S.T0 + 0.16, (s) => s.setPose(qb, k.pose, 0.75));
  S.when(S.T0 + 0.1, (s) => { for (const a of s.actors) if (a !== qb) { if (/^(O|C$)/.test(a.key)) s.setPose(a, 'punch', 0.5); else a.pose = 'stand'; } });
  S.when(S.T0 + 0.16 + k.at, (s) => { const side = k.pose === 'spikeSide' ? 0.9 : 0.25; s.throwBall(qb.x + d * 0.8, qb.y + side, 0.12, 0.09, 0, (z) => { z.hit = { t: z.t, amp: k.up > 8 ? 0.7 : 0.3 }; z.loose(d * k.out, k.pose === 'spikeSide' ? 2.4 : 0.6, k.up); }); });
  S.when(S.T0 + 0.65, (s) => signal(s.refs?.find((r) => r.code === 'R'), 'incomplete', s.t));   // the clock stops
  S.when(S.T0 + 1, (s) => { for (const a of s.actors) { a.pose = null; a.idle = 'stand'; } qb.brain = B.to(qb.x - d * 1.6, qb.y + 1, 3, (a, z) => z.setPose(a, 'wave', 0.9)); });
  S.tEnd = S.T0 + 1.15;
}
