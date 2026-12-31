// Tackling, live. Whoever actually gets to him takes his shot: his Tackling and angle against the runner's moves and power. A clean shot is a
// pair of arms around him (liveHold): he gets dragged down, or he breaks out of it. A dive can take his legs, trip him for a second, or miss. A big
// hit ends it right there. And a strong, heavy runner at full speed can go right over a man. Big hits can knock the ball out, and then it belongs to whoever gets to it.
import { addEvent, mph } from './simReport.js';
import { clamp, odds, top, stat, val } from './simCore.js';
import { WIDE, skill, gap } from './liveWorld.js';
import { slides, sitsDown } from './smartSlide.js';
import { seize, wrestle, runsOver, legs, grip as hands } from './liveHold.js';
import { dives, flying } from './liveDive.js';

const DODGE = [['elusiveness', 'juke'], ['break_tackle', 'stiff arm'], ['run_after_catch', 'stiff arm'], ['agility', 'spin'], ['break_sack', 'shake']];

export function contact(w) {
  const c = w.carrier, t = w.t, end = w.dir > 0 ? w.toGoal : w.toGoal - 100; if (c.dive) return flying(w, c, down);
  if ((c.x - end) * w.dir >= 0) return w.finish('td');
  if (Math.abs(c.y) > WIDE) { const by = (c.off ? w.dee : w.off).filter((d) => d.down <= t && gap(d, c) < 2.2)[0]; w.spot = c.x; return w.finish('oob', { forced: !!by, by }); }
  if (c.hold) {   // somebody already has him: he fights it, and anybody close jumps on
    const by = wrestle(w, c); if (by) return bring(w, by, c, Math.hypot(c.vx, c.vy)); if (!c.hold) return;
    for (const d of c.off ? w.dee : w.off) if (c.hold.men.length < 3 && d.down <= t && d.stun <= t && d.tie !== c.tie && (!d.tie || w.R.chance(0.1)) && gap(d, c) < 1.45 && w.R.chance(0.5)) seize(w, d, c, (d.x - c.x) * w.dir > 0.2 ? 'hug' : 'back');
    return;
  }
  if (sitsDown(w, c) || slides(w, c) || dives(w, c)) return;
  for (const d of c.off ? w.dee : w.off) {
    if (d.down > t || d.noTry > t) continue;
    const dx = c.x - d.x, dy = c.y - d.y, g = Math.hypot(dx, dy); if (g > 1.75) continue;
    const close = ((c.vx - d.vx) * dx + (c.vy - d.vy) * dy) / (g || 1), held = !!d.tie, front = dx * w.dir < 0.35;   // close > 0: the runner's getting away
    if (g > 1.05) {   // just out of reach: dive at him or let him go
      if (held || d.stun > t || close < 0.6 || t < (c.tk || 0) || !w.R.chance(0.46)) continue;
      if (attempt(w, d, c, { dive: true, front })) return; continue;
    }
    if (d.stun > t && !w.R.chance(0.42)) continue;
    if (attempt(w, d, c, { held, front })) return;
  }
}

