// A pass batted at the line, on the broadcast: he goes up for it (one hand, both hands, a chop down through it, or just an arm stuck up), the
// ball smacks off his hand, twists in the air and comes down bouncing, and everybody around it reacts. Straight from the film (liveBat).
import { holdPose } from './sceneFilm.js';
import { fromHand } from './sceneCore.js';

const LEAD = { batjump: 0.27, battwo: 0.27, batswat: 0.25, batreach: 0.2 }, HOP = { batjump: 0.5, battwo: 0.42, batswat: 0.34, batreach: 0.08 };

// c: the film's context (sceneFilm). thr, x: the throw and the bat. Returns when it ended.
export function stageBat(c, thr, x) {
  const { S, F, dir, by } = c, d = by[x.id], qb = c.qb, tB = c.T0 + x.t, tT = c.T0 + thr.t, tip = F.acts.find((a) => a.kind === 'tip'), pick = F.acts.find((a) => a.kind === 'pick'), big = (d?.p.weight || 280) > 300 ? 0.8 : 1;
  S.tBat = tB; const [bx] = S.at(x.x, 0), lead = LEAD[x.style] || 0.25, h = 2.6 + HOP[x.style] * big * 0.85;
  S.when(Math.max(c.T0 + 0.02, tB - lead), (s) => { holdPose(s, d, x.style, lead + 0.5); d.hop = { t0: tB - lead * 0.8, dur: lead * 1.6 + 0.08, h: HOP[x.style] * big }; });
  S.when(tT, (s) => s.throwBall(bx, x.y, h, Math.max(0.06, tB - tT), 0.1, null, { to: d, wobble: !!thr.wob }));
  S.when(tB, (s) => {
    s.pop = { x: bx, y: x.y, h: h + 0.25, t: s.t }; s.hit = { t: s.t, amp: 0.8 }; s.star = { a: d, at: s.t + 0.1 }; s.tipAt = s.t; fromHand(s, d);
    if (tip) { const [tx] = s.at(tip.x, 0); s.throwBall(tx, tip.y, pick ? 0.9 : 0.12, tip.dur, tip.apex, pick ? (z) => { if (z.ball.holder == null) z.ball.wait = true; } : (z) => bounce(z, dir * 1.4, 3.6), { twist: x.how === 'up' ? 1 : 0.7, to: pick ? by[pick.id] : null }); return; }
    if (x.how === 'smother') bounce(s, -dir * 0.7, -2.5); else bounce(s, -dir * (1.4 + s.rand() * 1.6), -9);   // straight into the ground, and back up off it
  });
  if (tip && !pick) for (const a of S.actors) S.when(tB + tip.dur - 0.2, (s) => { const [tx] = s.at(tip.x, 0); if (a !== d && !a.down && a.side === s.play.def && Math.hypot(a.x - tx, a.y - tip.y) < 2.2) holdPose(s, a, 'scoop', 0.45); });   // whoever got close goes down after it
  if (pick) { const who = by[pick.id], tP = c.T0 + pick.t; S.when(tP - 0.26, (s) => holdPose(s, who, 'hands', 0.5)); S.when(tP, (s) => { s.star = { a: who, at: s.t + 0.1 }; }); }
  else S.when(S.filmEnd + 0.35, (s) => { if (qb && !qb.down) s.setPose(qb, 'drop', 1.3); });   // the quarterback can't believe it
}
const bounce = (s, vx, vh) => { s.loose(vx, (s.rand() - 0.5) * 3.4, vh, 0.58); s.ball.twist = 1; };

// The smack: a little burst right where the hand met the ball. v: the drawing helpers (sceneBall).
export function drawPop(ctx, S, v) {
  const p = S.pop, u = p ? (S.t - p.t) / 0.24 : 1; if (u >= 1 || u < 0) return;
  const cx = v.sx(p.x, p.y), cy = v.sy(p.y) - p.h * v.yd * v.px, r = (4 + 11 * u) * v.sp, q = Math.max(1, Math.round((2.4 - 1.6 * u) * v.sp)); ctx.fillStyle = '#fff8e6';
  for (let k = 0; k < 8; k++) { const a = (k * Math.PI) / 4 + 0.2, l = k % 2 ? 0.7 : 1; ctx.fillRect(Math.round(cx + Math.cos(a) * r * l - q / 2), Math.round(cy + Math.sin(a) * r * l - q / 2), q, q); }
}
