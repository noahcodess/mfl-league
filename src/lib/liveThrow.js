// The ball in the air and the fight for it. He throws to where his man is going to be; how close it lands depends on his
// accuracy at that distance, the rush and whether he's on the move (a wide-open man is an easier throw: he can just lay it out there). The receiver goes and gets it, defenders break on it,
// and whoever is really there when it comes down plays it: a catch, a drop, a ball knocked away, or a pick.
import { addEvent } from './simReport.js';
import { clamp, odds, mix, top, val } from './simCore.js';
import { WIDE, steer, skill } from './liveWorld.js';
import { pace, room } from './liveQb.js';
import { breakOnBall } from './liveCover.js';
import { across } from './liveScramble.js';
import { early } from './liveJam.js';
import { bat, handsUp, upFront } from './liveBat.js';
import { touched } from './liveBounds.js';
import { laysOut, layReach, hangsOn, diveAway } from './liveDive.js';

export function throwBall(w, r, o = {}) {
  const { G, R, play } = w, q = w.O.QB, near = w.dee.filter((d) => d.free && d.down <= w.t).sort((a, b) => Math.hypot(a.x - q.x, a.y - q.y) - Math.hypot(b.x - q.x, b.y - q.y))[0];
  const hit = near ? Math.hypot(near.x - q.x, near.y - q.y) : 99, pressured = hit < 2.6, onRun = Math.hypot(q.vx, q.vy) > 3.4;
  if (pressured) { w.pressed ??= near; w.hurry = near; addEvent(play, 'pressure', w.t, { by: near.id, kind: 'hurry' }); }
  w.phase = 'air'; w.threw = w.t; q.brain = (b) => steer(b, b.x + b.vx * 0.1, b.y, 0.15);
  if (hit < 1.7) near.brain = (b) => { if (Math.hypot(b.x - q.x, b.y - q.y) < 1.1 && !w.hitQb) { w.hitQb = true; w.fall(q, 1.6, { back: true }); w.fall(b, 1.4); w.act('jolt', { amp: 1.2 }); } else steer(b, q.x, q.y, 1); };
  if (!r) {   // nobody there: he gets rid of it
    const sd = Math.sign(q.y) || (R.chance(0.5) ? 1 : -1); addEvent(play, 'throw', w.t, { qb: q.id, target: null, air: 12, accuracy: 0, pressured, away: true });
    w.ball.holder = null; w.ball.fly = { x: q.x + 11, y: sd * 29, t0: w.t, t1: w.t + 1.05, away: true }; w.act('throw', { id: q.id, x: q.x + 11, y: sd * 29, h: 0.15, dur: 1.05, apex: 3, away: true, wob: hit < 1.7 }); return;
  }
  const a = room(w, r, 0), d = a.d, down = a.x, key = d < 12 ? val(G, q.p, 'short_acc', 55) : d > 24 ? val(G, q.p, 'deep_acc', 50) : val(G, q.p, 'short_acc', 55) * ((24 - d) / 12) + val(G, q.p, 'deep_acc', 50) * ((d - 12) / 12);
  let acc = pressured ? key * 0.42 + w.r(q, 'throw_pressure', 50) * 0.58 - 4 : key; if (onRun) acc = acc * 0.35 + w.r(q, 'throw_on_run', 50) * 0.65 - 1.5;
  const back = across(q, a.y), strain = Math.max(0, d - (30 + (q.arm - 50) * 0.55)) * 0.05 + back * 0.14, sd = (0.14 + d * 0.047 + Math.max(0, d - 9) * 0.03 + Math.max(0, d - 16) * 0.045 + strain) * Math.exp((68 - acc) / (d > 24 ? 27 : d > 14 ? 26 : 16)) * (hit < 1.4 ? 1.35 : 1) * (d > 20 ? 1.12 - clamp(a.sep - 1.5, 0, 3) * 0.14 : 1), tf = a.tf;
  const x = clamp(a.x + R.gauss(0, sd) + (d > 20 ? 0.6 : 0) - back * 0.35 + (o.bait ? 0.9 : 0), q.x - 4, w.toGoal + 13), y = a.y + R.gauss(0, sd * 0.72), h = clamp((o.bait ? 2.35 : 1.25) + R.gauss(0, Math.min(sd, 2.6) * (d > 14 ? 0.27 : 0.42)), 0.15, 3.4);   // bait: over the heads of both of them, hoping for the flag
  const apex = d <= 14 ? 0.25 + d * 0.035 : d <= 24 ? 0.75 + (d - 14) * 0.13 : 2.05 + (d - 24) * 0.085;   // the bow in it, in yards: a deep ball is on a line, not a balloon
  addEvent(play, 'throw', w.t, { qb: q.id, target: r.id, air: Math.round(down), accuracy: Math.round(acc), pressured, onRun });
  const f = w.ball.fly = { x, y, h, t0: w.t, t1: w.t + tf, x0: q.x, y0: q.y, to: r, d, down, apex, sep0: a.sep, bait: !!o.bait, tried: new Set(), wantX: a.x, wantY: a.y }; w.ball.holder = null;
  w.act('throw', { id: q.id, x, y, h, dur: tf, apex, to: r.id, wob: hit < 1.4, bait: !!o.bait });
  const seen = w.t + 0.1; r.brain = (b) => { if (w.t < seen) { b.route && steer(b, b.x + b.vx, b.y + b.vy, 1); return; } const u = (w.t - f.t0) / (f.t1 - f.t0), k = clamp((u - (f.d > 15 ? 0.42 : 0.3)) / 0.5, 0, 1), left = f.t1 - w.t, tx = f.wantX + (f.x - f.wantX) * k, ty = f.wantY + (f.y - f.wantY) * k, dist = Math.hypot(tx - b.x, ty - b.y), need = dist / Math.max(0.04, left); steer(b, tx, ty, clamp((need / b.top) * 1.06, 0.12, 1.04)); laysOut(w, b, f, left, Math.hypot(f.x - b.x, f.y - b.y)); };
  breakOnBall(w, f); handsUp(w, q, f);
}

