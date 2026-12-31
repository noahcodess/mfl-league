// The rings on the grass around the players who matter right now (ringWho), like Madden: each in the color of the jersey he's wearing, the main man's a little thicker, with "F. LAST"
// riding on it (ringNames). They fade in and out. Drawn on the broadcast canvas: the rings under the players, the names on top so nobody hides them.
import { ringWho, crowded } from './ringWho.js';
import { placeNames, drawName } from './ringNames.js';
import { brightness } from './pixels.js';

const STAY = 0.9, SOON = 0.45;   // a ring stays up at least this long. How far ahead a name looks for trouble
const grassy = (hex) => { const n = parseInt(String(hex).slice(1, 7), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return g > r * 1.25 && g > b * 1.25; };   // a green jersey

// v: { sx, sy, px, yd } from sceneDraw. looks: { playerId: look } (for his jersey). Returns what draws the names, after the players.
export function drawRing(ctx, S, v, looks) {
  const R = (S.rings ||= { t: S.t, tags: new Map() }), gone = S.t - R.t, dt = gone > 0 && gone < 0.3 ? gone : 0; R.t = S.t;
  const on = (a) => R.tags.get(a.id)?.want === 1, who = ringWho(S, on);
  for (const g of R.tags.values()) g.want = who.includes(g.a) || (g.want && S.t - g.born < STAY && !g.a.gone && who.length && !crowded(who, g.a)) ? 1 : 0;
  who.forEach((a) => { if (!R.tags.has(a.id) && looks[a.id]) R.tags.set(a.id, { a, k: 0, want: 1, born: S.t, seen: 0 }); });
  const rank = (g) => { const i = who.indexOf(g.a); return i < 0 ? 9 : i; }, tags = [...R.tags.values()].sort((a, b) => rank(a) - rank(b) || a.born - b.born);
  const rx = 1.15 * v.yd * v.px, ry = rx * 0.42, size = Math.max(10, Math.round(5.6 * v.px)), ring = (x, y) => ({ cx: v.sx(x, y), cy: v.sy(y), rx: rx + 2.2 * v.px, ry: ry + 1.6 * v.px });
  for (const g of tags) {
    if (g.a.perch) { R.tags.delete(g.a.id); continue; }   // up in the stands
    g.k = Math.max(0, Math.min(1, g.k + (g.want ? 3 : -3) * dt)); if (!g.want && g.k <= 0) { R.tags.delete(g.a.id); continue; }
    g.thick = (g.thick ?? (rank(g) ? 1.9 : 2.8)) + ((rank(g) ? 1.9 : 2.8) - (g.thick ?? 2.4)) * Math.min(1, dt * 5);
    const { a } = g, sp = Math.hypot(a.vx || 0, a.vy || 0), go = sp < 15 && !a.down ? SOON : 0; g.r = ring(a.x, a.y); g.soon = ring(a.x + (a.vx || 0) * go, a.y + (a.vy || 0) * go); g.size = size;
    const cx = g.r.cx, cy = g.r.cy, col = looks[a.id]?.colors?.jersey || '#ffffff', w = Math.max(2, g.thick * v.px), oval = (m) => { ctx.beginPath(); ctx.ellipse(cx, cy, rx + m, ry + m * 0.5, 0, 0, Math.PI * 2); };
    ctx.save(); ctx.globalAlpha = 0.95 * g.k; ctx.fillStyle = 'rgba(0,0,0,0.18)'; oval(0); ctx.fill();
    ctx.lineWidth = w + Math.max(1.5, 1.1 * v.px); ctx.strokeStyle = brightness(col) > 0.35 && !grassy(col) ? 'rgba(10,14,10,0.45)' : 'rgba(255,255,255,0.72)'; oval(0); ctx.stroke();   // a thin edge, so a dark or a green jersey still shows on the grass
    ctx.lineWidth = w; ctx.strokeStyle = col; oval(0); ctx.stroke(); ctx.restore();
  }
  const up = tags.filter((g) => R.tags.has(g.a.id)); placeNames(ctx, up, dt, ctx.canvas.width, ctx.canvas.height);
  return () => { for (let i = up.length - 1; i >= 0; i--) drawName(ctx, up[i]); };
}
