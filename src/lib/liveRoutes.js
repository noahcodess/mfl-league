// Receivers, live: each one gets off the line (through a jam if he's pressed), runs the route the play drew up at his own
// speed, sinks his hips at the break and comes out of it as sharply as his Route Running allows. Nobody tells him he's
// open: he gets open or he doesn't. When the play breaks down he works back to his quarterback.
import { clamp } from './simCore.js';
import { routeFor } from './sceneRoutes.js';
import { steer, skill } from './liveWorld.js';

const DEPTH = { quick: { WR1: 5, WR2: 4, TE: 4, RB: 1 }, short: { WR1: 8, WR2: 7, TE: 6, RB: 2 }, medium: { WR1: 15, WR2: 12, TE: 9, RB: 3 }, deep: { WR1: 26, WR2: 24, TE: 16, RB: 3 } };

export function setRoutes(w) {
  const { G, R, O, call } = w, room = w.toGoal + 8.6; w.runners = [];
  for (const k of ['WR1', 'WR2', 'TE', 'RB']) {
    if (k === 'RB' && w.rbBlocks) continue;
    const r = O[k], fixed = call.depths?.[k], d0 = fixed === 0 ? 0 : (fixed ?? DEPTH[call.sub]?.[k] ?? 6) * (0.88 + R.r() * 0.24), d = Math.min(d0, room - 1.5);
    const pts = routeFor(call.concept, k, r.y0, d, w.play.n + k.length).map(([x, y]) => [Math.min(x, room - 0.8), y]), n = pts.length, last = pts[n - 1], prev = pts[n - 2] || [r.x0, r.y0];
    const m = Math.hypot(last[0] - prev[0], last[1] - prev[1]) || 1, u = [(last[0] - prev[0]) / m, (last[1] - prev[1]) / m];
    r.route = { pts, i: 0, u, sharp: skill(w.r(r, 'route_running', 55), 50, 86), done: false, ripe: false, settle: u[0] < 0.35 && last[0] - r.x0 < 19 && Math.abs(last[1] - prev[1]) < 4.2, late: k === 'RB' ? 0.25 : k === 'TE' ? 0.05 : 0, depth: d };
    r.hist = []; r.brain = runRoute; w.runners.push(r);
  }
}

// The press at the line: his Release against the corner's hands decides how long he's held up.
export function jam(w, r, c) {
  const e = w.r(r, 'release', 55) - w.r(c, 'press', 55) + w.R.gauss(0, 14); r.jam = { until: 0.28 + clamp(0.32 - e / 60, 0, 0.75), by: c }; r.beatPress = e > 12; c.pressed = e > 12 ? 'beat' : e < -10 ? 'won' : 'even';
}

function runRoute(r, w) {
  const q = r.route, t = w.t; r.hist.push(r.x, r.y, r.vx, r.vy);
  if (t < q.late + 0.04) return;
  if (r.jam && t < r.jam.until) { r.doing = 'press'; steer(r, r.x + 2, r.y0 + Math.sin(t * 9) * 0.8, 0.26); return; }   // hand fighting at the line
  if (q.done) { after(r, w, q); return; }
  const [px, py] = q.pts[q.i], d = Math.hypot(px - r.x, py - r.y), nx = q.pts[q.i + 1];
  let eff = 1;
  if (nx) {   // a break is coming: he gears down for it (a crisp one barely has to) and plants
    const a = Math.atan2(nx[1] - py, nx[0] - px) - Math.atan2(py - r.y, px - r.x), turn = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    if (d < 2 + turn && turn > 0.4) eff = clamp(1 - (turn / 1.57) * (0.7 - 0.5 * q.sharp), 0.3, 1);
    if (d < 0.55 + 0.35 * turn) { q.i++; r.cutAt = t; if (turn > 0.6) { w.act('plant', { id: r.id, foot: py < nx[1] ? 1 : -1, dur: 0.3 - 0.14 * q.sharp }); r.vx *= 0.45 + 0.48 * q.sharp; r.vy *= 0.45 + 0.48 * q.sharp; } }
    if (q.i === q.pts.length - 1 && !q.last) { q.last = t; }
  } else {
    q.ripe ||= d < Math.max(1.6, r.top * 0.34) || r.x > 15 || t > 2.8;   // a deep one goes up while he's still running under it
    if (d < 0.5) q.done = true;
  }
  if (q.last && t > q.last + 0.12) q.ripe = true;   // out of his last break: he's ready for the ball
  steer(r, px, py, eff * (r.hot && t < r.hot ? 1.03 : 1), false);
}

// The route's over and he hasn't got the ball: sit down in the hole, keep running, or come back when the quarterback is on the move.
function after(r, w, q) {
  const qb = w.O.QB, mv = w.scramble || w.t > 4;
  if (mv) {   // the scramble drill: find grass on the side he's going
    if (!r.aim || w.t > r.next) { r.next = w.t + 0.5; let best = null, bs = -1e9;
      for (const [ax, ay] of [[0, 5], [0, -5], [-5, 2], [-5, -2], [5, 1], [5, -1], [0, 0]]) { const x = clamp(r.x + ax, 1, w.toGoal + 8), y = clamp(r.y + ay, -25, 25), open = Math.min(...w.dee.map((d) => Math.hypot(d.x - x, d.y - y))), s = Math.min(open, 7) - Math.abs(y - qb.y) * 0.05; if (s > bs) { bs = s; best = [x, y]; } }
      r.aim = best; }
    steer(r, r.aim[0], r.aim[1], 0.85); return;
  }
  if (q.settle) { steer(r, r.x - 0.5, r.y - Math.sign(r.y || 1) * 0.3, 0.25); r.doing = 'shuffle'; return; }
  let ux = q.u[0], uy = q.u[1]; if (Math.abs(r.y) > 22.5 && uy * r.y > 0) { ux = 1; uy = 0; }
  if (r.x > w.toGoal + 6.5) { steer(r, r.x, r.y - Math.sign(r.y) * 4, 0.8); return; }
  steer(r, r.x + ux * 5, r.y + uy * 5, 0.95);
}

// Where he'll be in `sec` seconds if he keeps running his route (this is what a quarterback throws to).
export function ahead(r, sec) {
  const q = r.route; let left = sec, x = r.x, y = r.y, sp = Math.hypot(r.vx, r.vy); const v = Math.max(sp, Math.min(r.top * 0.92, sp + 3.2 * sec));
  if (!q || r.aim) return [x + r.vx * sec, y + r.vy * sec];
  if (!q.done) for (let i = q.i; i < q.pts.length && left > 0; i++) {
    const [px, py] = q.pts[i], d = Math.hypot(px - x, py - y), s = d / Math.max(2.5, v); if (s >= left) { const k = left / s; return [x + (px - x) * k, y + (py - y) * k]; }
    left -= s; x = px; y = py; if (i < q.pts.length - 1) left -= 0.13 * (1.2 - q.sharp);
  }
  if (left <= 0) return [x, y];
  if (q.settle) return [x - 0.4 * left, y];
  let ux = q.u[0], uy = q.u[1]; if (Math.abs(y) > 22.5 && uy * y > 0) { ux = 1; uy = 0; }
  return [x + ux * v * 0.92 * left, y + uy * v * 0.92 * left];
}
