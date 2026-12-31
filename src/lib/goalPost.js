// The goal posts. They stand up off the field the classic 2D way: height goes up the screen and leans back away from the field a little. sceneDraw draws them in among the players, piece by
// piece, so nobody ever looks like he's standing on one, and a good kick goes in front of the far upright and behind the near one.
import { FX0, FX1, FH, YD, FIELD } from './fieldLayout.js';

const POST = '#f2d23c', INKC = '#2a2410', LEAN = 0.34, BAR = 30, UP = 70;   // BAR, UP: the crossbar's height and how far the uprights go above it
export const HALF_WIDE = 37;                                                 // middle of the post to an upright, in world pixels
export const postX = (side) => (side < 0 ? FX0 - 1 : FX1 - 2);

function painter(r) {
  const line = (x0, y0, x1, y1, w, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let k = 0; k <= n; k++) r(x0 + ((x1 - x0) * k) / n - w / 2, y0 + ((y1 - y0) * k) / n - w / 2, w, w, c); };
  return { line };
}
// Its shadow on the grass is part of the field picture. L: which picture (fieldLayout). standing: paint the whole post too (a stadium with nobody on the field).
export function paintGoalPost(r, side, L = FIELD, standing = false) {
  const out = side < 0 ? -1 : 1, x = postX(side), Y = L.mid, wide = HALF_WIDE * L.q, { line } = painter(r), dark = 'rgba(0,0,0,0.22)';
  line(x, Y, x + out * (BAR + UP) * 0.9, Y + 6, 3, dark); line(x + out * BAR * 0.9, Y - wide + 6, x + out * BAR * 0.9, Y + wide + 6, 3, dark);
  if (standing) for (const p of parts(r, out, (h, lat) => [x + out * h * LEAN, Y + lat * YD * L.q - h], 1)) p.draw();
}
// The post in three pieces, each as far back as it really stands (yards across the field), so a man behind it is behind it and a man in front is in front: the far upright with its half
// of the crossbar, the padded base with the gooseneck, and the near upright with the other half. at(h, lat): where a point h pixels up is on the picture. z: one world pixel.
function parts(r, out, at, z) {
  const R = z === 1 ? r : (x, y, w, h, c) => r(x, y, Math.max(1, w), Math.max(1, h), c), step = (a, b, w, c) => { const n = Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / z); for (let k = 0; k <= n; k++) R(a[0] + ((b[0] - a[0]) * k) / n - (w * z) / 2, a[1] + ((b[1] - a[1]) * k) / n - (w * z) / 2, w * z, w * z, c); };
  const beam = (a, b, w, c) => { step(a, b, w + 2, INKC); step(a, b, w, c); step([a[0] - z, a[1]], [b[0] - z, b[1]], 1, '#fff3a0'); }, wide = HALF_WIDE / YD;
  const half = (s) => () => { const f = at(BAR, s * wide), t = at(BAR + UP, s * wide); beam(f, t, 4, POST); R(t[0] - 3 * z, t[1] - 6 * z, 6 * z, 5 * z, '#e2433b'); R(t[0] - 3 * z, t[1] - 6 * z, 6 * z, z, '#ff8a80'); beam(at(BAR, 0), f, 5, POST); };
  const base = () => { const [x, y] = at(0, 0); R(x - 4 * z, y - 4 * z, 8 * z, 8 * z, '#2b2f36'); R(x - 3 * z, y - 3 * z, 6 * z, 6 * z, '#3d434c'); beam(at(4, 0), at(BAR, 0), 5, '#d8b62c'); };
  return [{ depth: -wide, draw: half(-1) }, { depth: 0, draw: base }, { depth: wide, draw: half(1) }];
}
// Everything standing on the field itself, for sceneDraw to draw in among the players: both goal posts and the pylons on our side.
export function standing(ctx, v) {
  const r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); }, z = v.px, out = [];
  for (const side of [-1, 1]) { const x = postX(side), X = v.x(x, 0); if (X > -90 * z && X < v.cw + 90 * z) out.push(...parts(r, side, (h, lat) => [v.x(x + side * h * LEAN, lat), v.sy(lat) - h * z], z)); }
  for (const yd of [-10, 0, 100, 110]) { const lat = FH / YD / 2, x = v.sx(yd, lat), y = v.sy(lat); if (x > -20 * z && x < v.cw + 20 * z) out.push({ depth: lat, draw: () => { r(x - 2 * z, y - 6 * z, 5 * z, 7 * z, '#ff7a1a'); r(x - 2 * z, y - 6 * z, 2 * z, 7 * z, '#ffb066'); } }); }
  return out.sort((a, b) => a.depth - b.depth);
}
// On a kick, the uprights nearer to us than the ball go over it, so a good one passes right between them.
export function uprightsOver(ctx, S, v) {
  if (S.tKick == null || S.t < S.tKick || S.ball.holder) return; const lat = S.ball.y; for (const p of standing(ctx, v)) if (p.depth > lat && Math.abs(p.depth) < 5 && p.depth !== 0) p.draw();
}
