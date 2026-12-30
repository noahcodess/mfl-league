// The loading animation: the MFL logo's football, always half of one. It starts as the top half; the laces drop through the seam first, then the leather follows them
// row by row and closes around them, so now it's the bottom half. Then back up. When the loading is done every pixel leaves its own way. Drawn on a canvas CELL px a pixel.
import { ball, laces, BALL_W, BALL_H } from './logoBall.js';

export const HALF = 1.05, BURST = 0.62;   // seconds for one trip (top to bottom), and for the pixels to fly off
const LEN = 0.46, SPREAD = 0.2, LACES_AT = 0, LEATHER_AT = 0.2;   // how long one row takes, how far apart the first and last rows start, and when each part goes
const ease = (p) => (p <= 0 ? 0 : p >= 1 ? 1 : p < 0.5 ? 4 * p * p * p : 1 - ((-2 * p + 2) ** 3) / 2), out = (p) => 1 - (1 - p) ** 2.4;
const all = [...ball.map((q) => ({ ...q, at: LEATHER_AT })), ...laces.map((q) => ({ ...q, at: LACES_AT, lace: true }))];

// Where a row is at time t: its own place in the top half, or mirrored into the bottom half. The rows next to the seam always go first.
const rowAt = (y, at, t) => { const n = Math.floor(t / HALF), p = ease((t - n * HALF - at - (1 - y / BALL_H) * SPREAD) / LEN); return y + (n % 2 ? 1 - p : p) * 2 * (BALL_H - y); };
// Every row's top and height right now: it reaches to the row under it, so the ball stretches as it goes through the seam and never comes apart in lines.
const rows = (at, t) => Array.from({ length: BALL_H }, (_, y) => { const a = rowAt(y, at, t), b = rowAt(y + 1, at, t); return [Math.min(a, b), Math.max(0.34, Math.abs(b - a))]; });
const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// Where each pixel goes when it's over: in clumps, the leather out to the sides, the laces up and to the sides.
const away = all.map((q) => {
  const n = Math.floor(q.x / 4) * 31 + Math.floor(q.y / 4) * 57 + (q.lace ? 999 : 0), side = (q.x + 0.5) / BALL_W - 0.5 || 0.1, r = rnd(n), s = rnd(n + 7);
  const a = q.lace ? (r < 0.5 ? -Math.PI / 2 + (s - 0.5) * 0.9 : (side < 0 ? Math.PI : 0) + (s - 0.5) * 0.7) : Math.atan2((s - 0.5) * 1.3, Math.sign(side) * (0.7 + Math.abs(side)));
  const d = 34 + r * 60; return [Math.cos(a) * d, Math.sin(a) * d, r * 0.14];
});

// draw(ctx, t, gone, cell): t seconds since it started, gone: null while loading, then seconds since it finished. The ball sits in the middle of the canvas.
export function drawLoader(ctx, t, gone, cell) {
  const { width: W, height: H } = ctx.canvas, x0 = W / 2 - (BALL_W * cell) / 2, y0 = H / 2 - BALL_H * cell, col = new Map(), row = [rows(LEATHER_AT, t), rows(LACES_AT, t)];
  ctx.clearRect(0, 0, W, H);
  all.forEach((q, k) => {
    let x = q.x, [y, h] = row[q.lace ? 1 : 0][q.y], a = 10;
    if (gone != null) { const p = Math.max(0, Math.min(1, (gone - away[k][2]) / (BURST - 0.14))), e = out(p); x += away[k][0] * e; y += away[k][1] * e; h = 1; a = Math.ceil((1 - p * p) * 10); if (a <= 0) return; }
    const key = `${q.c}${a}`; if (!col.has(key)) col.set(key, { c: q.c, a: a / 10, list: [] });
    const top = Math.round(y0 + y * cell); col.get(key).list.push(Math.round(x0 + x * cell), top, Math.max(1, Math.round(y0 + (y + h) * cell) - top));
  });
  for (const { c, a, list } of col.values()) { ctx.fillStyle = c; ctx.globalAlpha = a; for (let i = 0; i < list.length; i += 3) ctx.fillRect(list[i], list[i + 1], cell, list[i + 2]); }
  ctx.globalAlpha = 1;
}
