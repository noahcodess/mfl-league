// Diving, live. A runner about to get caught lays out for the first down, the goal line or the pylon, and a receiver leaves his feet for a ball he can't run
// to. A dive is worth a yard or so of ball reaching out in front, never a free gain, and it ends the play where he lands. The defense stops one by getting
// to him before he takes off, meeting him in the air, or grabbing a leg as he goes. A ball held way out there is easier to knock loose, too.
import { addEvent } from './simReport.js';
import { clamp } from './simCore.js';
import { WIDE, skill, gap } from './liveWorld.js';
import { legs, grip } from './liveHold.js';

const REACH = 0.72;   // how far in front of him the ball is at full stretch

// Somebody's about to get him, and he won't get there on his feet first.
function caught(w, c, need, on) {
  let soon = 9, crowd = 0;
  for (const d of w.dee) {
    if (d.down > w.t || d.stun > w.t) continue; const g = gap(d, c); if (g > 2.7) continue;
    if (g < 1.7 && d.x > c.x - 0.2) crowd += 1; if (d.tie) { if (g < 1.1 && d.x > c.x) soon = Math.min(soon, 0.3); continue; }
    const close = -((c.vx - d.vx) * (c.x - d.x) + (c.vy - d.vy) * (c.y - d.y)) / (g || 1); if (close > 0.5) soon = Math.min(soon, Math.max(0, g - 1.1) / close);
  }
  return { soon, crowd, late: soon < 0.34 && soon < need / Math.max(1.5, on) };
}

// Does he go for it? Asked while he's near the sticks or the goal line, about to be hit. Heads-up runners know how far they can get. Others leave too early.
export function dives(w, c) {
  if (!c.off || w.dir < 0 || w.phase !== 'run' || w.kick || w.sat || c.diveNo > w.t || c.tripped > w.t) return false;
  const s = w.G.s, goal = w.toGoal - c.x, left = s.toGo - c.x, mark = goal <= 2.9 ? 'goal' : left > 0.2 && left <= 2.6 ? 'first' : null, on = c.vx; if (!mark || on < 1.4) return false;
  const need = mark === 'goal' ? goal : left, { soon, crowd, late } = caught(w, c, need, on); if (!late) return false;
  const eyes = skill(w.r(c, 'vision', w.r(c, 'awareness', 60)), 45, 88), leap = clamp(0.5 + on * 0.13 + (w.r(c, 'agility', w.r(c, 'speed', 60)) - 65) / 110, 0.55, 1.7), think = leap + REACH + w.R.gauss(0, 0.08 + 0.42 * (1 - eyes));
  c.diveNo = w.t + 0.3; const big = mark === 'goal' || s.down >= 3;
  if (think < need && !(big && think > need - 0.4 && w.R.chance(0.25))) return false;   // too far: he'd rather keep his feet and fight for it
  let p = mark === 'goal' ? 0.82 : s.down === 4 ? 0.85 : s.down === 3 ? 0.6 : 0.13;   // early downs: the sticks aren't worth giving up the run
  if (c.key === 'QB') p *= clamp(0.55 + (w.r(c, 'toughness', 60) - 60) / 60, 0.35, 0.95);
  if (!w.R.chance(p)) return false;
  const kind = mark === 'goal' && crowd > 1 && goal < 2 ? 'over' : mark === 'goal' && Math.abs(c.y) > 16 ? 'pylon' : on < 4.2 ? 'lunge' : 'superman', dur = kind === 'over' ? 0.45 : 0.36, vy = kind === 'pylon' ? clamp(c.vy, -2, 2) : c.vy * 0.35;
  c.dive = { t0: w.t, dur, kind, mark, at: c.x + need, vx: leap / dur, vy, tried: new Set() }; c.hold = null; c.air = true; w.dove = { kind, for: mark, by: c.id };
  c.brain = (b) => { b.vx = c.dive.vx; b.vy = c.dive.vy; }; w.act('dive', { id: c.id, how: kind, dur, for: mark, soon: Math.round(soon * 100) / 100 }); addEvent(w.play, 'dive', w.t, { by: c.id, for: mark, kind });
  return true;
}

