// Builds a replay of any earlier play for the breaks (quarter recap, plays of the half): its scene and a replay plan with room to show the whole thing (replayPlan).
import { buildScene } from './sceneBuild.js';
import { paceFor } from './pacing.js';
import { replayPlan, lengthOf } from './replayPlan.js';

// Returns { S, rp (the plan), ms (how long the slide should stay up) }.
export function clipFor(play, lineups, seed) {
  const S = buildScene(play, lineups, paceFor(play), seed || 1), plan = replayPlan(S, play, 7);
  const rp = plan || { from: Math.max(0, S.T0 - 0.3), to: S.tEnd + 0.5, focus: 'ball', who: null, zoom: 1.35, quick: 1, beats: [] };
  return { S, rp, ms: Math.round((lengthOf(rp) + 1.3) * 1000) };
}
