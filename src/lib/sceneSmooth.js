// Draws a scene at the exact moment asked for. The scene itself moves in steps of 1/60 of a second, so in a slow replay (or on a faster screen) everybody would hold still for a few
// pictures and then hop. Here each player and the ball is nudged along the way he's going to where he is between two steps, drawn, and put back.
// who: the man a replay is following, who wears the ring the whole way (sceneRing). side: the sidelines (sidelineCast).
import { drawScene } from './sceneDraw.js';

export function drawSmooth(ctx, S, cam, looks, t, who = null, side = null) {
  S.follow = who;
  const d = t - S.t, b = S.ball; if (!(d > 0.0008) || d > 0.034) { drawScene(ctx, S, cam, looks, side); return; }
  const kept = S.actors.map((a) => [a, a.x, a.y]), ball = [b.x, b.y, b.h], t0 = S.t, f = b.flight;
  for (const a of S.actors) if (Math.hypot(a.vx || 0, a.vy || 0) < 15) { a.x += (a.vx || 0) * d; a.y += (a.vy || 0) * d; }
  if (f) { const u = Math.min(1, (t - f.t0) / (f.t1 - f.t0)); b.x = f.x0 + (f.x1 - f.x0) * u; b.y = f.y0 + (f.y1 - f.y0) * u; b.h = f.h0 + (f.h1 - f.h0) * u + f.apex * 4 * u * (1 - u); }
  else if (b.holder) { b.x = b.holder.x; b.y = b.holder.y; }
  S.t = t; drawScene(ctx, S, cam, looks, side); S.t = t0; [b.x, b.y, b.h] = ball; for (const [a, x, y] of kept) { a.x = x; a.y = y; }
}
