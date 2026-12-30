// Hands on the receiver. In press coverage the corner gets into his chest at the line and they fight: the receiver's Release, Agility and
// weight against the corner's Press, strength and weight. Up there it's legal. Hang on too long, or drag it past the line, and it's
// holding, if an official sees it. Downfield a beaten defender may grab a jersey, or get there before the ball does: pass
// interference. The officials miss some of it, just like the real ones.
import { clamp, top } from './simCore.js';
import { DT, steer, gap } from './liveWorld.js';

const lb = (b) => b.p.weight || 200, LINE = 1.9;   // yards past the ball where "at the line" ends
export function jam(w, r, c) {
  const strong = (top(w.G, r.p, ['strength', 'catch_traffic'], 52) - top(w.G, c.p, ['strength', 'tackling'], 52)) * 0.12 + (lb(r) - lb(c)) * 0.13, edge = w.r(r, 'release', 55) * 0.65 + w.r(r, 'agility', 60) * 0.35 - w.r(c, 'press', 55) + strong + w.R.gauss(0, 10);
  r.jam = { by: c, on: false, won: 0, rate: 2.5 * Math.exp(edge / 30), push: clamp(0.25 + strong / 9 + w.R.gauss(0, 0.25), -0.6, 1.5), wob: w.R.r() * 6, t0: 0 };
}

// The receiver's side of it, every step. True while he's still being held up.
export function handFight(r, w) {
  const j = r.jam, c = j.by, t = w.t;
  if (!j.on) {
    if (t > 0.9 || c.down > t) { r.jam = null; return false; }
    if (gap(r, c) > 1.05) return false;
    j.on = true; j.t0 = t; r.tie = c.tie = j; j.y = r.y; w.act('jam', { id: r.id, d: c.id });
  }
  const el = t - j.t0; j.won += j.rate * DT * (1 + w.R.gauss(0, 0.6));
  if (j.won >= 1 || el > 1.7) return breakOff(r, w, j, el);
  r.vx = r.vx * 0.6 + j.push * (0.4 + j.won) * 0.4; r.vy = Math.sin(t * 8 + j.wob) * 0.7; r.doing = Math.sin(t * 5 + j.wob) > 0.2 ? 'chop' : 'press';
  const past = c.x - LINE; if (past > 0 || el > 0.95) foul(w, 'hold', c, r, (0.17 + Math.max(0, past) * 0.6 + Math.max(0, el - 0.95) * 0.45) * DT, 0.5);
  return true;
}
function breakOff(r, w, j, el) {
  const c = j.by, quick = el < 0.3; r.jam = null; r.tie = c.tie = null; r.beatPress = quick; c.pressed = quick ? 'beat' : el > 0.75 ? 'won' : 'even'; w.act('letgo', { id: r.id, d: c.id });
  w.pose(r, w.R.chance(0.5) ? 'armover' : 'rip', 0.3); const k = clamp((el - 0.15) / 0.75, 0, 1); r.vx = Math.max(r.vx, 4.4 - 3 * k); c.vx = 0.2 + 3.4 * k; r.vy += (r.y >= c.y ? 1 : -1) * 1.6;   // a quick win and he's by him; a long fight and the corner's already running with him
  if (quick && w.R.chance(0.3)) { c.stun = w.t + 0.35; w.pose(c, 'stumble', 0.35); } return false;
}
// The corner's side: right in his chest. True while he's on him.
export function onHim(c, w) {
  const r = c.man, j = r?.jam; if (!j || j.by !== c) return false;
  if (!j.on) { c.doing = 'press'; steer(c, r.x + 0.8, r.y, 0.6); return true; }
  const vx = (r.x + 0.78 - c.x) / DT, vy = (r.y + Math.sin(w.t * 4 + j.wob) * 0.25 - c.y) / DT, v = Math.hypot(vx, vy), k = v > 5 ? 5 / v : 1; c.vx = vx * k; c.vy = vy * k; c.doing = w.t - j.t0 > 0.45 ? 'jersey' : 'press'; return true;
}

