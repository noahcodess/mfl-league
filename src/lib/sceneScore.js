// A touchdown on the field, from the goal line on. He never celebrates (or slows down) before he's across: he runs through
// the line at full speed, eases up a few yards deep, and only then does his celebration start (celebrations.js picks it).
// Teammates run into the end zone to join him, and nobody puts his hands up until he's in it too. The defense walks away.
import { B, clamp, dist, stepTo } from './sceneCore.js';
import { MOVES, moveAt } from './celebMoves.js';
import { pickCelebration } from './celebrations.js';
import { TEAM_ACTS } from './celebTeam.js';
import { lerpTo } from './sceneFalls.js';
import { crowdTD, isCrowd } from './sceneCrowd.js';

const EASE = 8.5, SOLO = 3.7;   // how hard he slows down (yards per second, per second), how long a celebration gets

// Runs to a spot and eases to a stop there, starting from however fast he's going now. then(a, S): once he's stopped.
export function easeTo(x, y, top, then) {
  let v = null, done = false;
  return (a, dt, S) => {
    if (done) return;
    if (v == null) v = Math.max(2, Math.hypot(a.vx || 0, a.vy || 0));
    const d = dist(a.x, a.y, x, y); v = Math.min(top, v + 9 * dt, Math.sqrt(2 * EASE * d) + 0.35);
    if (stepTo(a, x, y, v, dt) <= 0.06) { done = true; then?.(a, S); }
  };
}

// Puts a player into a celebration (a name in celebMoves). face: which way side-on moves look. He travels with the moves.
export function act(S, a, name, face = 1) {
  a.pose = null; a.hop = null; a.cel = { name, t0: S.t, face };
  a.brain = (me, dt, s) => { const m = moveAt(name, s.t - me.cel.t0); if (m.go || m.gy) { me.x += m.go * face * dt; if (m.gy) me.y = Math.min(24.5, me.y + m.gy * dt); } };
}

// What happens to the ball during a solo: tossed aside, spiked into the ground, or spun like a top.
const CUES = {
  toss: (s, c, dir) => { if (s.ball.holder === c) s.loose(-dir * 1.6, 1.3, 3.2); },
  spike: (s, c, dir) => { if (s.ball.holder === c) { s.loose(dir * 1.7, 1.2, 10.5); s.ball.h = 0.15; s.hit = { t: s.t, amp: 2.5 }; } },
  spin: (s, c) => { if (s.ball.holder === c) { s.loose(0, 0, 0); s.ball.h = 0.12; s.ball.y = c.y + 0.75; s.ball.top = true; } },
};

// Way behind, and it doesn't feel like much: he eases up, drops the ball for the official, a pat on the back, and everybody heads off.
function quiet(S, c, spot, dir, mates) {
  S.party = { x: spot[0], y: spot[1], plane: S.party.plane, dir, who: c }; c.brain = easeTo(spot[0], spot[1], 6.5, (a, s) => { if (s.ball.holder === a) s.loose(-dir * 1.2, 0.8, 1.6); a.brain = easeTo(a.x - dir * 9, a.y * 0.8, 2.6); });
  mates.slice(0, 3).forEach((a, i) => { if (!a.down) { a.pose = null; a.brain = easeTo(spot[0] - dir * (3 + i * 1.6), clamp(spot[1] + (i - 1) * 1.8, -23, 23), a.max * 0.5, (me) => { me.brain = easeTo(me.x - dir * 8, me.y * 0.85, 2.6); }); } }); S.partyEnd = S.t + 2.2;
}

