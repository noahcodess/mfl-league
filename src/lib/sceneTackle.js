// How a play ends on the broadcast, from how it really ended: who had his arms around him, from where, how hard and who helped (the falls
// themselves are in sceneFalls). Also missed tackles (the move that beat him, a trip, a man run over), stepping out, scoring and the scramble for a loose ball.
import { B, clamp, dist } from './sceneCore.js';
import { holdPose, coast } from './sceneFilm.js';
import { scoreTD } from './sceneScore.js';
import { lerpTo, fallKind, takeDown } from './sceneFalls.js';
import { landDive, skid, wasDive } from './sceneDive.js';
import { startJuke, JUKE_LONG } from './jukePoses.js';

const MOVE = { shake: 'stutter', 'stiff arm': 'stiff', truck: 'truck', spin: 'spin', shed: 'shed' };

// A tackle that didn't happen: the runner's move and the man left grabbing air.
const HOLD = { spin: 0.32, truck: 0.42, hurdle: 0.46, deadleg: 0.2, jumpcut: 0.22, rockstep: 0.2 };
export function stageMiss(x, c) {
  const { by } = c, r = by[x.id], d = by[x.d], back = r && (r.p.pos || r.p.position) === 'RB', alt = x.move === 'juke' && !x.done ? Math.round(x.t * 20) % (back ? 7 : 6) : 0, how = (x.feet ?? 0.5) > 0.78 ? 'joystick' : x.feet > 0.38 ? (alt === 5 ? 'hopcut' : 'dart') : 'jab';
  const move = x.move !== 'juke' ? MOVE[x.move] : alt === 1 ? 'deadleg' : alt === 2 && !x.dive ? 'hurdle' : alt === 6 ? 'jumpcut' : how;
  if (r && move && !x.done) c.on(x, (s) => { const juke = JUKE_LONG[move]; holdPose(s, r, juke ? startJuke(r, move, -x.side, s.t) : move, juke || HOLD[move] || 0.34); if (move === 'truck') s.hit = { t: s.t, amp: 1.8 }; if (move === 'hurdle') r.hop = { t0: s.t, dur: 0.46, h: 0.7 }; }, move === 'shed' ? 0 : JUKE_LONG[move] ? 0.08 : 0.13);
  if (d && x.move !== 'shed') c.on(x, (s) => holdPose(s, d, x.move === 'trip' ? 'spear' : x.dive || alt === 2 ? 'layout' : x.move === 'truck' ? 'square' : 'tackle', x.move === 'truck' ? 0.12 : 0.3), 0.12);
}

