// The loading animation: the MFL logo's football, always half of one, made of lines. First a line runs around the edge of the empty half (down both sides, meeting at the
// tip), then the ball's own lines glide down after it, hugging the shape of the ball the whole way, until the bottom half is full. Then back up. When the loading is done
// every pixel leaves its own way. Drawn on a canvas at CELL screen pixels to one pixel of the ball, in between pixels too, so nothing ever jumps.
import { ball, laces, BALL_W, BALL_H } from './logoBall.js';

export const HALF = 1.3, BURST = 0.62;   // seconds for one trip (top to bottom), and for the pixels to fly off
const THICK = 2, LINES = BALL_H / THICK, FULL = BALL_H * 2;   // each line is 2 rows of the ball
const AROUND = 0.62, LEAVE = 0.2, SPREAD = 0.26, LEN = 0.72;   // the line around the edge, when the first line of the ball goes, how far apart the first and last go, how long each takes
const CREAM = '#f4ece0', LEATHER = '#561500', clamp = (v) => Math.max(0, Math.min(1, v));
const glide = (p) => { const u = clamp(p); return u * u * u * (u * (6 * u - 15) + 10); }, out = (p) => 1 - (1 - p) ** 2.4;
const rnd = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

// Every row of the ball as runs of one color: [x, width, color].
const runs = (list) => { const rows = Array.from({ length: BALL_H }, () => []); for (const q of list) { const r = rows[q.y], l = r[r.length - 1]; if (l && l[2] === q.c && l[0] + l[1] === q.x) l[1] += 1; else r.push([q.x, 1, q.c]); } return rows; };
const SKIN = runs(ball), LACE = runs(laces), EDGE = SKIN.map((r) => r[0][0]);   // EDGE: how far in the ball starts on each row
const edgeAt = (y) => { const v = (k) => EDGE[Math.max(0, Math.min(BALL_H - 1, Math.round(k < BALL_H ? k : FULL - 1 - k)))]; return (v(y - 3) + v(y - 1.5) + v(y) + v(y + 1.5) + v(y + 3)) / 5; };   // the same at any height of the whole ball, with the corners rounded off
const flat = (row) => SKIN[row].length === 1;   // the cream rows at the tip and along the seam

// Where line i (0 the tip, last the one at the seam) is at time t: { y (its top, 0 to 96), e (0 at the top, 1 at the bottom), go (how much it's moving, 0 to 1) }.
function lineAt(i, t, early = 0) {
  const n = Math.floor(t / HALF), p = glide((t - n * HALF - LEAVE + early - (1 - i / (LINES - 1)) * SPREAD) / LEN), e = n % 2 ? 1 - p : p, y0 = i * THICK;
  return { y: y0 + (FULL - THICK - 2 * y0) * e, e, go: clamp(4 * p * (1 - p) * 1.7) };
}

// The line around the edge of the half that's about to fill: from the seam, down both sides, to the tip.
const SIDE = [[0, 48], [0, 82], [1.5, 85], [5, 86], [6.5, 88], [8, 91], [12, 92], [13.5, 94.5], [17, 95.4], [38, 95.4]];
const LONG = SIDE.reduce((s, p, k) => (k ? s + Math.hypot(p[0] - SIDE[k - 1][0], p[1] - SIDE[k - 1][1]) : 0), 0);
function around(ctx, t, X, Y, cell) {
  const n = Math.floor(t / HALF), u = t - n * HALF, head = glide(u / AROUND) * LONG, tail = glide((u - 0.34) / 0.8) * LONG; if (head <= 0 || tail >= LONG - 0.5) return;
  ctx.strokeStyle = CREAM; ctx.lineWidth = 2 * cell; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const flip of [false, true]) {
    let at = 0; ctx.beginPath(); let on = false;
    for (let k = 1; k < SIDE.length; k++) {
      const [ax, ay] = SIDE[k - 1], [bx, by] = SIDE[k], d = Math.hypot(bx - ax, by - ay), a = Math.max(tail, at), b = Math.min(head, at + d);
      if (b > a) { const pt = (s) => { const v = (s - at) / d, x = ax + (bx - ax) * v + 1, y = ay + (by - ay) * v; return [X(flip ? BALL_W - x : x), Y(n % 2 ? FULL - y : y)]; }; if (!on) { ctx.moveTo(...pt(a)); on = true; } ctx.lineTo(...pt(b)); }
      at += d;
    }
    ctx.stroke();
  }
}

