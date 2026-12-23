// The two snaps where nothing is contested: a knee to run out the clock, and a spike to stop it.
import { B } from './sceneCore.js';
import { lineup } from './sceneLineup.js';

export function buildKneel(S, lineups) {
  const { A } = lineup(S, lineups, { under: true, huddle: true }), qb = A.QB;
  S.when(S.T0, (s) => s.give(qb)); S.when(S.T0 + 0.3, (s) => { qb.brain = B.to(qb.x - S.dir * 0.8, qb.y, 2); s.setPose(qb, 'kneel'); });
  S.when(S.T0 + 0.25, (s) => { for (const a of s.actors) if (a !== qb) a.pose = 'stand'; });
  S.tEnd = S.T0 + 1;
}

// A spike: under center, snap, and throw it straight into the ground to stop the clock.
export function buildSpike(S, lineups) {
  const { A } = lineup(S, lineups, { under: true, huddle: false }), qb = A.QB;
  S.when(S.T0, (s) => s.give(qb));
  S.when(S.T0 + 0.3, (s) => { for (const a of s.actors) if (a !== qb) a.pose = 'stand'; });
  S.when(S.T0 + 0.35, (s) => { s.setPose(qb, 'throw', 0.6); });
  S.when(S.T0 + 0.6, (s) => { s.loose(S.dir * 3, 0, -5); });
  S.tEnd = S.T0 + 1.4;
}
