// Pass coverage, live. In man a defender mirrors his receiver, but only as fast as he can react: at every cut he's a beat
// behind (how long depends on his coverage against the receiver's routes), and that beat is the separation you see. In
// zone he drops to his spot, picks up whoever comes into it and keeps his eyes on the quarterback. Once the ball is up
// everyone near it goes and gets it. Nobody ever stands and watches.
import { clamp } from './simCore.js';
import { DT, steer, gap } from './liveWorld.js';
import { jam } from './liveRoutes.js';

export function setCover(w, press = {}) {
  const { G, R, O, D, jobs, def, call } = w, md = call.mods || {}, zone = def.cov === 'zone';
  // what the design is worth: rubs and man-beaters slow a man defender's reaction, zone-beaters stretch a zone
  const feel = (md.sep || 0) + (zone ? md.beatsZone || 0 : (md.rub || 0) + (md.beatsMan || 0)) + (def.blitz ? (md.beatsBlitz || 0) * 0.6 : 0);
  for (const [k, d] of Object.entries(D)) {
    const j = jobs[k]; if (!j || j.rush) continue;
    const rec = w.r(d, 'play_rec', 55), bite = call.pa ? Math.max(0, 0.95 - rec / 130 + R.gauss(0, 0.12)) * (0.6 + w.r(O.QB, 'play_action', 55) / 170) + (md.pa || 0) * 0.3 : 0;
    d.job = j; d.bite = /^LB|^SS/.test(k) ? bite : bite * 0.25;
    const eye = w.r(d, 'zone_cover', 50) * 0.5 + rec * 0.5; d.read = clamp(0.28 - (eye - 50) / 120, 0.13, 0.45);   // how fast he reacts to a throw
    if (j.man) {
      const r = O[j.man]; if (!w.runners.includes(r)) { d.job = { zone: [6, r.y0 * 0.4], free: true }; d.brain = zoneMan; continue; }   // his man stayed in to block: he helps in the middle
      const cov = w.r(d, 'man_cover', 50) * 0.7 + w.r(d, 'agility', rec) * 0.3, rt = w.r(r, 'route_running', 55) * 0.75 + w.r(r, 'agility', 60) * 0.25;
      d.man = r; d.lag = clamp(0.16 + (rt - cov) / 88 + feel * 0.075 + R.gauss(0, 0.05), 0.05, 0.6); d.lev = d.key.startsWith('CB') ? -Math.sign(r.y0 || 1) * (R.chance(0.65) ? 1 : -1) : Math.sign(-r.y0 || 1);
      if (press[k]) jam(w, r, d);
      d.brain = manUp;
    } else { d.brain = zoneMan; d.slow = feel * 0.06; }
  }
}
export const presses = (w, k, cb) => w.jobs?.[k]?.man && w.G.R.chance(clamp((w.r(cb, 'press', 50) - 52) / 34, 0.1, 0.7));

const past = (r, lag) => { const h = r.hist, n = h.length / 4; if (!n) return [r.x, r.y, r.vx, r.vy]; const i = Math.max(0, n - 1 - Math.round(lag / DT)) * 4; return [h[i], h[i + 1], h[i + 2], h[i + 3]]; };

// Man coverage: he sees his receiver a beat late, guesses where he's going, and runs with him.
function manUp(d, w) {
  const r = d.man, t = w.t;
  if (t < d.bite) { d.doing = 'shuffle'; steer(d, d.x - 0.6, d.y, 0.4); return; }
  if (r.jam && t < r.jam.until) { d.doing = 'press'; steer(d, r.x + 0.9, r.y, 0.6); return; }
  const lag = d.lag + (d.pressed === 'beat' && t < 1.6 ? 0.16 : 0), [x, y, vx, vy] = past(r, lag), cush = d.x - r.x, help = w.jobs.SS?.free && !w.D.SS.job?.man;
  const guess = 0.75, px = x + vx * lag * guess, py = y + vy * lag * guess;
  if (cush > 3.3 && vx > 1.5 && r.route?.i === 0 && !d.turned) {   // backing up in front of him, square, eating his cushion slowly
    d.doing = 'backpedal'; steer(d, d.x + 3, py - d.lev * 0.4, 0.72); return;
  }
  d.turned = true;
  // hip to hip: on top of him with nobody deep behind him, even with him when there's help. If he's beaten he chases for all he's worth
  const over = cush > -0.4 && vx > 3 ? (help ? 0.35 : 0.8) : 0.15, beat = cush < -1.2 && vx > 5 ? 0.28 : 0.18;
  steer(d, px + over + vx * beat, py + d.lev * 0.6 + vy * beat, 1);
}

