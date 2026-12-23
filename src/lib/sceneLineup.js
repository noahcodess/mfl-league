// Shared pieces for kicks and quiet snaps: lining up (with a huddle break when there's time), pursuit, and the tackle at the
// end of a kick return. The tackle goes to the engine's tackler if he can actually get there at his own speed; if he can't, the
// closest defender who can makes it, so nobody ever has to warp across the field.
import { B, clamp, dist, stepTo } from './sceneCore.js';
import { scoreTD } from './sceneScore.js';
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

// Everyone on the other side (but `except`) chases the carrier from time t.
export function pursueAll(S, carrier, t, except = []) {
  S.when(t, (s) => { for (const a of s.actors) if (a.side !== carrier.side && !except.includes(a) && !a.down) { a.pose = null; a.brain = B.pursue(carrier, a.max * (0.86 + s.rand() * 0.1), 1.2 + s.rand()); } });
}

// The end of a carry: the carrier reaches `end` at tEnd and is tackled (or scores, or steps out). tk: who the engine says made it.
export function finishCarry(S, carrier, end, tEnd, { tk = null, td = false, oob = false, forced = false, fumble = null, reach = null } = {}) {
  const runDir = Math.sign(end[0] - carrier.x) || S.dir;
  const hit = !td || !!reach;   // he gets tackled (a reach for the goal line is a touchdown made while going down)
  if (reach) S.when(tEnd - 0.32, (s) => s.setPose(carrier, 'stretch', 0.7));   // stretching the ball over the line as he goes down
  if (hit && (!oob || forced)) S.when(Math.max(S.T0, tEnd - 2.2), (s) => { // pick whoever can really get there (closing burst included)
    const can = (a) => a && !a.down && dist(a.x, a.y, end[0], end[1]) <= a.max * 1.2 * (tEnd - s.t) + 2.5;
    const best = can(tk) ? tk : s.actors.filter((a) => a.side !== carrier.side && !a.down && a !== carrier).sort((m, n) => dist(m.x, m.y, end[0], end[1]) - dist(n.x, n.y, end[0], end[1]))[0] || tk;
    if (!best) return;
    const inside = oob ? -Math.sign(end[1]) * 3.2 : 0.2;   // driving him out: he comes at him from the inside
    best.pose = null; best.blockedUntil = 0; best.brain = B.meet(end[0] + runDir * (oob ? 0.2 : 0.7), end[1] + inside, oob ? tEnd - 0.2 : tEnd, best.max * 1.25); s.tackler = best;
  });
  // the last moment: a tackler on top of him wraps him up, one a few yards off lays out in a dive, and if nobody is close
  // enough the runner stumbles (tripped up, losing his feet) until someone actually gets a hand on him
  if (hit && !oob) S.when(tEnd - 0.4, (s) => {
    const tk2 = s.tackler; if (!tk2) return;
    const px = carrier.x + (carrier.vx || 0) * 0.4, py = carrier.y + (carrier.vy || 0) * 0.4;   // where the runner will be, not just the spot
    const reach = tk2.max * 1.25 * 0.4, d = Math.min(dist(tk2.x, tk2.y, end[0] + runDir * 0.7, end[1] + 0.2), dist(tk2.x, tk2.y, px, py));
    if (d <= reach + 0.8) { tk2.brain = B.pursue(carrier, tk2.max * 1.2, 0.5); s.when(tEnd - 0.2, (ss) => ss.setPose(tk2, ss.rand() < 0.5 ? 'wrap' : 'tackle', 0.6)); }   // he homes in on the man
    else if (d <= reach + 3.2) { s.when(tEnd - 0.25, (ss) => { ss.setPose(tk2, 'layout', 0.7); const dd = dist(tk2.x, tk2.y, carrier.x, carrier.y); tk2.brain = (a, dt) => stepTo(a, carrier.x, carrier.y, Math.min(dd / 0.25 + 2, a.max * 1.9), dt); }); }   // flying at him
    else { s.setPose(carrier, 'stumble', 0.9); tk2.brain = B.pursue(carrier, tk2.max * 1.15, 0.3); }
  });
  S.when(tEnd, (s) => {
    const plane = runDir > 0 ? 100 : 0;
    if (td) { scoreTD(s, carrier, plane, runDir, !!reach); return; }   // he scores: into the end zone, then the celebration (sceneScore)
    if (oob) {
      carrier.brain = B.to(carrier.x + runDir * 1.5, carrier.y > 0 ? 28.5 : -28.5, 4.5);
      const tk2 = s.tackler;   // driven out: the shove, and the defender's momentum carries him over the line too
      if (forced && tk2 && dist(tk2.x, tk2.y, carrier.x, carrier.y) < 3.5) { s.star = { a: tk2, at: s.t + 0.3 }; s.setPose(tk2, 'tackle', 0.5); s.setPose(carrier, 'stumble', 0.8); tk2.oobOK = true; tk2.brain = B.to(carrier.x + runDir * 0.8, carrier.y > 0 ? 27.6 : -27.6, 4); }
      return;
    }
    // contact only: if nobody has a hand on him yet, he keeps stumbling forward until someone does (or he loses his feet)
    const wrapUp = (ss) => {
      ss.knock(carrier, ss.upIn?.[carrier.id] ?? 1.7); if (ss.tackler && dist(ss.tackler.x, ss.tackler.y, carrier.x, carrier.y) < 2.4) ss.knock(ss.tackler, 1.5);
      const by = ss.tackler || ss.actors.filter((x) => x.side !== carrier.side && !x.down).sort((m, n) => dist(m.x, m.y, carrier.x, carrier.y) - dist(n.x, n.y, carrier.x, carrier.y))[0];
      if (by) ss.star = { a: by, at: ss.t + 0.25 };   // the ring goes to the man who made the tackle
      if (fumble) { ss.loose(runDir * 3, (ss.rand() - 0.5) * 4, 4); const rec = ss.by[fumble.recoveredBy]; if (rec) ss.when(ss.t + 0.5, () => { rec.down = false; rec.brain = B.meet(ss.ball.x, ss.ball.y, ss.t + 0.6, rec.max, (r, s3) => { ss.knock(r, ss.upIn?.[r.id]); s3.give(r); }); }); }
      for (const a of ss.actors) if (!a.down && a !== carrier && a !== ss.tackler) { a.pose = null; a.brain = dist(a.x, a.y, carrier.x, carrier.y) < 16 ? B.gather(ss, carrier.x, carrier.y, ss.afterPlay ? 3.8 : 2.2) : B.to(a.x + (carrier.x - a.x) * 0.25, a.y + (carrier.y - a.y) * 0.25, 2); }
    };
    const close = () => s.actors.some((a) => a.side !== carrier.side && !a.down && dist(a.x, a.y, carrier.x, carrier.y) < 1.6);
    if (close()) wrapUp(s);
    else {
      s.setPose(carrier, 'stumble', 1.2); carrier.brain = B.to(carrier.x + runDir * 0.8, carrier.y, 1.2);   // fighting for the last bit, no hand on him yet
      if (s.tackler) { s.setPose(s.tackler, 'layout', 0.7); s.tackler.brain = B.pursue(carrier, s.tackler.max * 1.25, 0.2); }
      for (let k = 1; k <= 10; k++) s.when(s.t + k * 0.1, (ss) => { if (carrier.down) return; if (close() || k === 10) wrapUp(ss); });
    }
  });
}