// Every step while it's up: a defender in the lane can get a hand on it, then it comes down.
export function flight(w) {
  const f = w.ball.fly, { R } = w, u = (w.t - f.t0) / (f.t1 - f.t0);
  if (f.away) { if (u >= 1) { addEvent(w.play, 'catch', w.t, { target: null, result: 'away' }); w.finish('away'); } return; }
  const bx = f.x0 + (f.x - f.x0) * u, by = f.y0 + (f.y - f.y0) * u, bh = 1.9 + (f.h - 1.9) * u + f.apex * 4 * u * (1 - u); w.ball.x = bx; w.ball.y = by;
  early(w, f, u);
  if (u > 0.12 && u < 0.82 && bh < 2.75) for (const d of w.dee) {
    if (d.down > w.t || f.tried.has(d) || d.tie || Math.hypot(d.x - bx, d.y - by) > 0.85) continue;
    f.tried.add(d); if (upFront(d)) { if (u < 0.5 && bat(w, d, f, bx, by, bh)) return; continue; }   // one of the big men, at the line (liveBat)
    const bs = skill(w.r(d, 'ball_skills', 48), 45, 92);
    if (R.chance(0.1 + bs * 0.2)) return R.chance(0.07 + bs * 0.13) ? picked(w, d, f) : broken(w, d, f, bx, by);
  }
  if (u >= 1) arrive(w, f);
}