export function stageEnd(c) {
  const { S, F, dir, by } = c, { play } = S, tE = S.tEnd, tk = F.acts.find((x) => x.kind === 'tackle'), fum = F.acts.find((x) => x.kind === 'fumble'), r = play.result, kick = !!F.why, back = kick || r.turnover === 'int' || (r.td && play.ended === 'defTd'), run = back ? -dir : dir;
  const d = tk && by[tk.d], a = tk && by[tk.id], kind = tk && (wasDive(tk) ? tk.how : fallKind(tk, S));
  if (fum) S.tEnd = tE + 0.9;   // the scramble for it is part of the play
  if (tk && !(r.td && !tk.fwd)) {
    S.tackler = d; S.tackleKind = kind; if (tk.sack) S.tSack = tE;
    if (tk.how === 'dive' || tk.how === 'hit' || tk.how === 'air' || !tk.how) S.when(tE - 0.15, (s) => holdPose(s, d, fum && tk.how !== 'dive' ? 'swat' : tk.how === 'dive' ? 'spear' : 'square', 0.4));
    if (F.acts.some((x) => x.kind === 'reach') || play.events.some((e) => e.type === 'reach' && e.by === tk.id)) S.when(tE - 0.24, (s) => holdPose(s, a, 'stretch', 0.6));
  }
  S.when(tE, (s) => {
    for (const p of s.actors) { if (p.laid) p.laidX = p.vx; if (!p.down) coast(p); else p.roll = null; }
    for (const p of s.actors) if (p.laid && !p.down) skid(s, p, Math.sign(p.laidX ?? run) || run, 1.4);   // he left his feet for the ball: down he comes, with it or without it
    const h = s.ball.holder, plane = run > 0 ? 100 : 0, scored = r.td || play.film.scored;
    if (scored && h && !fum) { scoreTD(s, h, plane, run, play.events.some((e) => e.type === 'reach' && e.for === 'goal') || !!h.dove || !!h.laid); return; }
    if (tk && a) { s.star = { a: d, at: s.t + 0.25 }; if (wasDive(tk)) landDive(s, a, d, tk, run); else takeDown(s, a, d, kind, tk, run, by); if (fum) looseBall(s, a, fum, by, run); else near(s, a, tk.men.map((id) => by[id])); return; }
    if (h && F.acts.some((x) => x.kind === 'slide')) { lerpTo(h, h.x + run * 2.3, h.y, 0.62); s.knock(h, s.upIn?.[h.id] ?? 1.6, { slide: true, dur: 0.4, face: run }); for (const p of s.actors) if (p.side !== h.side && !p.down && dist(p.x, p.y, h.x, h.y) < 4) p.brain = B.to(p.x, p.y + (p.y >= h.y ? 1.8 : -1.8), 4); near(s, h, []); return; }   // feet first: the men closing on him pull up
    if (h?.dove || h?.laid) { skid(s, h, run); near(s, h, []); return; }   // he dove and nobody laid a hand on him
    if ((r.oob || F.why === 'oob') && h) {   // out of bounds: he runs it out, or gets shoved
      const sd = h.y > 0 ? 1 : -1, close = s.actors.filter((p) => p.side !== h.side && !p.down).sort((m, n) => dist(m.x, m.y, h.x, h.y) - dist(n.x, n.y, h.x, h.y))[0]; h.brain = B.to(h.x + run * 2.6, sd * 28.8, 5);
      if ((r.forced || F.forced) && close && dist(close.x, close.y, h.x, h.y) < 3) { holdPose(s, close, 'block', 0.4); holdPose(s, h, 'stumble', 0.7); s.star = { a: close, at: s.t + 0.3 }; close.brain = B.to(h.x + run, sd * 27.4, 4); } return;
    }
    if (F.why === 'fair') { h.brain = B.idle(); near(s, h, []); return; }   // his ball right there, nobody touches him
    if (F.why === 'dead') { const c1 = s.actors.filter((p) => p.side === play.off && p.key !== 'K' && !p.down).sort((m, n) => dist(m.x, m.y, s.ball.x, s.ball.y) - dist(n.x, n.y, s.ball.x, s.ball.y))[0]; if (play.kind === 'punt' && c1 && dist(c1.x, c1.y, s.ball.x, s.ball.y) < 9 && Math.abs(s.ball.y) < 26) c1.brain = B.meet(s.ball.x, s.ball.y, s.t + 0.5, c1.max * 0.8, (p, z) => { holdPose(z, p, 'scoop', 0.35); z.when(z.t + 0.25, (y) => y.give(p)); }); return; }   // downed, or let go
    if (h && !h.down) { s.setPose(h, 'kneel', 1.5); h.brain = B.idle(); }   // a touchback, or nobody touched him
  });
}

// Everyone close drifts over; the rest ease up where they are.
function near(s, a, men) { for (const p of s.actors) if (p !== a && !men.includes(p) && !p.down && dist(p.x, p.y, a.x, a.y) < 13) { const v = Math.hypot(p.vx, p.vy); s.when(s.t + 0.25 + s.rand() * 0.4, () => { if (!p.down && !p.cel && !p.hurt) { p.pose = null; p.brain = B.gather(s, a.x, a.y, s.afterPlay ? 3.8 : 2.4 + Math.min(2, v * 0.2)); } }); } }

function looseBall(s, a, f, by, run) {   // it squirts out toward where it was really recovered
  const [x, y] = s.at(f.x, f.y), rec = by[f.by]; s.loose((x - a.x) * 1.5 + run * 0.6, (y - a.y) * 1.5, 4);
  for (const p of s.actors) if (!p.down && p !== rec && dist(p.x, p.y, x, y) < 9) { p.roll = null; p.pose = null; p.brain = B.meet(x + (s.rand() - 0.5) * 2.4, y + (s.rand() - 0.5) * 2, s.t + 1.1, p.max * 0.9); }
  if (rec) s.when(s.t + 0.42, () => { rec.down = false; rec.roll = null; rec.pose = null; rec.brain = B.meet(s.ball.x, s.ball.y, s.t + 0.6, rec.max, (p, z) => { holdPose(z, p, 'scoop', 0.2); z.knock(p, z.upIn?.[p.id] ?? 1.8, { dur: 0.24 }); z.give(p); }); });
}