export function scoreTD(S, c, plane, dir, down = false) {
  const past = (a = c) => (a.x - plane) * dir, at = (deep, y) => [plane + dir * clamp(deep, 1.3, 8.8), clamp(y, -23.5, 23.5)];
  const mates = S.actors.filter((a) => a !== c && a.side === c.side && !a.hurt), speed = Math.hypot(c.vx || 0, c.vy || 0);
  S.party = { x: c.x, y: c.y, plane, dir, who: c }; S.star = { a: c, at: S.t };
  for (const a of S.actors) if (a.side !== c.side) [0.15 + S.rand() * 0.4, 1.4, 2.6].forEach((w) => S.when(S.t + w, () => {   // the defense: nothing left to chase (anyone on the ground gets up first)
    if (a.down || a.walked || a.hurt) return; a.walked = true; a.pose = null; a.blockedUntil = 0; a.brain = easeTo(plane - dir * (5 + S.rand() * 8), clamp(a.y + (S.rand() - 0.5) * 6, -24, 24), 4.6);
  }));

  const late = down ? 1.5 : 0, deep = down ? 4.6 : clamp(past() + (speed * speed) / (2 * EASE), 4.8, 7), spot = at(deep, c.y * 0.94);
  const eta = (a) => late + dist(a.x, a.y, spot[0], spot[1]) / (a.max * 0.85) + 0.35, near = mates.filter((a) => !a.down || a === c).sort((m, n) => eta(m) - eta(n)), pick = pickCelebration(S, c, near.map((a) => eta(a) - late), down || !!c.laid), team = TEAM_ACTS[pick];
  S.celebration = pick;
  if (pick === 'quiet') { quiet(S, c, spot, dir, mates); return; }
  if (isCrowd(pick)) { crowdTD(S, c, { act, easeTo, mates: near, plane, dir, name: pick }); return; }
  const cast = team ? near.slice(0, team.max).filter((a, i) => i < team.min || eta(a) - late < 3) : [], begin = S.t + late;
  const stop = team ? at(team.deep, clamp(c.y * 0.94, -20, 20)) : spot;
  Object.assign(S.party, { x: stop[0] - dir * (team ? team.wide / 2 : 0), y: stop[1] });

  // the scorer: keeps running until he's well in, then his moment
  let going = false; const start = (a, s) => { if (going) return; going = true; if (team) { act(s, a, 'wave'); ready(); return; } const m = MOVES[pick]; act(s, a, pick, dir); (m.cues || []).forEach(([t, k]) => s.when(s.t + t, () => CUES[k](s, a, dir))); S.partyEnd = Math.max(S.partyEnd || 0, s.t + SOLO); };
  const run = () => {
    const go = easeTo(stop[0], stop[1], down ? 5.5 : c.max, start), quick = MOVES[pick]?.run;   // quick: he goes right into it at speed (a backflip, a knee slide)
    c.brain = (a, dt, s) => { if (going) return; if (past() < 0.8 && !down) { const v = Math.max(5, Math.min(c.max, Math.hypot(a.vx, a.vy) + 9 * dt)); stepTo(a, plane + dir * 6, a.y, v, dt); return; } go(a, dt, s); if (quick && !going && past() >= 2.6) { const v = Math.hypot(a.vx, a.vy); start(a, s); slide(a, v); } };
  };
  const slide = (a, v) => { let k = v; a.brain = (me, dt) => { k = Math.max(0, k - 11 * dt); if (past() < 8.6) stepTo(me, me.x + dir * 5, me.y, k, dt); }; };
  if (down) { if (c.dove || c.laid) { c.hop = null; lerpTo(c, plane + dir * 1.1, c.y, 0.3); c.down = false; S.knock(c, 1.1, { out: true, roll: S.rand() < 0.35, dur: 0.06, face: dir }); } else S.knock(c, 1.1); if (S.tackler && dist(S.tackler.x, S.tackler.y, c.x, c.y) < 2.4) S.knock(S.tackler, 2.2); S.when(begin, run); } else run();

  // a team one: everyone in it runs to his place, and it starts once they're all set
  const here = new Set(), ready = () => { if (team && going && !S.partyOn && here.size >= cast.length) { S.partyOn = true; S.when(S.t + 0.12, (s) => { team.run(s, c, cast, { dir, act, at, stop }); S.partyEnd = s.t + team.len; }); } };
  cast.forEach((a, i) => { const [dx, dy] = team.spots[i], p = at((stop[0] - plane) * dir + dx, stop[1] + dy); a.pose = null; a.blockedUntil = 0; a.brain = easeTo(p[0], p[1], a.max * 0.9, (me, s) => { here.add(me); act(s, me, team.wait || 'clap', team.waitFace ? team.waitFace * dir : -dir); ready(); }); });
  if (team) S.when(S.t + late + 3.4, () => { cast.forEach((a) => here.add(a)); ready(); });   // never wait forever

  // everyone else comes over too, in a loose half circle that leaves room to see him. No hands up until he's stopped in the end zone.
  const w = team ? team.wide : 0, ring = team && !w ? [[-4, -2], [3.6, -2.4], [-4.2, 1.6], [3.4, 1.4]] : team ? [[-0.4, -3.3], [-w - 0.4, -3.5], [0.4, 3.2], [-w, 3.5]] : [[-2.8, -1.7], [2.3, -2.1], [-3.7, 1.1], [0.2, -3], [2.9, 1.5], [-2.2, 3]];
  mates.filter((a) => !cast.includes(a)).sort((m, n) => dist(m.x, m.y, ...stop) - dist(n.x, n.y, ...stop)).forEach((a, i) => S.when(S.t + 0.1 + (i % 4) * 0.12, () => {
    if (a.down) return; a.pose = null; a.blockedUntil = 0;
    const [dx, dy] = ring[i % ring.length], k = i < ring.length, p = k ? at((stop[0] - plane) * dir + dx, stop[1] + dy) : [plane - dir * (1 + (i % 3) * 2), clamp(stop[1] + (i % 2 ? 1 : -1) * (4 + i * 0.7), -24, 24)];
    const go = easeTo(p[0], p[1], a.max * (0.68 + (i % 3) * 0.07), (me, s) => { if (k && past(me) > 0.8) act(s, me, ['clap', 'hype', 'fists'][(i + S.play.n) % 3]); });
    a.brain = (me, dt, s) => { go(me, dt, s); if (!me.cel) [c, ...cast].forEach((o) => { const d = dist(me.x, me.y, o.x, o.y); if (d < 1.5) me.y += (me.y >= o.y ? 1 : -1) * 4.5 * dt; }); };   // around him, not through him
  }));
}