function attempt(w, d, c, { held, dive, front }) {
  const { G, R, play } = w, sp = Math.hypot(c.vx, c.vy), elude = top(G, c.p, ['elusiveness', 'break_tackle', 'run_after_catch', 'break_sack'], 40) * 0.56 + 5.6 + val(G, c.p, 'speed', 50) * 0.2 + (c.p.r.vision != null || c.p.r.route_running != null ? 11 : 9);
  const sure = w.r(d, 'tackling', 45) * 0.62 + w.r(d, 'pursuit', 50) * 0.18 + w.r(d, 'speed', 50) * 0.2;
  let p = clamp(odds(sure - elude * (1 - c.ran) + (w.phase === 'pocket' ? 25 : 41) + (sp < 3.5 ? 12 : sp < 6 ? 5 : 0) + (front ? 0 : 3) + (w.hits || 0) * 9 - (c.off && sp > 8.5 && front ? 5 : 0) - (w.kick?.slip || 0), 16), 0.5, 0.975);
  if (d.key === 'K') p *= 0.5;   // kickers aren't tacklers
  if (held) p *= 0.09; else if (dive) p *= 0.6; if (w.t < (c.tk || 0) && !front) p *= 0.7;
  p = 1 - (1 - p) * (dive ? 0.76 : held ? 1 : w.kick ? 0.9 : 0.47);   // getting there is most of it: some of these he still has to fight out of
  if (R.chance(p)) {
    if (!held && w.phase !== 'pocket' && WIDE - Math.abs(c.y) < (c.vy * Math.sign(c.y) > 1 ? 2.6 : 1.1) && R.chance(0.75)) return ride(w, d, c);
    const edge = legs(w, c) - hands(w, d), closing = -((c.vx - d.vx) * (c.x - d.x) + (c.vy - d.vy) * (c.y - d.y)) / (gap(c, d) || 1), pop = (w.r(d, 'hit_power', 52) - 50) / 45;
    if (dive) {
      if (R.chance(clamp(0.4 + edge / 70, 0.12, 0.7))) return trip(w, d, c, edge);
      if (R.chance(0.6)) { bring(w, d, c, sp, 'dive'); return true; } seize(w, d, c, 'low'); return true;
    }
    if (front && !held && closing > 6.5 && R.chance(clamp(0.1 + pop * 0.3, 0.02, 0.42))) { bring(w, d, c, sp, 'hit'); return true; }
    seize(w, d, c, held ? 'arm' : (d.x - c.x) * w.dir > 0.2 ? 'hug' : 'back'); return true;
  }
  d.noTry = w.t + (held ? 0.7 : 1.1); if (held) return false;
  const over = !dive && front && sp > 4 && R.chance(runsOver(w, c, d, sp)), move = dive ? 'outrun' : over ? 'truck' : DODGE.map(([k, m]) => [c.p.r[k] ?? 0, m]).sort((a, b) => b[0] - a[0])[R.chance(0.68) ? 0 : 1][1], at = Math.round(w.dir > 0 ? c.x : w.intAt - c.x);
  addEvent(play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'broken', move, at }); stat(play, c.p, 'brk'); stat(play, d.p, 'miss');
  w.act('broken', { id: c.id, d: d.id, move, dive: !!dive, side: Math.sign(d.y - c.y) || 1, feet: Math.round(100 * skill(w.r(c, 'elusiveness', w.r(c, 'agility', 50)), 50, 94)) / 100, done: w.t - (c.juked ?? -9) < 0.4 });
  const keep = move === 'truck' ? 0.66 : move === 'stiff arm' ? 0.86 : 0.76; if (!dive) { c.vx *= keep; c.vy *= keep; if (move === 'juke' || move === 'spin' || move === 'shake') c.vy -= (Math.sign(d.y - c.y) || 1) * (1.8 + c.cut * 1.6); }
  if (dive || over || R.chance(0.55)) w.fall(d, over ? 1.7 : 1.3, { whiff: true, over }); else { d.stun = w.t + 0.55; w.pose(d, 'stumble', 0.5); }
  w.hits = (w.hits || 0) + 0.5; return false;
}

// He's up against the sideline: the tackler doesn't have to bring him down, just shove him out.
function ride(w, d, c) {
  const { play } = w; w.spot = c.x; w.tackler = d; c.vy += Math.sign(c.y) * 2;
  addEvent(play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'made', at: Math.round(w.dir > 0 ? c.x : w.intAt - c.x), move: 'pushed out' }); stat(play, d.p, 'tkl'); w.finish('oob', { forced: true, by: d }); return true;
}

// He got a hand on his foot: the runner stumbles, nearly goes down, catches himself and keeps going (most of the time).
function trip(w, d, c, edge) {
  w.fall(d, 1.4, { whiff: true, low: true }); if (w.R.chance(clamp(0.24 - edge / 150, 0.06, 0.45))) { bring(w, d, c, Math.hypot(c.vx, c.vy), 'dive'); return true; }
  addEvent(w.play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'broken', move: 'trip', at: Math.round(w.dir > 0 ? c.x : w.intAt - c.x) }); stat(w.play, c.p, 'brk'); stat(w.play, d.p, 'miss');
  c.tripped = w.t + 0.55; c.vx *= 0.6; c.vy *= 0.5; d.noTry = w.t + 2; w.act('broken', { id: c.id, d: d.id, move: 'trip', dive: true, side: 1 }); return false;
}

