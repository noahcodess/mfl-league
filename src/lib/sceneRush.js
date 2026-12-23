// No huddle: nobody walks back, nobody celebrates. Before the whistle has faded the ball goes to an official and all 20 men
// are running to their spots for the next snap (hustle, the end of the last play), and the next scene picks everybody up
// exactly where they were (whereTheyWere) and sprints them the rest of the way: linemen lumber up and drop into a stance,
// receivers fly to the sideline, the quarterback waves everyone up, and the umpire runs the ball in and spots it (rushUp).
// Only how it looks: the engine already took the 6 to 8 seconds off the clock (simClock).
import { clamp, dist, yps } from './sceneCore.js';
import { easeTo } from './sceneScore.js';
import { OFF } from './fieldSpots.js';
import { holdPose } from './sceneFilm.js';

export const RUSH_DEAD = 1.7;   // seconds after the whistle before the next scene takes over

// The end of a play when the next one is no huddle (play.hurry): get up, get the ball in, go.
export function hustle(S) {
  const p = S.play; if (!p.hurry) return;
  const line = (p.off === 'away' ? p.after.ballOn : 100 - p.after.ballOn), d = S.dir; S.upIn = { ...(S.upIn || {}) };
  for (const e of p.events) for (const id of [e.carrier, e.def, e.target]) if (id) S.upIn[id] = 0.45;
  if (p.carrier) S.upIn[p.carrier] = 0.4;
  const go = (s) => {
    for (const a of s.actors) {
      if (a.off2 || a.down || a.hurt || s.ball.holder === a || a.pose === 'tossref' || a.pose === 'kneel') continue;
      const spot = a.side === p.off ? OFF[a.key] : null; a.off2 = true; a.roll = null; a.pose = null; a.cel = null; a.blockedUntil = 0;
      a.brain = easeTo(line + d * (spot ? spot[0] : 4 + ((a.y * 7) % 3)), clamp(spot ? spot[1] : a.y * 0.8, -25, 25), a.max * (spot ? 0.92 : 0.8));
    }
    if (s.t < s.tEnd + 6) s.when(s.t + 0.12, go);
  };
  S.when(S.tEnd + 0.4, go);
}

// Where everybody is as one play turns into the next: from the live scene if it's still up, else the last picture of its film.
// Returns { id: [x, y], ball: [x, y] } on the field, for the no-huddle scene that follows.
export function whereTheyWere(live, prev) {
  if (live?.play?.n === prev?.n && live.t > live.tEnd) return { at: Object.fromEntries(live.actors.map((a) => [a.id, [a.x, a.y]])), refs: Object.fromEntries((live.refs || []).map((r) => [r.code, [r.x, r.y]])) };
  const F = prev?.film; if (!F?.xy) return null;
  const N = F.who.length, k = F.xy.length / 2 - N, dir = prev.off === 'away' ? 1 : -1, los = prev.off === 'away' ? prev.before.ballOn : 100 - prev.before.ballOn;
  return { at: Object.fromEntries(F.who.map(([id], i) => [id, [los + dir * F.xy[(k + i) * 2], F.xy[(k + i) * 2 + 1]]])), refs: {} };
}
// How long they need: nobody snaps it until the slowest man is set. from: whereTheyWere. play: the coming snap.
export function rushTime(play, from, people) {
  if (!from) return 0;
  const los = play.off === 'away' ? play.before.ballOn : 100 - play.before.ballOn;
  return Math.min(9, 1.5 + Math.max(0, ...Object.entries(from.at).map(([id, [x]]) => Math.hypot(x - los, 9) / (yps(people?.[id]) * 0.9))));
}

// Runs once the play is built from its real spots: everyone starts where the last play left him.
export function rushUp(S, from) {
  const d = S.dir, ready = S.T0 - 1.15, spot = S.ball, los = S.los, fresh = (a, tx, ty) => { const e = (ty >= 0 ? 1 : -1) * 26.5, k = Math.min(1, ((ready - 0.2) * a.max * 0.92) / Math.max(1, dist(los - d * 3, e, tx, ty))); return [tx + (los - d * 3 - tx) * k, ty + (e - ty) * k]; }; S.rushed = true; S.breakAt = 0.1;
  for (const a of S.actors) {
    const tx = a.x, ty = a.y, was = from?.at?.[a.id], mine = a.side === S.play.off;
    [a.x, a.y] = was ? [clamp(was[0], -8, 108), clamp(was[1], -27, 27)] : from ? fresh(a, tx, ty) : [tx - d * (mine ? 9 + S.rand() * 5 : 5 + S.rand() * 5), ty * 0.6 + (S.rand() - 0.5) * 5];   // a new man comes in off the sideline
    const far = dist(a.x, a.y, tx, ty), at = 0.02 + S.rand() * 0.14;
    a.pre = { x: tx, y: ty, at, speed: Math.max(far / Math.max(0.8, ready - at), Math.min(a.max * 0.92, 3.6 + far * 0.36)) };   // the ones with a long way to go run flat out
  }
  const qb = S.actors.find((a) => a.key === 'QB' && a.side === S.play.off);
  if (qb) for (const t of [ready - 1.1, ready + 0.15]) S.when(t, (s) => { if (Math.hypot(qb.vx, qb.vy) < 5) holdPose(s, qb, 'wave', 0.75); });
  const U = S.refs?.find((r) => r.code === 'U'); if (!U) return;
  for (const r of S.refs) if (from?.refs?.[r.code]) [r.x, r.y] = from.refs[r.code];
  const down = Math.max(0.7, S.T0 - 2.1); spot.holder = U; U.spot = { x: los - d * 0.9, y: 0.2, until: down, speed: dist(U.x, U.y, los - d * 0.9, 0) / Math.max(0.4, down - 0.15) };
  S.when(down, (s) => { if (s.ball.holder === U) { s.ball.holder = null; s.ball.x = los; s.ball.y = 0; s.ball.h = 0.12; } });
}
