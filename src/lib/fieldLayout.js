// The game world in pixels, shared by the field, the stands, the sidelines, the camera and the players: 12 pixels to a yard. The world is the whole stadium floor: the stands, the
// padded wall, the sideline with the benches, the white border and the field. There are two pictures of it, one for each camera angle: FIELD looks straight down the way the game always
// has, WIDE is the TV angle from up high on the side, where the field looks flatter (q) but everybody standing on it is still full height.
export const YD = 12;
export const FX0 = 196;                       // the back of the left end zone
export const FW = 120 * YD, FH = 640;         // 100 yards + two 10-yard end zones, 53 1/3 yards wide
export const FX1 = FX0 + FW, WORLD_W = FX1 + FX0;
export const BORDER = 20, ROW = 15, SEAT = 9;   // the white border, a row of seats, one seat
export const FAR_ROWS = 10, NEAR_ROWS = 6, SIDE_COLS = 8, WALL_H = 22;
export const WALL_LEFT = SIDE_COLS * 12 + 4, WALL_RIGHT = WORLD_W - WALL_LEFT - 8;
const DECK = 20;                              // the shadow under the upper deck, behind the last row

export function makeLayout(q) {
  const wallTop = DECK + FAR_ROWS * ROW, floorTop = wallTop + WALL_H, top = floorTop + Math.round(124 * q), h = Math.round(FH * q), bottom = top + h, floorBottom = bottom + Math.round(104 * q);
  return { q, wallTop, floorTop, top, h, mid: top + h / 2, bottom, floorBottom, H: floorBottom + 10 + NEAR_ROWS * ROW + 6 };
}
export const FIELD = makeLayout(1), WIDE = makeLayout(0.56);
export const FY0 = FIELD.top, FY1 = FIELD.bottom, MID_Y = FIELD.mid, WORLD_H = FIELD.H;
export const VIEW_W = 640, VIEW_H = 360;      // what the game camera shows
export const HASH_TOP = FY0 + Math.round(FH * 0.442), HASH_BOTTOM = FY1 - Math.round(FH * 0.442);

// World x of a yard line: 0 is the left goal line, 50 is midfield, 100 is the right goal line.
export const yardX = (yd) => FX0 + (10 + yd) * YD;

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
// A crisp rectangle painter for a canvas context.
export const brush = (ctx) => (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
