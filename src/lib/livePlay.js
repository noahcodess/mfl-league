// Runs one snap on the live field from start to finish. Everybody lines up, the ball is snapped, and it goes until somebody
// is tackled, scores, steps out, or the ball hits the ground. The watched game and Quick Sim both use this, so they can't
// disagree. Hands back the world with its result (w.out) and its film (play.film).
import { World, steer } from './liveWorld.js';
import { lineUp } from './fieldSpots.js';
import { setRush, setRunBlocks, downfield, bestHole } from './liveTrench.js';
import { setRoutes } from './liveRoutes.js';
import { setCover, presses } from './liveCover.js';
import { setQb } from './liveQb.js';
import { setBackfield } from './liveBackfield.js';
import { flight, picked } from './liveThrow.js';
import { tipped } from './liveBat.js';
import { squeeze } from './liveBounds.js';
import { take, pursue } from './liveCarry.js';
import { contact } from './liveTackle.js';
import { scramble, fumbleFilm } from './liveFumble.js';
import { val, clamp } from './simCore.js';
import { snapDelay } from './liveSnap.js';

const MAX = 16;   // seconds: a safety net, never a real play
function build(G, play, call, def, under) {
  const pressed = {}, probe = { G, jobs: null, r: (b, k, f) => val(G, b, k, f) }, room = 110 - G.s.ballOn;
  probe.jobs = lineUp(call, def, { room }).jobs; for (const k of ['CB1', 'CB2']) if (probe.jobs[k].man && presses(probe, k, G.D[k])) pressed[k] = true;
  const w = new World(G, play, lineUp(call, def, { under, room, press: pressed })); w.press = pressed;
  w.take = (b, aim) => take(w, b, aim); w.pursue = (d) => pursue(w, d);
  w.ball.holder = w.O.QB; return w;
}
function go(w) {
  while (!w.over && w.t < (w.fum ? MAX + 12 : MAX)) { w.step(); if (w.over) break; if (w.phase === 'loose' || w.phase === 'pile') scramble(w); else if (w.phase === 'air') flight(w); else if (w.phase === 'tip') tipped(w, picked); else if (w.phase === 'pocket') { if (w.runners) squeeze(w, w.runners, w.dee); pocket(w); } else if (w.carrier) contact(w); }
  if (!w.over) { w.spot = w.carrier ? w.carrier.x : w.fum ? w.fum.spot : w.O.QB.x; w.finish('down', { by: null }); }
  if (!w.G.opts?.noFilm) { w.play.film = w.film(); w.play.film.scored = w.fum ? !!w.fum.td : w.out.why === 'td'; w.play.film.fum = fumbleFilm(w); }
  return w;
}
// A free rusher close enough to the quarterback goes for him.
function pocket(w) {
  const q = w.O.QB; if (w.t < 0.6) return;
  if (w.running) { if (w.carrier) contact(w); return; }
  if (q.hold) { w.carrier = q; contact(w); if (w.phase === 'pocket') w.carrier = null; return; }   // somebody has him
  w.carrier = q; q.ran = 0; for (const d of w.dee) if (d.free && !w.over) { d.tie = null; const g = Math.hypot(d.x - q.x, d.y - q.y); if (g < 1.75) { contact(w); break; } } if (w.phase === 'pocket') w.carrier = null;
}

export function livePass(G, play, call, def) {
  const { R } = G, md = call.mods || {}, w = build(G, play, call, def, false); w.passing = true;
  const blitz = ['LB1', 'LB2', 'SS', 'CB2'].some((k) => w.jobs[k].rush), wanted = (call.read || []).slice(0, 2).includes('RB') || call.screen;
  w.rbBlocks = !!md.maxProtect || (!wanted && (blitz ? R.chance(0.85) : call.pa ? R.chance(0.5) : R.chance(0.16)));
  setRoutes(w); setRush(w); setCover(w, w.press); setQb(w); setBackfield(w); const late = snapDelay(w), q = w.O.QB, drop = q.brain;
  if (late) { q.first += late; q.brain = (b) => { if (w.t < late) steer(b, b.x0 - 0.4, b.y0 + 0.5, 0.25, true); else { q.brain = drop; drop(b, w); } }; }   // he has to go get it first
  return go(w);
}