// Every step while he's in the air. down(w, d, c, spot, how): he's been brought down there (liveTackle).
export function flying(w, c, down) {
  const D = c.dive, u = clamp((w.t - D.t0) / D.dur, 0, 1), ball = c.x + REACH * Math.min(1, u * 1.7), over = D.kind === 'over';
  if (Math.abs(c.y) > WIDE) { w.spot = Math.min(ball, w.toGoal - 0.51); if (ball >= w.toGoal && Math.abs(c.y) < WIDE + 0.6) return landed(w, c, down, w.toGoal); return w.finish('oob', { by: null }); }
  if (D.mark === 'goal' && ball >= w.toGoal) return landed(w, c, down, w.toGoal);
  for (const d of w.dee) {
    if (d.down > w.t || d.stun > w.t || D.tried.has(d)) continue; const g = gap(d, c); if (g > 1.25) continue;
    D.tried.add(d); if (d.tie && !w.R.chance(0.3)) continue;
    const front = d.x - c.x > 0.1, edge = (grip(w, d) - legs(w, c)) / 70, tall = over ? (skill(w.r(d, 'strength', 60), 50, 90) - 0.8) * 0.2 : 0;
    if (!w.R.chance(clamp((front ? 0.37 : 0.22) + edge + tall - (d.tie ? 0.12 : 0), 0.08, 0.82))) { d.noTry = w.t + 0.6; continue; }
    w.stretch = true; return down(w, d, c, front ? Math.min(ball, c.x + clamp(w.R.gauss(0.35, 0.3), -0.3, 0.7)) : c.x + (1 - u) * D.vx * D.dur * 0.4 + 0.3, front ? 'air' : 'leg');   // met head on, or by the ankle
  }
  if (u >= 1) landed(w, c, down, ball);
}
// He came down on his own terms: whoever's closest touches him down.
function landed(w, c, down, spot) {
  const d = w.dee.filter((b) => b.down <= w.t && gap(b, c) < 1.8).sort((a, b) => gap(a, c) - gap(b, c))[0]; w.stretch = true;
  if (d) return down(w, d, c, spot, 'touch');
  w.spot = spot; w.finish(spot >= w.toGoal ? 'td' : 'down', { by: null });
}
const WAY = { over: 'goes over the top', pylon: 'dives for the pylon', lunge: 'lunges for the line', superman: 'dives for the goal line' };
// How the report says it. A touchdown: '... dives for the pylon'. Short of it or past the sticks: the end of the sentence.
export const diveTd = (w) => (w.dove ? `... ${WAY[w.dove.kind]}` : '');
export const diveEnd = (w, play, gain) => (!w.dove ? '' : w.dove.for === 'goal' ? `, ${WAY[w.dove.kind]} but he's short` : gain >= play.before.toGo ? ', diving for the first down' : ', dives for the first down but he\'s short');

// ---- catches ----
// The ball's almost there and he isn't: does he lay out for it? left: seconds until it lands. dist: how far he is from the spot.
export function laysOut(w, r, f, left, dist) {
  if (r.laid != null || left > 0.34 || left < 0.08) return;
  const go = Math.min(r.top * 1.04, Math.hypot(r.vx, r.vy) + 1.6) * left, miss = Math.max(0, dist - go); if (miss < 1.2 + skill(w.r(r, 'catching', 55)) * 0.24) return;   // he can still run under it
  r.laid = false; if (miss > 2.6 || f.h > 1.85 || Math.abs(f.y) > WIDE - 0.3) return;   // nowhere near it, over his head, or going out: nothing to dive for
  const spec = skill(w.r(r, 'spectacular_catch', 45), 45, 92), s = w.G.s; if (!w.R.chance(clamp(0.42 + spec * 0.42 + (s.down >= 3 ? 0.12 : 0), 0.35, 0.95))) return;
  r.laid = true; const kind = f.h < 0.5 ? (w.R.chance(0.5) ? 'scoop' : 'flat') : w.R.chance(0.3) ? 'one' : 'flat', v = Math.min(r.top * 1.05, Math.hypot(r.vx, r.vy) + 1.2), d = dist || 1;
  r.vx = ((f.x - r.x) / d) * v; r.vy = ((f.y - r.y) / d) * v; r.brain = () => {}; r.laidHow = kind; w.act('layout', { id: r.id, how: kind, left: Math.round(left * 100) / 100 }); addEvent(w.play, 'dive', w.t, { by: r.id, for: 'catch', kind });
}
// How much farther a dive gets him, and does he hang on to it once he's stretched out like that?
export const layReach = (w, r) => (r.laid ? 0.85 + skill(w.r(r, 'spectacular_catch', 45), 50, 95) * 0.45 : 0);
export const hangsOn = (w, r, past, tight) => w.R.chance(past <= 0 ? 0.92 : clamp(0.5 + skill(w.r(r, 'spectacular_catch', 45), 45, 95) * 0.3 + skill(w.r(r, 'catching', 55), 50, 92) * 0.12 - past * 0.18 - (tight ? 0.1 : 0), 0.18, 0.88));
// A defender a step late throws himself at it. Good hands and a good jump on it get a fingertip there. Returns him, or null.
export function diveAway(w, f, foes) {
  const x = foes.find(({ d, s }) => s > 1.2 && s < 2.1 && Math.hypot(d.vx, d.vy) > 3 && (f.x - d.x) * d.vx + (f.y - d.y) * d.vy > 0);
  return x && w.R.chance(0.01 + skill(w.r(x.d, 'ball_skills', 48), 45, 92) * 0.05) ? x.d : null;
}
