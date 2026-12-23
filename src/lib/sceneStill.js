// Victory formation: a knee to run out the clock. (Spikes: sceneSpike.)
import { B } from './sceneCore.js';
import { lineup } from './sceneLineup.js';

export function buildKneel(S, lineups) {
  const { A } = lineup(S, lineups, { under: true, huddle: true }), qb = A.QB;
  S.when(S.T0, (s) => s.give(qb)); S.when(S.T0 + 0.3, (s) => { qb.brain = B.to(qb.x - S.dir * 0.8, qb.y, 2); s.setPose(qb, 'kneel'); });
  S.when(S.T0 + 0.25, (s) => { for (const a of s.actors) if (a !== qb) a.pose = 'stand'; });
  S.tEnd = S.T0 + 1;
}