// Zone: get to the landmark, find the most dangerous man in the area, and stay between him and the end zone (deep) or him and the ball (underneath).
function zoneMan(d, w) {
  const t = w.t, [zx, zy] = d.job.zone, deep = zx >= 12, x0 = Math.min(zx, w.toGoal + 6);
  if (t < d.bite) { d.doing = 'shuffle'; steer(d, d.x - 1, d.y, deep ? 0.25 : 0.55); return; }
  let best = null, bs = 1e9;
  if (t > 0.55) for (const r of w.runners) {
    const [x, y, vx, vy] = past(r, 0.16 + (d.slow || 0)), fx = x + vx * 0.55, fy = y + vy * 0.55, wide = deep ? (d.job.free ? 15 : 12) : 8, dy = Math.abs(fy - zy);
    if (dy > wide || (deep ? fx < 9 : fx > zx + (d.job.wide ? 20 : 9) || fx < -3)) continue;
    const s = deep ? -fx * 1.5 + dy * 0.9 : dy + Math.abs(fx - zx) * 0.8 + (r.taken && r.taken !== d ? 4 : 0) + (d.job.wide && fx > zx + 5 ? 5 : 0);   // a flat corner sinks with a deep one when nobody else is there
    if (s < bs) { bs = s; best = [fx, fy, x, y, r]; }
  }
  if (!best) {
    const q = w.O.QB, dep = Math.min(x0 + (deep ? Math.max(0, t - 1.2) * 3 : 0), w.toGoal + 6), far = Math.hypot(d.x - dep, d.y - zy);
    d.doing = far > 0.6 ? 'backpedal' : 'shuffle'; steer(d, dep, zy + clamp(q.y * 0.35, -4, 4), deep ? 0.72 : 0.8, true); return;
  }
  const [fx, fy, , , r] = best; if (!deep) r.taken = d;
  if (deep) {   // over the top of him
    const top = Math.max(x0 - 2, fx + (d.job.free ? 4.5 : 2.4)), many = d.job.free ? 0.72 : 0.9; if (d.x > fx + 4 && t < 2.2) d.doing = 'backpedal';
    steer(d, Math.min(top, w.toGoal + 7.5), zy + (fy - zy) * many, d.doing === 'backpedal' ? 0.66 : 0.97);
  } else { d.doing = gap(d, r) < 3 ? 'shuffle' : ''; steer(d, fx - 0.7, fy + (w.O.QB.y - fy) * 0.07, 0.88, true); }
}

// The ball is in the air: every defender who can get there breaks on the spot it's coming down (after a beat to see it).
export function breakOnBall(w, f) {
  for (const d of w.dee) {
    if (d.job == null || d.job.rush) { if (!w.duels?.some((x) => x.d === d && !x.beat) && !w.hurry) d.brain = (a) => steer(a, f.x, f.y, 0.7); continue; }
    const far = gap(d, f), mine = d.man === f.to, seen = w.t + (mine ? d.read * 0.62 + d.lag * 0.35 : d.read), old = d.brain;
    d.brain = (a) => {
      if (w.t < seen) { old(a, w); return; }
      const left = f.t1 - w.t, dd = Math.hypot(f.x - a.x, f.y - a.y);
      if (far > 22 && !mine) { steer(a, f.x + 4, f.y * 0.8, 0.85); return; }
      if (left > 0 && dd < 0.5) { steer(a, f.x, f.y, 0.4, true); return; }
      if (dd / a.top > left + 0.75 && !mine) steer(a, f.x + 2.2, f.y + (a.y - f.y) * 0.15, 1);   // he won't get there: take the angle for the tackle
      else steer(a, f.x + (mine ? 0 : 0.2), f.y, 1);
    };
  }
}
