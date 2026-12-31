// Picks the right scene for a play report and builds it: runs, passes, scrambles, sacks, two-point tries, kickoffs and punts from
// their film (sceneFilm, sceneKicks), kneels and spikes (sceneStill), field goals (sceneKicks) and flags before the snap. Returns a live Scene (sceneCore) that the
// broadcast steps forward frame by frame, plus rebuild() so a replay or the Back button can rewind it.
import { Scene, B } from './sceneCore.js';
import { frame, lineup, ev, huddleUp } from './sceneLineup.js';
import { buildKneel } from './sceneStill.js';
import { buildSpike } from './sceneSpike.js';
import { hustle, rushUp } from './sceneRush.js';
import { buildFilm } from './sceneFilm.js';
import { buildKickoff, buildPunt, buildKick } from './sceneKicks.js';
import { addRefs } from './sceneRefs.js';
import { stageKickRefs } from './kickRefs.js';
import { stageInjury } from './sceneInjury.js';
import { addNet } from './kickNet.js';
import { handBack } from './sceneToss.js';
import { celebratePlay } from './celebPlay.js';
import { tryOf } from './devTry.js';

// A flag before the snap: the offender jumps early, the flag flies, everyone stands up.
function buildPenalty(S, lineups) {   // before the snap: a lineman jumps (false start, offside), the flag flies half a second later
  lineup(S, lineups, { huddle: true });
  const f = ev(S.play, 'flag')[0], who = f && S.by[f.on], jump = f?.name !== 'Delay of game', t = jump ? S.T0 - 0.55 : S.T0 - 0.1;   // delay: when the play clock hits 0
  if (who && jump) S.when(t, (s) => {
    const fwd = who.side === s.play.off ? s.dir : -s.dir;
    who.hop = { t0: s.t, dur: 0.34, h: 0.45 }; who.brain = B.to(who.x + fwd * 0.95, who.y, 7); s.setPose(who, 'drive');   // he flinches out of his stance
    s.when(s.t + 0.42, () => s.setPose(who, 'stand'));
  });
  S.when(t + 0.6, (s) => { for (const a of s.actors) a.pose = a.pose || 'stand'; });
  S.flag = { t: t + (jump ? 0.28 : 0), x: who ? who.x : S.los, y: who ? who.y : 0 };   // sceneRefs lets it go 0.22 s after this: thrown 0.5 s after the jump
  S.tEnd = t + 1.4;
}

// play: one play report. lineups: { home, away }. pace: { T0 } from the pacing director. seed: so a rewind plays the same.
export function buildScene(play, lineups, pace = {}, seed = 1) {
  const S = new Scene(play, (seed * 7919 + play.n * 104729) >>> 0);
  S.gameSeed = seed; S.tdNo = pace.tdNo; S.streak = pace.streak || 0; S.forceZone = tryOf('demozone'); S.forceCeleb = pace.celeb || tryOf('democeleb'); S.T0 = pace.T0 || 2.8; S.huddleD = !!pace.huddleD; frame(S, play);
  if (play.kind === 'kickoff') buildKickoff(S, lineups);
  else if (play.kind === 'punt') buildPunt(S, lineups);
  else if (play.film) buildFilm(S, lineups);
  else if (play.kind === 'fg' || play.kind === 'xp') buildKick(S, lineups);
  else if (play.kind === 'penalty') buildPenalty(S, lineups);
  else if (play.kind === 'kneel') buildKneel(S, lineups);
  else if (play.kind === 'spike') buildSpike(S, lineups);
  const rush = play.rush === 2 && !S.huddleD; if (S.huddle && !rush) huddleUp(S);   // now that everything is set from the real spots, start them in the huddle
  if (play.flagged && !S.flag) S.flag = { t: S.tEnd - 0.4, x: S.los, y: 2 };
  if (!play.hurry) celebratePlay(S, seed, pace);   // whoever made the play may celebrate it (touchdowns have their own: sceneScore)
  addRefs(S, seed);   // the officials (and who throws the flag, where and when)
  stageKickRefs(S);   // field goals and extra points: one at each upright, for the call
  if (rush) rushUp(S, pace.from);   // no huddle: they run up from wherever the last play left them
  handBack(S);   // and the ball goes back to one of them (sceneToss)
  hustle(S);   // no huddle next: everybody's already running to his spot
  stageInjury(S);   // anyone hurt goes down and stays down
  addNet(S);    // the kicking net behind the posts (field goals and extra points; it needs S.tKick)
  S.dur = S.tEnd + 2.4;
  S.rebuild = () => buildScene(play, lineups, pace, seed);
  return S;
}

// Steps a scene to time t (rebuilding it first if t is earlier than where it is). Returns the scene at t.
export function seek(S, t) {
  let cur = S.t > t + 1e-6 ? S.rebuild() : S;
  while (cur.t + 1 / 60 <= t) cur.update(1 / 60);
  return cur;
}
