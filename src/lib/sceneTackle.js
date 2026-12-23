// How a play ends on the broadcast, from how it really ended: who hit him, from where, how hard and who helped. Wrapped up
// and driven back, slung down, chopped at the ankles, dragged from behind, ganged up on, blown up; sacks the same way, plus
// the strip. Also missed tackles (the move that beat him), stepping out, scoring and the scramble for a loose ball.
import { B, clamp, dist } from './sceneCore.js';
import { holdPose, coast } from './sceneFilm.js';
import { scoreTD } from './sceneScore.js';

const lerpTo = (a, x, y, dur) => { let t0 = null, x0, y0; a.roll = (s) => { if (t0 == null) { t0 = s.t; x0 = a.x; y0 = a.y; } const u = clamp((s.t - t0) / dur, 0, 1), e = 1 - (1 - u) ** 2; a.x = x0 + (x - x0) * e; a.y = y0 + (y - y0) * e; if (u >= 1) a.roll = null; }; };
const MOVE = { juke: 'juke', shake: 'stutter', 'stiff arm': 'stiff', truck: 'truck', spin: 'spin' };

// A tackle that didn't happen: the runner's move and the man left grabbing air.
export function stageMiss(x, c) {
  const { by } = c, r = by[x.id], d = by[x.d], back = r && (r.p.pos || r.p.position) === 'RB', alt = x.move === 'juke' ? Math.round(x.t * 20) % (back ? 5 : 3) : 0, move = alt === 1 ? 'deadleg' : alt === 2 && !x.dive ? 'hurdle' : alt === 3 ? 'jumpcut' : alt === 4 ? 'rockstep' : MOVE[x.move];
  if (r && move) c.on(x, (s) => { holdPose(s, r, move, move === 'spin' ? 0.4 : move === 'hurdle' ? 0.46 : 0.34); if (move === 'hurdle') r.hop = { t0: s.t, dur: 0.46, h: 0.7 }; }, 0.13);
  if (d) c.on(x, (s) => holdPose(s, d, x.dive || alt === 2 ? 'layout' : x.move === 'truck' ? 'driven' : 'tackle', 0.3), 0.1);
}

function pickEnd(q, S) {   // the kind of tackle, from the hit itself
  if (q.help) return S.rand() < 0.55 ? 'gang' : 'wrap';
  if (q.dive) return S.rand() < 0.6 ? 'ankles' : 'drag';
  if (q.hard && q.front) return 'blowup';
  if (!q.front) return S.rand() < 0.55 ? 'drag' : 'ride';
  return ['wrap', 'sling', 'cut', 'wrap', 'lift'][Math.floor(S.rand() * 5)];
}

