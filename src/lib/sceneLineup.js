// Shared pieces for every scene: which way the field runs, the events of a play, lining up for a quiet snap, and breaking the
// huddle.
import { clamp, dist } from './sceneCore.js';
import { lineUp } from './fieldSpots.js';
import { STANCE } from './sceneFilm.js';   // a.pre: where a player jogs to before the snap (sceneCore runs it)

export const ev = (play, type) => play.events.filter((e) => e.type === type);

// Field helpers on the scene: S.dir (+1 away team going right), S.los (absolute yard line), S.at(along, lat) -> [x, y].
export function frame(S, play, losOverride) {
  S.dir = play.off === 'away' ? 1 : -1;
  S.los = losOverride ?? (play.off === 'away' ? play.before.ballOn : 100 - play.before.ballOn);
  S.at = (along, lat) => [S.los + S.dir * along, clamp(lat, -26.2, 26.2)];
  S.along = (a) => (a.x - S.los) * S.dir;
}

// Lines everyone up for a snap in the play's formation, with the defense matching it (corners over their receivers, a
// linebacker out over a back split wide). opts: { under (QB under center), huddle (break the huddle and jog in) }.
export function lineup(S, lineups, opts = {}) {
  const play = S.play, slot = (list) => Object.fromEntries(list.map((s) => [s.key, s.player]));
  const O = slot(lineups[play.off].offense), Dd = slot(lineups[play.def].defense), A = {}, D = {};
  const place = (p, side, [al, lat], key) => {
    const [x, y] = S.at(al, lat), a = S.add(p, side, x, y, side === play.off ? S.dir : -S.dir, STANCE(key));
    if (a) a.key = key;
    return a;
  };
  const spots = lineUp(play.call || {}, play.defCall || {}, { under: opts.under, room: 110 - play.before.ballOn });
  for (const [k, at] of Object.entries(spots.off)) A[k] = place(O[k], play.off, at, k);
  for (const [k, at] of Object.entries(spots.def)) D[k] = place(Dd[k], play.def, at, k);
  if (A.QB) { A.QB.qb = true; if (opts.under) A.QB.idle = 'rbset'; }
  S.ball.x = S.los; S.ball.y = 0; S.ball.h = 0.12;
  if (opts.huddle && S.T0 >= 3) S.huddle = true;   // they break the huddle (huddleUp, once the play is built from the real spots)
  S.lines = { los: S.los, first: play.before.ballOn + play.before.toGo < 100 ? S.los + S.dir * play.before.toGo : null };
  return { A, D };
}

// Break the huddle: everyone starts in the huddle and jogs to his spot, set and still well before the snap. Runs after the
// play is built, so routes, blocks and coverage are all worked out from where players really line up.
export function huddleUp(S) {
  const play = S.play, ready = S.T0 - 1.3, breakAt = Math.max(0.4, ready - 2.4);   // huddle up, then a brisk 2-3 second walk to the line
  S.breakAt = breakAt;   // the crowd sound keys off it (the whiteout song stops as they break)
  for (const a of S.actors) {
    const sx = a.x, sy = a.y, off = a.side === play.off, [hx, hy] = off ? S.at(-8 + S.rand() * 1.5, sy * 0.15) : S.huddleD ? S.at(8 + S.rand() * 1.5, sy * 0.13) : S.at(S.along(a) + 3.5, sy * 0.55);   // huddleD: the defense in a real huddle too (the whiteout cutscene)
    a.x = hx; a.y = hy; a.pre = { x: sx, y: sy, at: breakAt + S.rand() * 0.25, speed: Math.min(7.5, Math.max(3.2, dist(hx, hy, sx, sy) / Math.max(0.6, ready - breakAt))) };
  }
}
