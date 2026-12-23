// Tackling, live. Whoever actually gets to him takes his shot: his Tackling and angle against the runner's moves and power.
// Miss, and he's on the ground or out of the play while the runner keeps going. Make it, and the runner falls the way his
// weight was carrying him. Big hits can knock the ball out, and then it belongs to whoever gets to it.
import { addEvent, mph } from './simReport.js';
import { clamp, odds, top, stat, val } from './simCore.js';
import { WIDE, gap } from './liveWorld.js';
import { slides } from './liveScramble.js';

const DODGE = [['elusiveness', 'juke'], ['break_tackle', 'truck'], ['run_after_catch', 'stiff arm'], ['agility', 'spin'], ['break_sack', 'shake']];

export function contact(w) {
  const c = w.carrier, t = w.t, end = w.dir > 0 ? w.toGoal : w.toGoal - 100;
  if ((c.x - end) * w.dir >= 0) return w.finish('td');
  if (Math.abs(c.y) > WIDE) { const by = (c.off ? w.dee : w.off).filter((d) => d.down <= t && gap(d, c) < 2.2)[0]; w.spot = c.x; return w.finish('oob', { forced: !!by, by }); }
  if (slides(w, c)) return;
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
  const { G, R, play } = w, sp = Math.hypot(c.vx, c.vy), elude = top(G, c.p, ['elusiveness', 'break_tackle', 'run_after_catch', 'break_sack'], 40) * 0.65 + val(G, c.p, 'speed', 50) * 0.2 + (c.p.r.vision != null || c.p.r.route_running != null ? 11 : 9);
  const sure = w.r(d, 'tackling', 45) * 0.62 + w.r(d, 'pursuit', 50) * 0.18 + w.r(d, 'speed', 50) * 0.2;
  let p = clamp(odds(sure - elude * (1 - c.ran) + (w.phase === 'pocket' ? 25 : 41) + (sp < 3.5 ? 12 : sp < 6 ? 5 : 0) + (front ? 0 : 3) + (w.hits || 0) * 9 - (c.off && sp > 8.5 && front ? 5 : 0) - (w.kick?.slip || 0), 16), 0.5, 0.975);
  if (d.key === 'K') p *= 0.5;   // kickers aren't tacklers
  if (held) p *= 0.09; else if (dive) p *= 0.6; if (w.t < (c.tk || 0) && !front) p *= 0.7;
  if (R.chance(p)) { bring(w, d, c, sp, dive); return true; }
  d.noTry = w.t + (held ? 0.7 : 1.1); if (held) return false;
  const move = dive ? 'outrun' : DODGE.map(([k, m]) => [c.p.r[k] ?? 0, m]).sort((a, b) => b[0] - a[0])[R.chance(0.68) ? 0 : 1][1], at = Math.round(w.dir > 0 ? c.x : w.intAt - c.x);
  addEvent(play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'broken', move, at }); stat(play, c.p, 'brk'); stat(play, d.p, 'miss');
  w.act('broken', { id: c.id, d: d.id, move, dive: !!dive, side: Math.sign(d.y - c.y) || 1 });
  const keep = move === 'truck' ? 0.62 : move === 'stiff arm' ? 0.86 : 0.76; if (!dive) { c.vx *= keep; c.vy *= keep; if (move === 'juke' || move === 'spin' || move === 'shake') c.vy -= (Math.sign(d.y - c.y) || 1) * (1.8 + c.cut * 1.6); }
  if (dive || move === 'truck' || R.chance(0.55)) w.fall(d, 1.3, { whiff: true, move }); else { d.stun = w.t + 0.55; w.pose(d, 'stumble', 0.5); }
  w.hits = (w.hits || 0) + 0.5; return false;
}

// Down he goes: his momentum and his power against the hit decide the last yard.
function bring(w, d, c, sp, dive) {
  const { G, R, play } = w, end = w.dir > 0 ? w.toGoal : w.toGoal - 100, on = c.vx * w.dir, pow = (top(G, c.p, ['break_tackle', 'strength', 'run_after_catch'], 50) - w.r(d, 'hit_power', w.r(d, 'strength', 55))) / 60;
  const sack = w.phase === 'pocket', fwd = sack ? -0.4 : clamp(on * (dive ? 0.2 : 0.13) + pow + R.gauss(0.28, 0.4), on > 1 ? 0 : -0.8, 2.1); let spot = c.x + fwd * w.dir;
  if (!sack && w.dir > 0) {   // just short of the sticks or the goal line: a heads-up runner reaches for it
    const iq = (w.r(c, 'vision', w.r(c, 'awareness', 60)) - 60) / 100, mark = [G.s.toGo, w.toGoal].filter((m) => m > spot).sort((a, b) => a - b)[0];
    if (mark != null && mark - spot <= 1 && R.chance(clamp(0.38 + iq * 0.7, 0.22, 0.68))) { w.reach = mark === w.toGoal ? 'goal' : 'first'; spot = mark + (w.reach === 'goal' ? 0 : 0.2); addEvent(play, 'reach', w.t, { by: c.id, for: w.reach }); }
  }
  const td = (spot - end) * w.dir >= 0 && !sack; w.tackler = d; w.spot = td ? end : spot;
  addEvent(play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'made', at: Math.round(w.dir > 0 ? spot : w.intAt - spot), ...(dive ? { move: 'run down' } : {}) }); if (!sack) stat(play, d.p, 'tkl');
  const ran = w.dir > 0 ? c.dist : 0; if (ran >= 8) addEvent(play, 'speed', w.t, { id: c.id, mph: mph(val(G, c.p, 'speed', 50), c.ran), yards: Math.round(ran) });
  const help = (c.off ? w.dee : w.off).find((b) => b !== d && b.down <= w.t && !b.tie && gap(b, c) < 1.9);
  w.act('tackle', { id: c.id, d: d.id, dive: !!dive, fwd: Math.round(fwd * 100) / 100, hard: sp > 6.5 && !dive && w.r(d, 'hit_power', 55) > 70, front: (c.x - d.x) * w.dir < 0, help: help?.id || null, sack });
  const pf = grip(w, c) * (sack ? 0.074 : clamp(0.0122 * (w.reach ? 1.6 : 1) * (1 + (w.r(d, 'hit_power', 55) - 60) / 70) * (1 - (w.r(c, 'carrying', 62) - 60) / 80), 0.002, 0.034));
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
