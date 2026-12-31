// The goal posts. The whole post is painted on the field, and on kicks each upright is drawn again over anything that's passing on
// its far side, so a good kick goes in front of the far upright and behind the near one, right between them.
import { FX0, FX1, YD, FIELD } from './fieldLayout.js';

const POST = '#f2d23c', INKC = '#2a2410', LEAN = 0.34, BAR = 30, UP = 70;   // BAR, UP: the crossbar's height and how far the uprights go above it
export const HALF_WIDE = 37;                                                 // middle of the post to an upright, in world pixels
export const postX = (side) => (side < 0 ? FX0 - 1 : FX1 - 2);

function painter(r) {
  const line = (x0, y0, x1, y1, w, c) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))); for (let k = 0; k <= n; k++) r(x0 + ((x1 - x0) * k) / n - w / 2, y0 + ((y1 - y0) * k) / n - w / 2, w, w, c); };
  const beam = (a, b, w, c) => { line(a[0], a[1], b[0], b[1], w + 2, INKC); line(a[0], a[1], b[0], b[1], w, c); line(a[0] - 1, a[1], b[0] - 1, b[1], 1, '#fff3a0'); };   // outlined like the players
  return { line, beam };
}
// One upright from the crossbar up, with the little wind flag on top. a: its foot on the crossbar.
function upright(r, a, out) {
  const { beam } = painter(r), b = [a[0] + out * UP * LEAN, a[1] - UP];
  beam(a, b, 4, POST); r(b[0] - 3, b[1] - 6, 6, 5, '#e2433b'); r(b[0] - 3, b[1] - 6, 6, 1, '#ff8a80');
}

// Standing up off the field the classic 2D way: height goes up the screen and leans back away from the field a little, so you see
// the padded base, the gooseneck, the crossbar across the back of the end zone and both uprights, with their shadow on the grass.
// L: which picture of the field it's on (fieldLayout).
export function paintGoalPost(r, side, L = FIELD) {
  const out = side < 0 ? -1 : 1, x = postX(side), Y = L.mid, wide = HALF_WIDE * L.q, { line, beam } = painter(r), dark = 'rgba(0,0,0,0.22)', bar = [x + out * BAR * LEAN, Y - BAR];
  line(x, Y, x + out * (BAR + UP) * 0.9, Y + 6, 3, dark);                        // shadows on the grass
  line(x + out * BAR * 0.9, Y - wide + 6, x + out * BAR * 0.9, Y + wide + 6, 3, dark);
  r(x - 4, Y - 4, 8, 8, '#2b2f36'); r(x - 3, Y - 3, 6, 6, '#3d434c');           // padded base
  beam([x + out * 4 * LEAN, Y - 4], bar, 5, '#d8b62c');                  // the gooseneck
  const ends = [-wide, wide].map((dy) => [bar[0], bar[1] + dy]);
  ends.forEach((a) => upright(r, a, out)); beam(ends[0], ends[1], 5, POST);
}

const art = {};
function uprightArt(out) {
  if (art[out]) return art[out];
  const c = document.createElement('canvas'); c.width = 44; c.height = 86; const x = c.getContext('2d');
  upright((X, Y, w, h, col) => { x.fillStyle = col; x.fillRect(Math.round(X), Math.round(Y), Math.round(w), Math.round(h)); }, [out > 0 ? 8 : 36, 80], out);
  return (art[out] = c);
}
// Puts the uprights back on top on kicks. First both of them, once the net behind them is drawn (all: true); then, after the ball is
// drawn, just the ones that are nearer to us than the ball.
export function uprightsOver(ctx, S, v, all) {
  if (S.tKick == null || (!all && (S.t < S.tKick || S.ball.holder))) return;
  const out = S.dir > 0 ? 1 : -1, bx = postX(out) + out * BAR * LEAN, img = uprightArt(out), { px } = v;
  for (const dy of [-HALF_WIDE, HALF_WIDE]) {
    if (!all && S.ball.y * YD > dy) continue;
    ctx.drawImage(img, Math.round(v.x(bx, dy / YD) - (out > 0 ? 8 : 36) * px), Math.round(v.sy(dy / YD) - (BAR + 80) * px), Math.round(img.width * px), Math.round(img.height * px));
  }
}
