// Everything built around the field that never moves, for one picture of it (L: fieldLayout's FIELD or WIDE): the turf and track, the padded wall with its LED board, both bench areas, the
// yard markers, the goal posts, and the stands with their aisles, tunnels and railings. The people are drawn over it: fans (fanLife), players and coaches (sidelineCast).
// style 'spruce' builds the wall, seats and benches out of spruce wood (the Foxes).
import { shade, brightness } from './pixels.js';
import { drawPixelText, textLength } from './pixelFont.js';
import { paintGoalPost } from './goalPost.js';
import { YD, FX0, FX1, WORLD_W, BORDER, ROW, FAR_ROWS, NEAR_ROWS, SIDE_COLS, WALL_H, WALL_LEFT, WALL_RIGHT, FIELD, yardX, rng, brush } from './fieldLayout.js';
import { aisle, portal } from './crowdSeats.js';
import { BENCHES, BENCH_LONG, FAR_BENCH } from './benchPlan.js';

const TURF = '#2a6730', WOOD = '#6e4b2e';
export const pick = (on, ...cs) => [...cs, '#f2f5ee', '#16171a'].find((c) => c && Math.abs(brightness(c) - brightness(on)) > 0.33);

// The flat part: painted once looking straight down, then the field goes on it (fieldDraw). The broadcast angle uses the same picture, flattened.
export function paintGround(ctx, team) {
  const r = brush(ctx), L = FIELD, rand = rng(31), line = '#dfe6dc', mat = shade(team.color, 0.34);
  r(0, 0, WORLD_W, L.H, '#23262d'); r(WALL_LEFT, L.floorTop, WALL_RIGHT + 8 - WALL_LEFT, L.floorBottom - L.floorTop, TURF);
  for (let i = 0; i < 4200; i++) r(WALL_LEFT + rand() * (WALL_RIGHT - WALL_LEFT), L.floorTop + rand() * (L.floorBottom - L.floorTop), 2, 1, rand() > 0.5 ? '#2f7135' : '#255c2b');
  const track = '#4a4d55'; r(WALL_LEFT, L.floorTop, WALL_RIGHT + 8 - WALL_LEFT, 13, track); r(WALL_LEFT, L.floorBottom - 9, WALL_RIGHT + 8 - WALL_LEFT, 9, track);   // the walkway along the wall
  for (let x = WALL_LEFT; x < WALL_RIGHT; x += 26) { r(x, L.floorTop, 1, 13, '#3c3f46'); r(x, L.floorBottom - 9, 1, 9, '#3c3f46'); } r(WALL_LEFT, L.floorTop + 12, WALL_RIGHT + 8 - WALL_LEFT, 1, '#666a73');
  for (const side of [-1, 1]) {   // both team areas: a mat under the benches, the box they have to stay in, and the dashed coaches' line 6 feet behind the border
    const edge = side < 0 ? L.top - BORDER : L.bottom + BORDER, at = (d, h) => (side < 0 ? edge - d - h : edge + d), deep = side < 0 ? 84 : 70;
    r(yardX(26), at(46, deep - 46), 48 * YD, deep - 46, mat); r(yardX(26), at(46, 1), 48 * YD, 1, shade(mat, 1.6));
    for (let x = yardX(24); x < yardX(76); x += 12) r(x, at(14, 2), 7, 2, line);
    [yardX(24), yardX(76) - 2].forEach((x) => r(x, at(14, deep - 14), 2, deep - 14, line));
  }
}