// Down he goes: his momentum and his power against the hit decide the last yard. how: 'hit' (blown up), 'dive', or nothing when somebody had his arms around him.
function bring(w, d, c, sp, how = null) {
  const { G, R, play } = w, on = c.vx * w.dir, h = c.hold, pow = (top(G, c.p, ['break_tackle', 'strength', 'run_after_catch'], 50) - w.r(d, 'hit_power', w.r(d, 'strength', 55))) / 60;
  const sack = w.phase === 'pocket', fwd = sack ? -0.3 : how === 'hit' ? clamp(pow * 0.6 + R.gauss(0.1, 0.35), -0.8, 0.9) : h ? clamp(on * 0.12 + pow * 0.4 + R.gauss(0.08, 0.3), -0.3, 1.3) : clamp(on * 0.2 + pow + R.gauss(0.28, 0.4), on > 1 ? 0 : -0.8, 2.1); let spot = c.x + fwd * w.dir;
  if (h && !sack) spot = Math.max(spot * w.dir, h.best - 0.15) * w.dir;   // forward progress
  if (!sack && w.dir > 0) {   // just short of the sticks or the goal line: a heads-up runner reaches for it
    const iq = (w.r(c, 'vision', w.r(c, 'awareness', 60)) - 60) / 100, mark = [G.s.toGo, w.toGoal].filter((m) => m > spot).sort((a, b) => a - b)[0];
    if (mark != null && mark - spot <= 1 && R.chance(mark === w.toGoal && mark - spot < 0.51 ? 0.88 : clamp(0.38 + iq * 0.7, 0.22, 0.68))) { w.reach = mark === w.toGoal ? 'goal' : 'first'; spot = mark + (w.reach === 'goal' ? 0 : 0.2); addEvent(play, 'reach', w.t, { by: c.id, for: w.reach }); }
  }
  down(w, d, c, spot, how);
}
// He's down at that spot: who gets the tackle, whether the ball came out, and the whistle.
function down(w, d, c, spot, how = null) {
  const { G, R, play } = w, end = w.dir > 0 ? w.toGoal : w.toGoal - 100, sack = w.phase === 'pocket', h = c.hold, dive = how === 'dive', on = c.vx * w.dir, td = (spot - end) * w.dir >= 0 && !sack; w.tackler = d;
  if (!td && !sack && w.dir > 0) spot = Math.min(spot, end - 0.51);   // short is short: nobody's rounded into the end zone
  w.spot = td ? end : spot;
  addEvent(play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'made', at: Math.round(w.dir > 0 ? spot : w.intAt - spot), ...(dive ? { move: 'run down' } : how === 'hit' ? { move: 'big hit' } : how === 'air' ? { move: 'met in the air' } : how === 'leg' ? { move: 'caught a leg' } : {}) }); if (!sack) stat(play, d.p, 'tkl');
  const ran = w.dir > 0 ? c.dist : 0; if (ran >= 8) addEvent(play, 'speed', w.t, { id: c.id, mph: mph(val(G, c.p, 'speed', 50), c.ran), yards: Math.round(ran) });
  const help = h?.men[1]?.d || (c.off ? w.dee : w.off).find((b) => b !== d && b.down <= w.t && !b.tie && gap(b, c) < 1.9);
  w.act('tackle', { id: c.id, d: d.id, dive: !!dive, fwd: Math.round((spot - c.x) * w.dir * 100) / 100, hard: how === 'hit', how: h ? h.men[0].how : how, men: h ? h.men.map((m) => m.d.id) : [d.id], back: on < 0.8, front: (c.x - d.x) * w.dir < 0, help: help?.id || null, sack });
  const pf = grip(w, c) * (sack ? 0.074 : clamp(0.0122 * (w.reach ? 1.6 : w.stretch ? 1.9 : 1) * (1 + (w.r(d, 'hit_power', 55) - 60) / 70) * (1 - (w.r(c, 'carrying', 62) - 60) / 80), 0.002, 0.034));
  if (w.dir > 0 && !td && R.chance(pf)) return fumble(w, d, c);
  w.finish(td ? 'td' : sack ? 'sack' : 'down', { by: d });
}

// After a fumble everybody wraps two hands around it: that team is about half as likely to put it on the ground again for each one
// it's had today, and for the next few plays nobody on either side is loose with it.
function grip(w, c) {
  const f = w.G.loose, side = c.off ? w.play.off : w.play.def; if (!f) return 1;
  return 0.5 ** (f[side] || 0) * (w.play.n - f.n <= 6 ? 0.25 : 1);
}

// The ball's out: whoever gets there first has the best shot at it.
function fumble(w, d, c) {
  const { R, play } = w, bx = w.spot + R.gauss(0.4 * w.dir, 1.3), by = clamp(c.y + R.gauss(0, 1.4), -26, 26), near = w.list.filter((b) => b.down <= w.t || b === c).map((b) => ({ b, s: Math.hypot(b.x - bx, b.y - by) / b.top + (b === c ? 0.35 : b.tie ? 0.3 : 0) + R.r() * 0.75 })).sort((m, n) => m.s - n.s)[0].b, lost = near.off !== c.off;
  addEvent(play, 'fumble', w.t, { by: c.id, forcedBy: d.id, recoveredBy: near.id, lost }); w.act('fumble', { id: c.id, x: bx, y: by, by: near.id });
  w.G.loose = { ...w.G.loose, n: play.n, [c.off ? play.off : play.def]: (w.G.loose?.[c.off ? play.off : play.def] || 0) + 1 };
  stat(play, c.p, 'fum'); stat(play, d.p, 'ff'); if (lost) { stat(play, c.p, 'fuml'); stat(play, near.p, 'fr'); }
  w.fum = { lost, at: bx, forcedBy: d.p, recoveredBy: near.p }; w.finish(w.phase === 'pocket' ? 'sack' : 'down', { by: d });
}