function arrive(w, f) {
  const { G, R, play } = w, r = f.to, dr = Math.hypot(r.x - f.x, r.y - f.y), out = Math.abs(f.y) > WIDE - 0.25 || Math.abs(r.y) > WIDE || f.x > w.toGoal + 9.8;
  const spec = w.r(r, 'spectacular_catch', 45), jump = w.r(r, 'jumping', 58), high = f.h > 2.1, low = f.h < 0.55;
  const reach = 0.98 + skill(jump) * 0.3 - 0.07 + skill(w.r(r, 'catching', 55)) * 0.26 + (high ? -(f.h - 2.1) * (0.75 - skill(jump) * 0.3) : 0) - (f.hit ? 0.3 : 0), dive = reach + layReach(w, r);
  const foes = w.dee.filter((d) => d.down <= w.t && !d.tie).map((d) => ({ d, s: Math.hypot(d.x - f.x, d.y - f.y) })).sort((a, b) => a.s - b.s), one = foes[0], cover = f.to && w.dee.find((d) => d.man === f.to) || one?.d;
  const sep = Math.round((one?.s ?? 9) * 10) / 10, tight = (one?.s ?? 9) < (f.d > 28 ? 2.2 : f.d > 20 ? 1.9 : 1.4), pc = G.pul?.p || 0, info = { target: r.id, def: (tight ? one.d : cover)?.id ?? null, sep, contested: tight };
  w.cover = tight ? one.d : cover;
  const miss = (why, o = {}) => { addEvent(play, 'catch', w.t, { ...info, result: 'miss', why, ...o }); w.act('miss', { id: r.id, why, h: f.h, by: dr, close: r.laid && dr < dive }); w.finish('incomplete', { why }); };
  if (pc >= 0.28 && dr > 0.5 && R.chance(0.12 * pc * pc)) { play.crowdHit = true; return miss('wrong route'); }
  const got = dr < reach && f.h < 3.05, laid = r.laid && dr < dive && f.h < 2.1 && hangsOn(w, r, Math.max(0, dr - reach), tight), late = (r.laid ? laid : got) && !out && diveAway(w, f, foes);
  if (late) return broken(w, late, f, f.x, f.y, true);
  if (out || (r.laid ? !laid : !got)) {   // off target: could a defender get it?
    if (!out && one && one.s < 1.05 && f.h < 2.7 && R.chance(0.14 + skill(w.r(one.d, 'ball_skills', 48)) * 0.22)) return picked(w, one.d, f);
    if (!out && one && one.s < 1.2 && dr < 2.2) return broken(w, one.d, f, f.x, f.y);
    const ux = (f.x - r.x) * w.dir; if (r.laid) return miss(dr < dive ? 'off his fingertips' : 'just out of reach', { dove: true }); return miss(high && dr < 1.6 ? 'too high' : ux < -0.7 ? (f.d > 24 ? 'underthrown' : 'behind him') : Math.abs(f.y - r.y) > Math.abs(ux) ? 'out of reach' : 'overthrown', { by: Math.round(dr) });
  }
  if (tight) {   // two men, one ball
    const d = one.d, up = r.p.r.jumping != null ? jump : top(G, r.p, ['spectacular_catch', 'strength'], 50), rec = mix(G, r.p, { catch_traffic: 0.45, catching: 0.2 }, 50) + up * (f.h > 1.6 ? 0.45 : 0.3) + (f.h > 1.6 ? -7 : 3.5), dfn = mix(G, d.p, { ball_skills: 0.5 }, 45) + top(G, d.p, ['man_cover', 'zone_cover'], 50) * 0.3 + w.r(d, 'jumping', 55) * 0.2;
    const pos = (one.s - dr) * 9;   // who's in better position for it
    if (!R.chance(clamp(odds(rec - dfn + 3 - clamp(f.d - 15, 0, 17) + pos - (f.hit ? 14 : 0), 13), 0.08, 0.92))) {
      if (R.chance(clamp(0.06 + skill(w.r(d, 'ball_skills', 48)) * 0.085 + (one.s < dr ? 0.06 : 0), 0.03, 0.26))) return picked(w, d, f);
      return broken(w, d, f, f.x, f.y);
    }
  } else {
    const h = w.r(r, 'catching', 55), drop = (h >= 82 ? 0.008 : h >= 72 ? 0.008 + (82 - h) * 0.0018 : h >= 62 ? 0.026 + (72 - h) * 0.0055 : Math.min(0.24, 0.081 + (62 - h) * 0.009)) * (low || high ? 1.8 : 1) * (dr > 0.8 ? 1.4 : 1);
    if (R.chance(drop)) { addEvent(play, 'catch', w.t, { ...info, result: 'drop' }); w.act('drop', { id: r.id, h: f.h }); return w.finish('drop'); }
  }
  const type = laid ? 'diving' : tight ? (spec > 80 && R.chance(0.4) ? 'one-handed' : 'contested') : f.d > 22 ? 'over the shoulder' : 'in stride';
  w.catchType = type; w.air = clamp(Math.round(f.x), -9, w.toGoal); addEvent(play, 'catch', w.t, { ...info, result: 'catch', catchType: type });
  w.act('catch', { id: r.id, type, h: f.h, d: tight ? one.d.id : null }); w.caught = r; touched(w, r);
  if (laid) { r.x = f.x; r.y = f.y; w.fall(r, 1.3, { dive: true }); w.give(r); w.spot = r.x; return w.finish(r.x >= w.toGoal ? 'td' : 'down', { by: null }); }
  if (tight) { r.vx *= 0.55; r.vy *= 0.55; } else if (low || high) { r.vx *= 0.7; r.vy *= 0.7; }
  w.take(r); r.tk = (tight ? 0.1 : 0.2) + w.t;   // a beat to secure it before anybody can wrap him up clean
}

function broken(w, d, f, x, y, dive = false) {
  addEvent(w.play, 'catch', w.t, { target: f.to.id, def: d.id, result: 'breakup', contested: true, sep: 0, dove: dive }); w.act('breakup', { id: d.id, r: f.to.id, x, y, dive }); w.cover = d; w.finish('breakup', { by: d });
}
export function picked(w, d, f) {
  addEvent(w.play, 'catch', w.t, { target: f.to.id, def: d.id, result: 'int', contested: true, sep: 0 }); w.act('pick', { id: d.id, r: f.to.id }); w.cover = d; w.int = d; w.intAt = d.x; w.dir = -1; if (f.to.laid) w.fall(f.to, 0.9, { lay: true });
  if (d.x > w.toGoal + 1.5) { w.give(d); w.spot = d.x; w.tackler = null; return w.finish('kneel'); }   // deep in the end zone: he takes the touchback
  w.take(d); d.tk = w.t + 0.35;
}