function planks(r, x, y, w, h, base) { r(x, y, w, h, base); for (let yy = y; yy < y + h; yy += 5) r(x, yy, w, 1, shade(base, 0.7)); for (let xx = x + 17; xx < x + w; xx += 34) r(xx, y, 1, h, shade(base, 0.7)); }
// The wall people sit behind: an LED board on top and cushions below, one pad after another.
function farWall(r, team, L, wood) {
  const y = L.wallTop, nick = (team.nickname || team.name.split(' ').pop()).toUpperCase(), ink = pick(team.color, team.accent), pad = wood ? shade(WOOD, 0.85) : team.color, words = [nick, 'MFL', nick, 'DEFENSE', nick, 'MFL', nick, 'MAKE SOME NOISE'];
  if (wood) planks(r, 0, y, WORLD_W, WALL_H, shade(WOOD, 0.7)); else r(0, y, WORLD_W, WALL_H, '#14161b');
  let i = 0; for (let x = WALL_LEFT + 8; x < WALL_RIGHT; x += 118, i++) {
    const w = Math.min(117, WALL_RIGHT - x), word = words[i % words.length], mine = word === nick; r(x, y + 1, w, 9, mine ? shade(team.color, 0.6) : '#07080a'); r(x, y + 1, w, 1, mine ? shade(team.color, 1.1) : '#23262d');
    if (textLength(word) <= w - 6) drawPixelText((a, b, c, d) => r(a, b, c, d, mine ? pick(shade(team.color, 0.6), team.accent) : '#f7d774'), word, x + (w - textLength(word)) / 2, y + 2);
  }
  for (let x = WALL_LEFT + 8, n = 0; x < WALL_RIGHT; x += 17, n++) { const w = Math.min(16, WALL_RIGHT - x); r(x, y + 11, w, 11, shade(pad, 0.94)); r(x, y + 11, w, 1, shade(pad, 1.35)); r(x, y + 12, 1, 9, shade(pad, 1.18)); r(x + w - 2, y + 12, 2, 10, shade(pad, 0.72)); r(x, y + 20, w, 2, shade(pad, 0.6)); r(x + w, y + 11, 1, 11, '#0c0d10'); if (n % 9 === 4 && w > 12) { r(x + 4, y + 14, 8, 4, ink); r(x + 6, y + 13, 4, 6, ink); } }
  r(0, y, WORLD_W, 1, wood ? shade(WOOD, 1.4) : '#aab0ba');
}
function nearAndSides(r, team, L, wood) {   // the near wall and the ones behind the end zones: we see the tops of the pads
  const cap = wood ? shade(WOOD, 0.8) : '#3a3e47', y = L.floorBottom, pad = wood ? shade(WOOD, 0.95) : team.color;
  r(0, y, WORLD_W, 10, cap); r(0, y, WORLD_W, 4, shade(pad, 0.8)); for (let x = 5; x < WORLD_W; x += 17) r(x, y, 1, 4, shade(pad, 0.5)); r(0, y + 4, WORLD_W, 1, wood ? shade(WOOD, 1.3) : '#8d939e'); r(0, y + 9, WORLD_W, 1, '#1a1c22');
  for (const [x, inner] of [[WALL_LEFT, 5], [WALL_RIGHT, 0]]) { r(x, L.wallTop, 8, y - L.wallTop + 4, cap); r(x + inner, L.floorTop - 11, 3, y - L.floorTop + 13, shade(pad, 0.85)); for (let yy = L.floorTop; yy < y; yy += Math.max(9, Math.round(17 * L.q))) r(x + inner, yy, 3, 1, shade(pad, 0.5)); }
}
// The empty stands: rows of seats, stairs with yellow edges, the tunnels people come out of, and a railing along the front.
function stands(r, team, L, wood) {
  const seat = wood ? shade(WOOD, 1.15) : shade(team.color, 0.55), step = wood ? shade(WOOD, 0.5) : '#2b2e36', deck = wood ? shade(WOOD, 0.35) : '#15171c', stair = wood ? shade(WOOD, 0.8) : '#565a64';
  r(0, 0, WORLD_W, L.wallTop, step); r(0, 0, WORLD_W, 20, deck); r(0, 18, WORLD_W, 2, '#0b0c0f'); r(0, L.floorBottom + 10, WORLD_W, L.H - L.floorBottom - 10, step);
  for (let i = 0; i < FAR_ROWS; i++) {
    const y = L.wallTop - ROW * (i + 1), dim = 1 - i * 0.035, c = shade(seat, dim); r(0, y + 13, WORLD_W, 2, shade(step, 0.6));
    for (let n = 0; n * 9 + 2 < WORLD_W; n++) { const x = n * 9 + 2; if (aisle(n)) { r(x - 2, y, 9, 15, shade(stair, dim)); r(x - 2, y + 7, 9, 1, shade(stair, dim * 1.25)); r(x - 2, y + 14, 9, 1, '#d8b83a'); continue; } if (portal(n, i)) continue; r(x, y + 4, 7, 9, c); r(x, y + 4, 7, 1, shade(c, 1.45)); r(x + 6, y + 5, 1, 8, shade(c, 0.7)); r(x, y + 9, 7, 1, shade(c, 0.8)); }
  }
  for (let n = 0; n * 9 < WORLD_W; n++) if (portal(n, 4) && !portal(n - 1, 4)) { let w = 0; while (portal(n + w, 4)) w++; const x = n * 9 + 1, y = L.wallTop - ROW * 6; r(x - 1, y - 1, w * 9 + 1, 32, '#6b7079'); r(x + 1, y + 2, w * 9 - 3, 29, '#08090b'); r(x + 1, y + 2, w * 9 - 3, 3, '#2a2116'); r(x + 3, y + 14, w * 9 - 7, 17, '#121318'); }   // a tunnel
  for (let x = 0; x < WORLD_W; x += 24) r(x, L.wallTop - 9, 1, 9, '#c9ced6'); r(0, L.wallTop - 9, WORLD_W, 1, '#e4e7ec'); r(0, L.wallTop - 5, WORLD_W, 1, '#8b919c');
  for (let i = 0; i < NEAR_ROWS; i++) { const y = L.floorBottom + 10 + ROW * i, c = shade(seat, 0.82); r(0, y, WORLD_W, 1, shade(step, 0.6)); for (let n = 0; n * 9 + 2 < WORLD_W; n++) { const x = n * 9 + 2; if (aisle(n)) { r(x - 2, y, 9, 15, stair); r(x - 2, y, 9, 1, '#d8b83a'); r(x - 2, y + 7, 9, 1, shade(stair, 1.25)); continue; } r(x, y + 6, 7, 8, c); r(x, y + 6, 7, 1, shade(c, 1.4)); r(x + 2, y + 9, 3, 2, shade(c, 0.75)); } }
  for (let c = 0; c < SIDE_COLS; c++) for (let y = L.wallTop + 10, n = 0; y < L.floorBottom - 8; y += 13, n++) { const st = n % 14 === 13, x = c * 12 + 3; for (const X of [x, WORLD_W - x - 8]) { if (st) { r(X - 2, y, 12, 13, stair); r(X - 2, y + 12, 12, 1, '#d8b83a'); } else { r(X, y + 4, 8, 8, shade(seat, 0.9)); r(X, y + 4, 8, 1, shade(seat, 1.3)); } } }
}

