// Arms around him. A tackle isn't a switch: the tackler grabs the runner and hangs on, his weight drags the runner down to a crawl while the legs
// keep driving, help arrives and piles on, and either he goes down or he rips himself loose. Break Tackle, strength and weight
// decide how long he stays up and how far he drags people; Tackling decides how well they hold on.
import { addEvent } from './simReport.js';
import { clamp, top, stat } from './simCore.js';
import { DT, steer, gap } from './liveWorld.js';

const lb = (b) => b.p.weight || 215;
// How hard he is to bring down once somebody has him, and how hard he is to run over. About 50 to 90, like a rating.
export const legs = (w, c) => top(w.G, c.p, ['break_tackle', 'run_after_catch', 'break_sack'], 46) * 0.62 + top(w.G, c.p, ['strength', 'toughness'], 55) * 0.2 + 12 + (lb(c) - 210) * 0.14;
export const grip = (w, d) => w.r(d, 'tackling', 46) * 0.6 + top(w.G, d.p, ['strength', 'hit_power'], 52) * 0.22 + 12 + (lb(d) - 215) * 0.07;
// Can he run this man over? Break Tackle, strength and weight at full speed, against a tackler's size, strength and Tackling.
export function runsOver(w, c, d, sp) {
  const go = top(w.G, c.p, ['break_tackle', 'run_after_catch'], 40) * 0.5 + top(w.G, c.p, ['strength', 'toughness'], 50) * 0.25 + (lb(c) - 200) * 0.42 + (sp - 6) * 3.2, stay = w.r(d, 'tackling', 48) * 0.35 + top(w.G, d.p, ['strength', 'hit_power'], 50) * 0.4 + (lb(d) - 200) * 0.34;
  return clamp(0.22 + (go - stay) / 105, 0.01, 0.48);
}

// Whoever was blocking him (or being blocked by him) loses him.
function comeOff(w, d) {
  for (const x of w.duels || []) if (x.d === d && !x.off) { x.off = x.lost = x.beat = true; x.o.tie = null; if (w.phase === 'pocket') x.o.brain = (b) => steer(b, b.x, b.y, 0.3, true); }
  for (const o of w.list) if (o.hitch?.d === d) { o.hitch = null; o.tie = null; o.rest = w.t + 0.6; }
  d.tie = null;
}

// He's got him. how: 'hug' (square, chest to chest), 'back' (from behind or the side), 'low' (around the legs), 'arm' (one arm, coming off a block).
export function seize(w, d, c, how) {
  comeOff(w, d); const g = gap(d, c) || 0.5, reach = how === 'low' ? 0.8 : 0.56, dx = (d.x - c.x) / g, dy = (d.y - c.y) / g;
  const h = (c.hold ||= { men: [], t0: w.t, best: c.x * w.dir, brain: c.brain, tie: {}, rip: legs(w, c) });
  h.men.push({ d, how, x: dx * reach, y: Math.abs(dy) < 0.4 ? (dy < 0 ? -0.24 : 0.24) : dy * reach * 0.8 }); d.tie = c.tie = h.tie; d.stun = 0;
  if (h.men.length === 1) c.brain = () => towed(w, c, h); d.brain = () => hang(w, c, h, d);
  w.act('grab', { id: c.id, d: d.id, how, n: h.men.length });
}
function towed(w, c, h) {   // carrying him along: every man on his back slows him more
  const n = h.men.length, edge = (h.rip - grip(w, h.men[0].d)) / 30, front = h.men[0].how === 'hug', k = Math.exp(-DT / (clamp(0.24 + edge * 0.1, 0.12, 0.44) / (0.55 + 0.45 * n) * (front ? 0.85 : 1.15))), churn = clamp(1.1 + edge * 1.5, 0, 3) / n - (front ? 0.4 : 0);
  c.vx = c.vx * k + churn * w.dir * (1 - k); c.vy *= k; h.best = Math.max(h.best, c.x * w.dir); c.doing = front && c.vx * w.dir < 0.9 ? 'heldB' : 'held';
  if (c.key === 'QB' && w.phase === 'pocket') { c.vx *= 0.9; c.doing = 'held'; }
}
function hang(w, c, h, d) {
  const m = h.men.find((x) => x.d === d), vx = (c.x + c.vx * DT + m.x - d.x) / DT, vy = (c.y + c.vy * DT + m.y - d.y) / DT, v = Math.hypot(vx, vy), k = v > 9.5 ? 9.5 / v : 1;
  d.vx = vx * k; d.vy = vy * k; d.doing = m.how === 'low' ? 'hugLow' : m.how === 'hug' ? 'hug' : 'hugB';
}

// Every twentieth of a second: does he go down, or does he get away? Returns the man who brought him down, or null.
export function wrestle(w, c) {
  const h = c.hold, n = h.men.length, el = w.t - h.t0, sp = Math.hypot(c.vx, c.vy), d = h.men[0].d, sack = w.phase === 'pocket', edge = h.rip - grip(w, d), arm = h.men[0].how === 'arm';
  if (el < 0.12) return null;
  const down = 4.1 * Math.exp(-edge / 34) * (1 + 0.95 * (n - 1)) * (sp < 2 ? 1.6 : 1) * (sack ? 1.5 : 1) * (arm ? 0.6 : 1), loose = (n > 1 ? 0.1 : arm ? 0.8 : 0.2) * Math.exp(edge / 21) * (sp < 1.5 ? 0.45 : 1);
  if (el > 1.35 || w.R.chance(1 - Math.exp(-down * DT))) return d;
  if (w.R.chance(1 - Math.exp(-loose * DT))) breakFree(w, c);
  return null;
}
function breakFree(w, c) {
  const h = c.hold; let first = true;
  for (const { d } of h.men) {
    addEvent(w.play, 'tackle', w.t, { def: d.id, carrier: c.id, result: 'broken', move: 'shed', at: Math.round(w.dir > 0 ? c.x : w.intAt - c.x) }); stat(w.play, d.p, 'miss'); d.tie = null; d.noTry = w.t + 1.2; d.brain = (b) => w.pursue(b);
    w.act('letgo', { id: c.id, d: d.id }); if (first || w.R.chance(0.5)) w.fall(d, 1.3, { whiff: true }); else d.stun = w.t + 0.6; first = false;
  }
  stat(w.play, c.p, 'brk'); w.act('broken', { id: c.id, d: h.men[0].d.id, move: 'shed', side: 1 }); c.hold = null; c.tie = null; c.brain = h.brain; c.vx += w.dir * 0.8; c.lane = null; w.hits = (w.hits || 0) + 0.5;
  if (w.phase === 'pocket') { c.release = null; c.shook = true; }   // the quarterback spun out of it: he's on the move now (liveQb)
}
