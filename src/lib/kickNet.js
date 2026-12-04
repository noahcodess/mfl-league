// The kicking net behind the goal post on field goals and extra points. It's already halfway up when the kicking unit
// breaks the huddle and rises the rest of the way on its own, fully up a half second to a second before the kick. The ball
// flies into it, the mesh bulges, and a while after the play it lowers back down. It isn't shown on purpose: the camera
// only sees it if it happens to be looking. Drawn with lines (net, poles) in the same scale as the players.
import { FX0, FX1, MID_Y } from './fieldLayout.js';
import { INK } from './uniformDraw.js';

const LEAN = 0.34, POLE_DY = 54, POLE_H = 106, NET_LOW = 34, NET_HIGH = 98, HALF = 0.5;
const ease = (k) => { const x = Math.max(0, Math.min(1, k)); return x * x * (3 - 2 * x); };

// After the kick scene is built (needs S.tKick).
export function addNet(S) {
  if (S.tKick == null) return;
  const tUp = Math.max(0.6, S.tKick - 0.5 - (S.play.n % 6) * 0.1);
  S.net = { side: S.dir > 0 ? 1 : -1, tUp, tDown: (S.tEnd ?? S.tKick + 2) + 2.2, hit: null };
}

// How far up the net is right now (0 down, 1 up): halfway when the scene starts, all the way up before the kick.
function upness(n, t) {
  if (t < n.tUp) return HALF + (1 - HALF) * ease(t / n.tUp);
  if (t < n.tDown) return 1;
  return 1 - ease((t - n.tDown) / 2);
}

// Draws it (call before the players, it's behind them). cam: the camera; px: screen pixels per world pixel; sp: per sprite pixel.
export function drawNet(ctx, S, cam, px, sp) {
  const n = S.net; if (!n) return;
  const t = S.t, k = upness(n, t), out = n.side, gx = (out > 0 ? FX1 - 2 : FX0 - 1) + out * 12, cw = ctx.canvas.width, ch = ctx.canvas.height;
  const P = (dy, h) => [((gx + out * h * LEAN) - cam.x) * px + cw / 2, ((MID_Y + dy - h) - cam.y) * px + ch / 2];   // a point dy across and h up
  const line = (a, b, w, c) => { ctx.strokeStyle = c; ctx.lineWidth = Math.max(1, w * px); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  const top = NET_LOW + (NET_HIGH - NET_LOW) * k, bulge = n.hit != null && t > n.hit ? Math.max(0, 1 - (t - n.hit) / 0.8) * Math.sin((t - n.hit) * 14) * 5 : 0;
  ctx.save();
  [-POLE_DY, POLE_DY].forEach((dy) => { line(P(dy, 0), P(dy, POLE_H), 3.2, INK); line(P(dy, 0), P(dy, POLE_H), 2, '#8a929c'); });   // the poles
  if (k > 0.02) {   // the mesh: a grid between the poles from just over the crossbar up to how far it's been raised
    const rows = Math.max(1, Math.round((top - NET_LOW) / 5)), cols = 18;
    ctx.globalAlpha = 0.85;
    for (let r = 0; r <= rows; r++) { const h = NET_LOW + ((top - NET_LOW) * r) / rows; line(P(-POLE_DY, h), P(0, h + bulge), 0.7, '#f2f6f7'); line(P(0, h + bulge), P(POLE_DY, h), 0.7, '#f2f6f7'); }
    for (let c = 0; c <= cols; c++) { const dy = -POLE_DY + (2 * POLE_DY * c) / cols, b = bulge * (1 - Math.abs(dy) / POLE_DY); line(P(dy, NET_LOW), P(dy, top + b), 0.7, '#f2f6f7'); }
    ctx.globalAlpha = 1;
    line(P(-POLE_DY, top), P(POLE_DY, top), 2.2, INK); line(P(-POLE_DY, top), P(POLE_DY, top), 1.4, '#ffffff');                                                    // the top rope
  }
  line(P(-POLE_DY, NET_LOW), P(POLE_DY, NET_LOW), 2, '#d9dfe3');                                                // the bottom edge (bundled up while it's down)
  ctx.restore();
}
