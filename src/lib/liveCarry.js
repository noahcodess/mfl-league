// Running with the ball, live. The carrier takes the lane that gets him the most (liveLane), makes a move on a man who squares him up (liveJuke), and cuts only as hard as his legs allow. Defenders take real angles at their own speed.
// Blockers go find somebody. How far he gets is wherever they catch him (liveTackle).
import { clamp } from './simCore.js';
import { DT, WIDE, steer, skill, gap } from './liveWorld.js';
import { lane } from './liveLane.js';
import { feint } from './liveJuke.js';
import { edgeSense } from './edgeSense.js';
import { downfield } from './liveTrench.js';

// Gives him the ball and sends everybody after him (or in front of him).
export function take(w, c, aim = null) {
  w.phase = 'run'; w.carrier = c; w.give(c); c.brain = runner; c.aim = aim; c.lane = null; c.next = 0; c.from = c.x; c.gone0 = w.t; c.start = [c.x, c.y]; c.dist = 0;
  c.see = (1 - skill(w.r(c, 'vision', w.r(c, 'run_after_catch', 58)), 48, 88)) * 4.2 + 0.2; c.sharp = w.R.chance(0.25 + 0.75 * skill(w.r(c, 'vision', 58), 48, 85)); c.feel = skill(w.r(c, 'vision', w.r(c, 'run_after_catch', 58)), 42, 84); w.edge = c.off && w.G.s && w.dir > 0 ? edgeSense(w.G) : null;
  if (w.caught === c && c.p.r.run_after_catch != null) { const f = skill(w.r(c, 'run_after_catch'), 50, 92); c.turn *= 0.78 + 0.5 * f; c.brake *= 0.85 + 0.35 * f; c.tau *= 1.12 - 0.26 * f; c.cut = Math.min(1, c.cut * 0.6 + f * 0.55); }   // Run After Catch: how sharp he cuts and how fast he gets going once he has it
  const turned = w.dir < 0;
  if (w.running && !turned) return;   // a handoff: the blocks are already on and every defender is already reading it
  for (const x of w.duels || []) if (x.on && !x.beat && !turned) x.until = w.t + 0.2 + w.R.r() * 0.6;   // the men still locked up come off it a beat later (liveTrench)
  for (const b of w.list) {
    if (b === c) continue; b.aim = null;
    if (!turned && w.duels?.some((x) => (x.d === b || x.o === b) && x.on && !x.beat)) continue;
    if (turned) b.tie = null;
    b.brain = b.off !== c.off ? (d) => w.pursue(d) : (o) => downfield(w, o);
  }
}

export function runner(c, w) {
  const t = w.t, sp = Math.hypot(c.vx, c.vy); c.dist += sp * DT; if (c.dist > 14) c.ran = clamp((c.dist - 14) * 0.0075 * (c.wind ||= 1.3 - w.r(c, 'toughness', 60) / 100), 0, 0.16);
  if (t < c.tripped) { c.doing = 'trip'; steer(c, c.x + w.dir * 4, c.y, 0.5 + 0.35 * (1 - (c.tripped - t) / 0.55)); return; }   // catching himself
  if (c.aim) {   // a run play: hit the hole that was called, unless it closes, then find another
    const [hx, hy] = c.aim, past = (c.x - hx) * w.dir > -0.5, shut = c.sharp && (hx - c.x) < 3.4 && w.dee.some((d) => d.down <= t && !d.tie && Math.abs(d.y - hy) < 1.1 && d.x > c.x && d.x - c.x < 3.4);
    if (past || shut) c.aim = null; else { steer(c, hx, hy, c.patient ? 0.8 : 0.95); return; }
  }
  if (t >= c.next || !c.lane) { c.next = t + 0.08 + c.see * 0.045; const was = c.lane; c.lane = lane(c, w); if (was) footwork(w, c, was, sp); }
  feint(w, c);
  steer(c, c.x + c.lane[0] * 5, c.y + c.lane[1] * 5, 1);
}

// What his feet are doing (only for the picture: the cut itself is steer's): a planted foot, a jump cut in traffic, high knees
// through a pile, or a hand in the face of somebody running alongside.
function footwork(w, c, was, sp) {
  if (w.t < c.cutAt + 0.5 || sp < 3.2 || w.G.opts?.noFilm) return; const turn = Math.abs(Math.atan2(was[0] * c.lane[1] - was[1] * c.lane[0], was[0] * c.lane[0] + was[1] * c.lane[1])), foes = (c.off ? w.dee : w.off).filter((d) => d.down <= w.t && gap(d, c) < 3.6), foot = c.lane[1] > was[1] ? -1 : 1;
  if (turn > 0.55) { c.cutAt = w.t; if (c.cut > 0.45 && foes.some((d) => (d.x - c.x) * w.dir > 0.4)) w.act('juke', { id: c.id, how: turn > 1 ? 'hopcut' : 'jab', go: -foot }); else w.act('plant', { id: c.id, foot, dur: 0.2 - 0.08 * c.cut }); return; }
  const side = foes.find((d) => !d.tie && gap(d, c) < 1.9 && Math.abs(d.x - c.x) < 1.2); if (side && sp > 5) { c.cutAt = w.t + 1; w.pose(c, 'stiffrun', 0.4); return; }
  if (w.list.filter((b) => b !== c && gap(b, c) < 1.5).length > 2) { c.cutAt = w.t; w.pose(c, 'highstep', 0.34); }
}

// Chasing him down: a good pursuer runs to where the runner will be, a poor one runs to where he was. The last man back
// plays it safe and keeps him in front.
export function pursue(w, d) {
  const c = w.carrier; if (!c) return; const t = w.t;
  if (d.off === c.off) return;
  if (d.bite > t && d.x > 1) { d.doing = 'shuffle'; steer(d, d.x - 0.4, d.y + clamp(c.y - d.y, -1, 1) * 0.5, 0.3); return; }
  const g = gap(c, d), iq = d.iq ||= 0.62 + 0.4 * skill(w.r(d, 'pursuit', 58), 40, 92), far = 1.1 + d.iq * 1.9; let s = Math.min(far, g / d.top);   // far: how many seconds ahead he can see it, so he takes a deep enough angle on a man who's faster than him
  for (let i = 0; i < 3; i++) s = Math.min(far, Math.hypot(c.x + c.vx * s * iq - d.x, c.y + c.vy * s * iq - d.y) / d.top);
  let x = c.x + c.vx * s * iq, y = clamp(c.y + c.vy * s * iq, -WIDE, WIDE);
  const ahead = (d.x - c.x) * w.dir, last = ahead > 3 && !w.list.some((o) => o !== d && o.off === d.off && o.down <= t && !o.tie && (o.x - d.x) * w.dir > 0.5);
  if (last && ahead > 4.5) { x = Math.max(x * w.dir, (d.x - 1.5 * w.dir) * w.dir) * w.dir; steer(d, x + (g < 9 ? 1.2 * w.dir : 0), y, g > 12 ? 0.55 : 0.8); return; }   // stays over the top until he can close
  const square = ahead > 0.8 && g < 3.2 && Math.abs(d.y - c.y) < 2.2; if (square) d.doing = 'breakdown';   // he sinks his hips and squares him up
  steer(d, x, y, square ? 0.62 : 1);
}