const calls = (w) => w.G.opts?.penaltyRate ?? 1;   // the league's own setting for how many flags there are
// He did something he shouldn't. p: the chance he does it right now. sees: the chance an official does. Only the first one on a play counts.
function foul(w, kind, by, on, p, sees) {
  if (w.foul?.seen || !w.R.chance(p)) return false; w.foul = { kind, by, on, t: w.t, x: on.x, seen: w.R.chance(Math.min(0.95, sees * calls(w))) }; return true;
}
const loose = (w, d) => Math.exp((62 - w.r(d, 'awareness', w.r(d, 'play_rec', 60))) / 30);   // a disciplined defender keeps his hands off
function hold(w, d, r, sec) { r.grabbed = d; r.grabTo = w.t + sec; w.pose(d, 'jersey', sec); w.act('jam', { id: r.id, d: d.id }); }
export function dropped(w, r) { if (r.grabbed && w.t >= r.grabTo) { w.act('letgo', { id: r.id, d: r.grabbed.id }); r.grabbed = null; } return !!r.grabbed; }

// Man coverage downfield: he's beat, and he's close enough to grab some jersey.
export function tempted(w, d, r) {
  if (r.grabbed) { if (dropped(w, r) && r.grabbed === d) { d.doing = 'jersey'; steer(d, r.x - 0.3, r.y + d.lev * 0.5, 1); r.vx *= 0.955; r.vy *= 0.955; return true; } return false; }
  if (w.t < 1.1 || r.x < 4 || r.x < d.x - 0.5 || gap(d, r) > 1.5) return false;
  if (!w.R.chance(0.09 * loose(w, d) * (d.x - r.x < -0.7 ? 1.8 : 1) * DT)) return false;
  hold(w, d, r, 0.3 + w.R.r() * 0.4); foul(w, 'hold', d, r, 1, 0.62); return true;
}
// The ball's on the way: getting there early. Called every step of the flight.
export function early(w, f, u) {
  const r = f.to; if (!r) return; if (r.grabbed) { dropped(w, r); if (r.grabbed) { r.vx *= 0.95; r.vy *= 0.95; f.hit = true; if (!f.dpi && f.d > 6) { f.dpi = true; w.foul = { kind: 'dpi', by: r.grabbed, on: r, t: w.t, x: f.x, seen: w.R.chance(Math.min(0.95, (f.bait ? 0.78 : 0.66) * calls(w))) }; } } return; }
  if (f.dpi || u < 0.45 || u > 0.96 || f.d < 7) return;
  for (const d of w.dee) if (d.down <= w.t && !d.tie && d.job && !d.job.rush && gap(d, r) < 1.15) {
    const late = Math.hypot(d.x - f.x, d.y - f.y) > Math.hypot(r.x - f.x, r.y - f.y); if (!w.R.chance(0.17 * loose(w, d) * (late ? 1.6 : 0.6) * DT)) continue;
    f.dpi = f.hit = true; hold(w, d, r, 0.35); w.foul = { kind: 'dpi', by: d, on: r, t: w.t, x: f.x, seen: w.R.chance(Math.min(0.95, 0.66 * calls(w))) }; r.vx *= 0.75; r.vy *= 0.75; return;
  }
}

// The quarterback's side: he sees his man getting held downfield and throws it up over both of them for the flag. A good reader
// sees it. A bad one thinks he saw it.
export function drawFlag(w, q) {
  if (q.baited || w.t < q.first - 0.3) return null;
  for (const r of w.runners) {
    if (r.x < 7 || r.x > w.toGoal + 5) continue; const real = r.grabbed && r.grabTo - w.t > 0.08, near = !real && r.route && w.dee.some((d) => d.man === r && gap(d, r) < 0.95);
    if (real ? w.R.chance(0.02 + 0.13 * q.eyes) : near && w.R.chance(0.0022 * (1.3 - q.eyes))) { q.baited = true; if (real) r.grabTo += 0.5; return r; }
  }
  return null;
}