export function stageEnd(c) {
  const { S, F, dir, by } = c, { play } = S, tE = S.tEnd, tk = F.acts.find((x) => x.kind === 'tackle'), fum = F.acts.find((x) => x.kind === 'fumble'), r = play.result, kick = !!F.why, back = kick || r.turnover === 'int' || (r.td && play.ended === 'defTd'), run = back ? -dir : dir;
  const d = tk && by[tk.d], a = tk && by[tk.id], kind = tk && pickEnd(tk, S);
  if (fum) S.tEnd = tE + 0.9;   // the scramble for it is part of the play
  if (tk && !(r.td && !tk.fwd)) {
    S.tackler = d; S.tackleKind = kind; if (tk.sack) S.tSack = tE;
    S.when(tE - 0.17, (s) => holdPose(s, d, fum ? 'swat' : { ankles: 'layout', cut: 'layout', blowup: 'tackle', gang: 'wrap', lift: 'wrap', sling: 'wrap', drag: 'wrap', ride: 'wrap', wrap: 'wrap' }[kind], 0.5));
    if (F.acts.some((x) => x.kind === 'reach') || play.events.some((e) => e.type === 'reach' && e.by === tk.id)) S.when(tE - 0.24, (s) => holdPose(s, a, 'stretch', 0.6));
  }
  S.when(tE, (s) => {
    for (const p of s.actors) if (!p.down) coast(p); else p.roll = null;
    const h = s.ball.holder, plane = run > 0 ? 100 : 0, scored = r.td || play.film.scored;
    if (scored && h && !fum) { scoreTD(s, h, plane, run, play.events.some((e) => e.type === 'reach' && e.for === 'goal')); return; }
    if (tk && a) { bringDown(s, a, d, kind, tk, run, fum, by); if (!fum) near(s, a, d); return; }
    if (h && F.acts.some((x) => x.kind === 'slide')) { lerpTo(h, h.x + run * 2.3, h.y, 0.62); s.knock(h, s.upIn?.[h.id] ?? 1.6, { slide: true, dur: 0.4, face: run }); for (const p of s.actors) if (p.side !== h.side && !p.down && dist(p.x, p.y, h.x, h.y) < 4) p.brain = B.to(p.x, p.y + (p.y >= h.y ? 1.8 : -1.8), 4); near(s, h, null); return; }   // feet first: the men closing on him pull up
    if ((r.oob || F.why === 'oob') && h) {   // out of bounds: he runs it out, or gets shoved
      const sd = h.y > 0 ? 1 : -1, close = s.actors.filter((p) => p.side !== h.side && !p.down).sort((m, n) => dist(m.x, m.y, h.x, h.y) - dist(n.x, n.y, h.x, h.y))[0]; h.brain = B.to(h.x + run * 2.6, sd * 28.8, 5);
      if ((r.forced || F.forced) && close && dist(close.x, close.y, h.x, h.y) < 3) { holdPose(s, close, 'block', 0.4); holdPose(s, h, 'stumble', 0.7); s.star = { a: close, at: s.t + 0.3 }; close.brain = B.to(h.x + run, sd * 27.4, 4); } return;
    }
    if (F.why === 'fair') { h.brain = B.idle(); near(s, h, null); return; }   // his ball right there, nobody touches him
    if (F.why === 'dead') { const c1 = s.actors.filter((p) => p.side === play.off && p.key !== 'K' && !p.down).sort((m, n) => dist(m.x, m.y, s.ball.x, s.ball.y) - dist(n.x, n.y, s.ball.x, s.ball.y))[0]; if (play.kind === 'punt' && c1 && dist(c1.x, c1.y, s.ball.x, s.ball.y) < 9 && Math.abs(s.ball.y) < 26) c1.brain = B.meet(s.ball.x, s.ball.y, s.t + 0.5, c1.max * 0.8, (p, z) => { holdPose(z, p, 'scoop', 0.35); z.when(z.t + 0.25, (y) => y.give(p)); }); return; }   // downed, or let go
    if (h && !h.down) { s.setPose(h, 'kneel', 1.5); h.brain = B.idle(); }   // a touchback, or nobody touched him
  });
}

// Everyone close drifts over; the rest ease up where they are.
function near(s, a, d) { for (const p of s.actors) if (p !== a && p !== d && !p.down && dist(p.x, p.y, a.x, a.y) < 13) { const v = Math.hypot(p.vx, p.vy); s.when(s.t + 0.25 + s.rand() * 0.4, () => { if (!p.down && !p.cel && !p.hurt) { p.pose = null; p.brain = B.gather(s, a.x, a.y, s.afterPlay ? 3.8 : 2.4 + Math.min(2, v * 0.2)); } }); } }

