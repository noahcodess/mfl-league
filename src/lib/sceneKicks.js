// Kicking plays on the field. Kickoffs and punts are shown from their film, exactly the way they were played (liveKick): the
// kicker's run-up through his own lane, the coverage sprinting down, the wall, the return. Field goals and extra points are
// acted out here: snap, hold, the line digging in, and the kick through the uprights or wide.
import { B } from './sceneCore.js';
import { frame, ev } from './sceneLineup.js';
import { buildFilm, holdPose } from './sceneFilm.js';
import { buildOnside } from './sceneOnside.js';

export function buildKickoff(S, lineups) {
  const onside = ev(S.play, 'onside')[0]; if (onside) return buildOnside(S, lineups, onside);   // sceneOnside
  const play = S.play, F = play.film; frame(S, play, play.off === 'away' ? F.from : 100 - F.from);
  const T0 = (S.T0 = play.n === 1 ? 4.2 : 3.2); S.tee = { x: S.los, y: 0, t1: T0 };   // the opening kickoff holds a second longer while the camera pushes in
  buildFilm(S, lineups, { kick: true }); S.ball.h = 0.22;
  for (const a of S.actors) {   // the run-up: five yards back, building speed, and at the line as it's kicked
    if (a.key !== 'K' && !a.key.startsWith('COV')) continue; const x = a.x, y = a.y, K = a.key === 'K'; a.idle = 'stand';
    [a.x, a.y] = K ? [x - S.dir * 7.6, y - 2.6] : [x - S.dir * 5.6, y]; a.brain = B.path(K ? [[x - S.dir * 2.4, y - 0.8], [x, y]] : [[x, y]], T0 - (K ? 1.6 : 1.35) - (K ? 0 : S.rand() * 0.15), T0, a.max * 0.85);
  }
  const K = S.by[lineups[play.off].kickTeams.kickoff.kicker?.id]; S.when(T0 - 0.17, (s) => holdPose(s, K, 'kick', 0.62));
}

export function buildPunt(S, lineups) {
  frame(S, S.play); buildFilm(S, lineups, { kick: true });
}

// Field goals and extra points: snap, hold, kick; through the uprights or wide.
export function buildKick(S, lineups) {
  const play = S.play, u = lineups[play.off].kickTeams.fieldGoal, blk = lineups[play.def].kickTeams.fieldGoalBlock, kick = ev(play, 'kick')[0];
  frame(S, play, play.kind === 'xp' ? (play.off === 'away' ? 85 : 15) : undefined); const dir = S.dir, T0 = S.T0; S.lines = null;
  const holder = S.add(u.holder || u.players[1], play.off, ...S.at(-7, 0), dir, 'kneel'), K = S.add(u.kicker, play.off, ...S.at(-9.5, -2.2), dir);
  const line = u.players.slice(2).map((p, i, l) => S.add(p, play.off, ...S.at(-1.3, -6 + (12 * i) / Math.max(1, l.length - 1)), dir, 'olset')).filter(Boolean), rush = [];
  blk.players.slice(0, 9).forEach((p, i) => { const a = S.add(p, play.def, ...S.at(1.6, -6 + 1.5 * i), -dir, 'dlset'); if (a) { a.brain = B.path([S.at(0.1, a.y * 0.92)], T0, T0 + 1.2, 1.7); rush.push(a); } });
  S.when(T0, (s) => { line.forEach((a) => { s.setPose(a, 'punch', 0.3); }); rush.forEach((a, i) => s.setPose(a, i % 2 ? 'bull' : 'rush', 1)); }); S.when(T0 + 0.3, (s) => line.forEach((a, i) => s.setPose(a, i % 3 ? 'anchor' : 'seal', 1.6)));
  S.when(T0 + 1.02, (s) => rush.forEach((a, i) => { if (i % 2 === 0) { s.setPose(a, 'swat', 0.5); a.hop = { t0: s.t, dur: 0.5, h: 0.45 }; } }));   // up with a hand, hoping to get a piece of it
  if (holder) holder.idle = 'kneel';
  S.ball.x = S.los; S.ball.y = 0;
  S.when(T0, (s) => s.throwBall(holder.x + dir * 0.4, holder.y, 0.3, 0.35, 0.2, () => {}));
  const tKick = T0 + 1.05, goalX = dir > 0 ? 110 : -10;
  K.brain = B.path([S.at(-7.6, -0.4)], T0 + 0.35, tKick, K.max * 0.7);
  S.when(tKick - 0.12, (s) => s.setPose(K, 'kick', 0.5));
  // where it goes: down between the uprights (in front of the far one, behind the near one), or clearly outside one of them
  const good = kick?.good, far = S.rand() < 0.5, D = Math.abs(goalX - S.los), dur = Math.max(0.9, D / 21), y1 = good ? (S.rand() - 0.5) * 0.9 : far ? -(4.6 + S.rand() * 1.6) : 4.8 + S.rand() * 1.6;
  const caught = Math.abs(y1) < 4.4;   // into the net behind the posts (kickNet): it bulges and the ball drops
  S.when(tKick, (s) => s.throwBall(goalX + dir * 2.7, y1, good ? 4.9 : far ? 5.8 : 2.6, dur, Math.min(13, 1.1 + D * 0.2), (ss) => { if (caught && ss.net) { ss.net.hit = ss.t; ss.loose(-dir * 0.3, 0, -1); } else ss.loose(dir * 2, 0, -1); }, { kick: true }));
  S.tKick = tKick; S.tEnd = tKick + dur; S.tCross = S.tEnd - 0.06;
}