// Where each pixel goes when it's over: in clumps, the leather out to the sides, the laces up and to the sides.
const PIX = [...ball, ...laces.map((q) => ({ ...q, lace: true }))].map((q) => {
  const n = Math.floor(q.x / 4) * 31 + Math.floor(q.y / 4) * 57 + (q.lace ? 999 : 0), side = (q.x + 0.5) / BALL_W - 0.5 || 0.1, r = rnd(n), s = rnd(n + 7), d = 34 + r * 60;
  const a = q.lace ? (r < 0.5 ? -Math.PI / 2 + (s - 0.5) * 0.9 : (side < 0 ? Math.PI : 0) + (s - 0.5) * 0.7) : Math.atan2((s - 0.5) * 1.3, Math.sign(side) * (0.7 + Math.abs(side)));
  return { ...q, dx: Math.cos(a) * d, dy: Math.sin(a) * d, wait: r * 0.14 };
});
function burst(ctx, t, gone, X, Y, cell) {
  const at = Array.from({ length: LINES }, (_, i) => lineAt(i, t)), col = new Map();
  for (const q of PIX) {
    const p = clamp((gone - q.wait) / (BURST - 0.14)), e = out(p), a = Math.ceil((1 - p * p) * 10); if (a <= 0) continue;
    const L = at[Math.floor(q.y / THICK)], y = L.y + (L.e > 0.5 ? THICK - 1 - (q.y % THICK) : q.y % THICK), key = `${q.c}${a}`; if (!col.has(key)) col.set(key, { c: q.c, a: a / 10, list: [] });
    col.get(key).list.push(X(q.x + q.dx * e), Y(y + q.dy * e));
  }
  for (const { c, a, list } of col.values()) { ctx.fillStyle = c; ctx.globalAlpha = a; for (let i = 0; i < list.length; i += 2) ctx.fillRect(list[i], list[i + 1], cell, cell); }
}

// draw(ctx, t, gone, cell): t seconds since it started, gone: null while loading, then seconds since it finished. The ball sits in the middle of the canvas.
export function drawLoader(ctx, t, gone, cell) {
  const { width: W, height: H } = ctx.canvas, x0 = Math.round(W / 2 - (BALL_W * cell) / 2), y0 = Math.round(H / 2 - BALL_H * cell), X = (x) => x0 + x * cell, Y = (y) => y0 + y * cell;
  const box = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X(x), Y(y), w * cell, h * cell); };
  ctx.clearRect(0, 0, W, H); ctx.globalAlpha = 1;
  if (gone != null) { burst(ctx, t, gone, X, Y, cell); ctx.globalAlpha = 1; return; }
  around(ctx, t, X, Y, cell);
  const own = (rows, i, L, a) => { ctx.globalAlpha = a; for (let k = 0; k < THICK; k++) for (const [x, w, c] of rows[i * THICK + k]) box(x, L.y + (L.e > 0.5 ? THICK - 1 - k : k), w, 1, c); ctx.globalAlpha = 1; };
  for (let i = 0; i < LINES; i++) {   // the ball: a line that's moving is as wide as the ball is where it is right now, and gets its own pixels back as it settles
    const L = lineAt(i, t), rest = 1 - L.go;
    if (L.go > 0.01) { const x = edgeAt(L.y + THICK / 2), w = BALL_W - 2 * x, h = THICK - 0.5 * L.go; box(x, L.y, w, h, CREAM); if (!flat(i * THICK) || L.go > 0.6) box(x + 6, L.y, w - 12, h, LEATHER); }
    if (rest > 0.01) own(SKIN, i, L, rest);
  }
  for (let i = 0; i < LINES; i++) if (LACE[i * THICK].length || LACE[i * THICK + 1].length) own(LACE, i, lineAt(i, t, 0.12), 1);   // the laces lead the way
}

// The top half standing still, as a picture for the page to show before any code has loaded (vite.config).
export const stillBall = () => `<svg viewBox="0 0 ${BALL_W} ${FULL}" shape-rendering="crispEdges">${[SKIN, LACE].map((rows) => rows.map((r, y) => r.map(([x, w, c]) => `<path fill="${c}" d="M${x} ${y}h${w}v1h-${w}z"/>`).join('')).join('')).join('')}</svg>`;