function bringDown(s, a, d, kind, tk, run, fum, by) {
  const up = s.upIn?.[a.id] ?? 1.7, fx = a.x + run * (tk.fwd || 0), side = s.rand() < 0.5 ? 1 : -1, land = (o = {}, t = 0.34) => { lerpTo(a, fx, a.y + (o.dy || 0), t); s.knock(a, up, { dur: t, ...o }); }, with_ = (o = {}, t = 0.36, dx = -0.55, dy = 0.3) => { if (!d) return; lerpTo(d, fx + dx * run * (tk.front ? -1 : 1), a.y + dy + (o.dy || 0), t); s.knock(d, 1.45, { dur: t, face: Math.sign(a.x - d.x) || run, ...o }); };
  s.star = { a: d, at: s.t + 0.25 };
  if (kind === 'blowup') { s.hit = { t: s.t, amp: 2.5 }; holdPose(s, a, 'rocked', 0.34); a.hop = { t0: s.t, dur: 0.36, h: 0.35 }; lerpTo(a, a.x - run * 1.1, a.y, 0.36); s.when(s.t + 0.34, (z) => z.knock(a, up, { back: true, dur: 0.14 })); if (d) { lerpTo(d, a.x - run * 0.4, a.y + 0.3, 0.36); s.when(s.t + 0.36, (z) => z.knock(d, 1.2, { dur: 0.16, face: -run })); } }
  else if (kind === 'sling') { holdPose(s, a, 'spin', 0.36); lerpTo(a, fx, a.y + side * 1.3, 0.4); if (d) { d.roll = null; d.brain = B.to(a.x, a.y + side * 0.5, 2.4); } s.when(s.t + 0.36, (z) => { z.knock(a, up, { dur: 0.24 }); if (d) z.knock(d, 1.4, { dur: 0.3 }); }); }
  else if (kind === 'ankles' || kind === 'cut') { if (d) with_({}, 0.14, -1.1, 0.25); holdPose(s, a, kind === 'cut' ? 'flip' : 'stumble', 0.34); lerpTo(a, fx, a.y, 0.4); if (kind === 'cut') a.hop = { t0: s.t, dur: 0.36, h: 0.4 }; s.when(s.t + 0.32, (z) => z.knock(a, up, { dur: 0.22, back: kind === 'cut' })); }
  else if (kind === 'drag') { holdPose(s, a, 'stumble', 0.42); lerpTo(a, fx, a.y, 0.46); if (d) { lerpTo(d, fx - run * 0.8, a.y + 0.2, 0.46); holdPose(s, d, 'wrap', 0.45); } s.when(s.t + 0.42, (z) => { z.knock(a, up, { dur: 0.28 }); if (d) z.knock(d, 1.4, { dur: 0.3 }); }); }
  else if (kind === 'lift') { a.hop = { t0: s.t, dur: 0.44, h: 0.32 }; holdPose(s, a, 'driven', 0.3); if (d) holdPose(s, d, 'drive', 0.3); lerpTo(a, fx - run * 0.5, a.y, 0.42); if (d) lerpTo(d, fx + run * 0.4, a.y + 0.2, 0.42); s.when(s.t + 0.28, (z) => { z.knock(a, up, { back: true, dur: 0.2 }); if (d) z.knock(d, 1.3, { dur: 0.24, face: -run }); }); }
  else if (kind === 'ride') { land({}, 0.4); with_({}, 0.42, 0.35, 0.15); }
  else if (kind === 'gang') { const m = by[tk.help]; s.hit = { t: s.t, amp: 1.1 }; holdPose(s, a, 'driven', 0.2); s.when(s.t + 0.16, (z) => { land({ back: tk.front }, 0.3); with_({}, 0.32); if (m) { m.roll = null; lerpTo(m, fx + 0.4, a.y - 0.45, 0.4); holdPose(z, m, 'wrap', 0.24); z.when(z.t + 0.2, (y) => y.knock(m, 1.5, { dur: 0.26, face: Math.sign(a.x - m.x) || 1 })); } }); }
  else { land({ back: tk.front && (tk.fwd || 0) < 0.35 }); with_(); }
  if (fum) looseBall(s, a, fum, by, run);
}

function looseBall(s, a, f, by, run) {   // it squirts out toward where it was really recovered
  const [x, y] = s.at(f.x, f.y), rec = by[f.by]; s.loose((x - a.x) * 1.5 + run * 0.6, (y - a.y) * 1.5, 4);
  for (const p of s.actors) if (!p.down && p !== rec && dist(p.x, p.y, x, y) < 9) { p.roll = null; p.pose = null; p.brain = B.meet(x + (s.rand() - 0.5) * 2.4, y + (s.rand() - 0.5) * 2, s.t + 1.1, p.max * 0.9); }
  if (rec) s.when(s.t + 0.42, () => { rec.down = false; rec.roll = null; rec.pose = null; rec.brain = B.meet(s.ball.x, s.ball.y, s.t + 0.6, rec.max, (p, z) => { holdPose(z, p, 'scoop', 0.2); z.knock(p, z.upIn?.[p.id] ?? 1.8, { dur: 0.24 }); z.give(p); }); });
}