// Where each run is meant to hit: yards across from the center, on the side it's called to.
export function liveRun(G, play, call, def, { who = 'RB', side = 1, sneak = false } = {}) {
  const { R } = G, md = call.mods || {}, outside = call.sub === 'outside', w = build(G, play, call, def, sneak), { O, D } = w, c = O[who], qb = O.QB, short = G.s.toGo <= 2 ? md.short || 0 : 0;
  const box = def.box || 0, lean = (md.yds || 0) * 0.55 + short * 0.4 - box * 0.55 + (def.blitz ? (md.vsRush || 0) * 0.5 - 0.1 : 0) - (who === 'QB' && def.robber ? 0.35 : 0) - (outside ? 0.5 : 0.38), hole = side * (sneak ? 0.5 : outside ? 6.2 + R.r() ** 1.5 * 6.5 : 0.6 + R.r() * 2.4);
  if (sneak) c.top *= 0.62;   // pushing a pile, not running
  w.running = true; setRunBlocks(w, hole, lean);
  // linebackers and the safety read it: good ones diagnose it right away, misdirection freezes them
  for (const k of ['LB1', 'LB2', 'SS', 'CB1', 'CB2', 'DE1']) {
    const d = D[k]; if (k === 'DE1') continue; const rec = w.r(d, 'play_rec', 55), wait = clamp(0.92 - (rec - 50) / 150 + (/^LB/.test(k) ? (md.fool || 0) * 0.3 : (md.fool || 0) * 0.08) + (k === 'SS' ? 0.3 - box * 0.3 : /^CB/.test(k) ? 0.5 : 0) + R.gauss(0, 0.09), 0.3, 1.8); d.bite = 0;
    d.brain = (b) => {
      if (w.t < wait) { b.doing = 'shuffle'; steer(b, b.x0 - 0.5, b.y0 + Math.sin(w.t * 5) * 0.2, 0.3, true); return; }
      if (w.carrier && w.carrier.x > (k === 'SS' ? 1 : -0.4)) { pursue(w, b); return; }
      const tgt = w.carrier || c; steer(b, k === 'SS' ? 8.5 - box * 6 : /^CB/.test(k) ? b.x0 - 1 : 3.2, clamp(tgt.y + (hole - tgt.y) * 0.65, b.y - 6, b.y + 6), k === 'SS' ? 0.55 : /^CB/.test(k) ? 0.4 : 0.85);
    };
  }
  O.TE.brain = (b) => downfieldEarly(w, b, D.LB2.y0 * side > -1 ? D.LB2 : D.LB1); for (const [r, cb] of [['WR1', 'CB1'], ['WR2', 'CB2']]) if (O[r] !== c) O[r].brain = (b) => downfieldEarly(w, b, D[cb]);
  handoff(w, c, qb, { sneak, outside, side, hole, wide: who.startsWith('WR'), late: sneak ? 0 : snapDelay(w) });
  return go(w);
}
const downfieldEarly = (w, b, d) => { if (w.carrier) downfield(w, b, d); else steer(b, d.x - 0.8, d.y, 0.85); };

function handoff(w, c, qb, { sneak, outside, side, hole, wide, late }) {
  const deep = c.x0 < -5.4, mesh = late + (c === qb ? 0.35 : wide ? 0.5 : deep ? 0.72 : 0.55), my = side * (outside ? 1.5 : 0.7), mx = deep ? -4.3 : -4.1; let done = false;
  if (wide) { c.x = c.x0 = -3.4; c.y = c.y0 = -side * 4.6; c.vy = side * c.top * 0.7; w.act('motion', { id: c.id }); }   // already at full speed in motion
  if (c !== qb) { c.brain = (b) => steer(b, wide ? -3.6 : mx + 0.6, wide ? side * 3 : my, wide ? 1 : 0.88); qb.brain = (b) => steer(b, -4.2, my * 0.35, 0.55, true); } else qb.brain = (b) => { if (sneak) { b.doing = 'drive'; steer(b, 3, side * 0.4, 0.75); } else steer(b, b.x0 - 0.4, side * 0.5, 0.5); };
  w.after = () => {
    if (done || w.t < mesh) return; done = true;
    if (c !== qb) { w.act('handoff', { id: c.id, qb: qb.id }); qb.brain = (b) => steer(b, b.x - 1, -side * 5, 0.5); } else if (!sneak) { w.O.RB.brain = (b) => steer(b, 2, -side * 4, 0.8); w.act('fake', { id: w.O.RB.id }); }
    c.patient = !sneak && !outside; w.take(c, sneak ? [0.8, side * 0.4] : [0.4, outside ? hole : bestHole(w, c, hole)]);
  };
}