// A bench: front true, facing us (the far sideline). The near ones are drawn over the players sitting on them (sidelineCast), so all we see is the back.
export function bench(r, x, y, w, team, wood, front) {
  const c = wood ? WOOD : front ? '#c9ccd2' : team.color, hi = shade(c, 1.35), lo = shade(c, 0.6);
  if (front) { r(x, y + 1, w, 4, 'rgba(0,0,0,0.32)'); r(x, y - 15, w, 7, wood ? WOOD : team.color); r(x, y - 15, w, 1, wood ? shade(WOOD, 1.3) : shade(team.color, 1.35)); r(x, y - 7, w, 4, c); r(x, y - 7, w, 1, hi); for (let i = 3; i < w; i += 22) r(x + i, y - 3, 3, 4, lo); return; }
  r(x, y + 1, w, 3, 'rgba(0,0,0,0.32)'); r(x, y - 13, w, 10, c); r(x, y - 13, w, 1, hi); r(x, y - 4, w, 1, lo); for (let i = 3; i < w; i += 22) { r(x + i, y - 12, 1, 8, lo); r(x + i, y - 3, 3, 4, '#2b2e36'); }
}
function gear(r, L, side) {   // what's lying around a sideline: water coolers on a table, trunks, a blower, cones, and the kicker's net
  const y = (d) => (side < 0 ? L.top - BORDER * L.q - d * L.q : L.bottom + BORDER * L.q + d * L.q), back = side < 0 ? 72 : 66;
  for (const yd of [27.6, 49.4, 71]) { const x = yardX(yd), Y = y(back); r(x - 1, Y + 1, 18, 3, 'rgba(0,0,0,0.3)'); r(x, Y - 7, 16, 2, '#dfe3e8'); r(x + 1, Y - 5, 2, 6, '#8b919c'); r(x + 13, Y - 5, 2, 6, '#8b919c'); for (const d of [1, 9]) { r(x + d, Y - 15, 6, 8, '#e8761c'); r(x + d, Y - 16, 6, 2, '#f4f4f0'); r(x + d + 2, Y - 9, 1, 1, '#f4f4f0'); } }
  for (const yd of [25.4, 73.6]) { const x = yardX(yd), Y = y(back - 6); r(x - 6, Y, 14, 3, 'rgba(0,0,0,0.3)'); r(x - 6, Y - 9, 14, 10, '#2b2e36'); r(x - 6, Y - 9, 14, 1, '#646a76'); r(x - 6, Y - 5, 14, 1, '#15171c'); r(x - 1, Y - 6, 3, 3, '#c9ced6'); }
  const X = yardX(79), N = y(30), W = 26, H = 34; r(X, N, W, 3, 'rgba(0,0,0,0.3)'); for (const x of [X, X + W - 2]) r(x, N - H, 2, H + 1, '#8a929c'); r(X, N - H, W, 2, '#e8ecef'); for (let i = 4; i < W - 2; i += 4) r(X + i, N - H + 2, 1, H - 6, 'rgba(240,246,248,0.55)'); for (let i = 6; i < H - 4; i += 4) r(X + 2, N - H + i, W - 4, 1, 'rgba(240,246,248,0.55)');   // where the kicker warms up
}
const markers = (r, L) => { for (let yd = 0; yd <= 100; yd += 10) for (const y of [L.top - (BORDER + 5) * L.q, L.bottom + (BORDER + 9) * L.q]) { const x = yardX(yd); r(x - 4, y, 8, 2, 'rgba(0,0,0,0.3)'); r(x - 3, y - 8, 7, 8, '#ff7a1a'); r(x - 3, y - 8, 7, 1, '#ffb066'); r(x - 1, y - 6, 3, 4, '#f7f7f2'); } };

// Everything that stands up. ctx already has the ground and the field for this picture.
export function paintStadium(ctx, team, style, L, empty = false) {   // empty: nobody's playing on it, so the posts are part of the picture
  const r = brush(ctx), wood = style === 'spruce';
  stands(r, team, L, wood); farWall(r, team, L, wood); nearAndSides(r, team, L, wood); markers(r, L); gear(r, L, -1); gear(r, L, 1);
  BENCHES.forEach((b) => bench(r, yardX(b.at - BENCH_LONG / 2), L.mid + FAR_BENCH * YD * L.q, BENCH_LONG * YD, team, wood, true));
  [yardX(0), yardX(100), FX0, FX1].forEach((x) => (empty ? [L.top, L.bottom] : [L.top]).forEach((y) => { r(x - 2, y - 6, 5, 7, '#ff7a1a'); r(x - 2, y - 6, 2, 7, '#ffb066'); }));   // pylons
  paintGoalPost(r, -1, L, empty); paintGoalPost(r, 1, L, empty);
}
