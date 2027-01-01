// Pass coverage, live. In man a defender mirrors his receiver, but only as fast as he can react: at every cut he's a beat
// behind (how long depends on his coverage against the receiver's routes), and that beat is the separation you see.
// Zone is in liveZone. Once the ball is up
// everyone near it goes and gets it. Nobody ever stands and watches.
import { clamp } from './simCore.js';
import { DT, steer, gap } from './liveWorld.js';
import { jam, onHim, tempted } from './liveJam.js';
import { setZone } from './liveZone.js';

export function setCover(w, press = {}) {
  const { G, R, O, D, jobs, def, call } = w, md = call.mods || {}, zone = def.cov === 'zone';
  // what the design is worth: rubs and man-beaters slow a man defender's reaction, zone-beaters stretch a zone
  const feel = (md.sep || 0) + (zone ? md.beatsZone || 0 : (md.rub || 0) + (md.beatsMan || 0)) + (def.blitz ? (md.beatsBlitz || 0) * 0.6 : 0);
  for (const [k, d] of Object.entries(D)) {
    const j = jobs[k]; if (!j || j.rush) continue;
    const rec = w.r(d, 'play_rec', 55), bite = call.pa ? Math.max(0, 0.95 - rec / 130 + R.gauss(0, 0.12)) * (w.r(O.QB, 'play_action', 55) / 69) ** 2.4 + (md.pa || 0) * 0.3 : 0;
    d.job = j; d.bite = /^LB|^SS/.test(k) ? bite : bite * 0.25;
    const eye = w.r(d, 'zone_cover', 50) * 0.5 + rec * 0.5; d.read = clamp(0.28 - (eye - 50) / 120, 0.13, 0.45);   // how fast he reacts to a throw
    if (j.man) {
      const r = O[j.man]; if (!w.runners.includes(r)) { d.job = { zone: [6, r.y0 * 0.4], free: true }; setZone(w, d, eye, 0); continue; }   // his man stayed in to block: he helps in the middle
      const cov = w.r(d, 'man_cover', 50) * 0.7 + w.r(d, 'agility', rec) * 0.3, rt = w.r(r, 'route_running', 55) * 0.85 + w.r(r, 'agility', 60) * 0.15;
      d.man = r; d.lag = clamp(0.195 + (rt - cov) / 66 + feel * 0.065 + R.gauss(0, 0.05), 0.05, 0.6); d.lev = d.key.startsWith('CB') ? -Math.sign(r.y0 || 1) * (R.chance(0.65) ? 1 : -1) : Math.sign(-r.y0 || 1);
      d.soft = press[k] ? 0 : clamp((r.top - d.top) * 1.5 + (def.shade === j.man ? 0.5 * (def.wary || 0) : 0), 0, 2.6);   // he knows who's faster than him: he gives ground and turns to run sooner
      if (press[k]) jam(w, r, d);
      d.brain = manUp;
    } else { if (j.star) d.job = { ...j, on: def.shade || (G.O.star === 'WR2' ? 'WR2' : 'WR1'), lean: 9 }; else if (j.free && def.shade) d.job = { ...j, on: def.shade, lean: 8 * (def.wary || 0) }; setZone(w, d, eye, zone ? feel : 0); }   // the safety cheats toward the man they're worried about
  }
}
export const presses = (w, k, cb) => w.jobs?.[k]?.man && w.G.R.chance(clamp((w.r(cb, 'press', 50) - 56) / 60, 0.04, 0.45));

const past = (r, lag) => { const h = r.hist, n = h.length / 4; if (!n) return [r.x, r.y, r.vx, r.vy]; const i = Math.max(0, n - 1 - Math.round(lag / DT)) * 4; return [h[i], h[i + 1], h[i + 2], h[i + 3]]; };

// Man coverage: he sees his receiver a beat late, guesses where he's going, and runs with him.
function manUp(d, w) {
  const r = d.man, t = w.t;
  if (t < d.bite) { d.doing = 'shuffle'; steer(d, d.x - 0.6, d.y, 0.4); return; }
  if (onHim(d, w) || tempted(w, d, r)) return;
  const lag = d.lag + (d.pressed === 'beat' && t < 1.6 ? 0.16 : 0), [x, y, vx, vy] = past(r, lag), cush = d.x - r.x, help = w.jobs.SS?.free && !w.D.SS.job?.man;
  const guess = 0.75, px = x + vx * lag * guess, py = y + vy * lag * guess;
  if (r.x < 0.5 && r.key === 'RB') { d.doing = 'shuffle'; steer(d, 2.2, py + clamp(vy * 0.35, -2, 2), 0.9, true); return; }   // the back hasn't come out yet: mirror him, don't chase him into the pocket
  const near = 2.4 + (d.soft || 0); if (cush > near && r.route?.i === 0 && !d.turned) {   // backing up in front of him, square, giving his cushion away slowly
    d.doing = vx > 1.5 ? 'backpedal' : 'shuffle'; steer(d, d.x + 3, py + d.lev * 0.4, clamp((vx - (cush - near) * 0.5) / d.top, 0.06, 0.72)); return;
  }
  d.turned = true;
  // hip to hip: on top of him with nobody deep behind him, even with him when there's help. If he's beaten he chases for all he's worth
  const over = cush > -0.4 && vx > 3 ? (help ? 0.6 : 1.2) + (d.soft || 0) * 0.5 : 0.15, beat = cush < -1.2 && vx > 5 ? 0.28 : 0.18;
  steer(d, px + over + vx * beat, py + d.lev * 0.6 + vy * beat, 1);
}

// The ball is in the air: every defender who can get there breaks on the spot it's coming down (after a beat to see it).
export function breakOnBall(w, f) {
  for (const d of w.dee) {
    if (d.job == null || d.job.rush) { if (!w.duels?.some((x) => x.d === d && !x.beat) && !w.hurry) d.brain = (a) => steer(a, f.x, f.y, 0.7); continue; }
    const far = gap(d, f), mine = d.man === f.to || d.mate === f.to, seen = w.t + (mine ? d.read * 0.62 + d.lag * 0.35 : d.read), old = d.brain;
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
