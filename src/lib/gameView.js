// Where a spot on the field lands on the screen, for either camera angle. Everything drawn over the field (players, the ball, rings, lines, posts, the sidelines) asks this, so it all
// moves together. The original angle looks straight down. The broadcast angle (cam.wide) is from up on the side: the field is flatter and spreads out toward us, so yard lines lean like on
// TV, and players on the near side are a little bigger than the ones across the field.
import { yardX, YD, VIEW_W, FIELD, WIDE } from './fieldLayout.js';

export const LEAN = 0.17;   // how much wider the bottom of the broadcast picture is than the top
export function viewOf(canvas, cam) {
  const cw = canvas.width, ch = canvas.height, px = (cam.zoom * cw) / VIEW_W, L = cam.wide ? WIDE : FIELD, lean = cam.wide ? LEAN : 0;
  const rowK = (Y) => 1 + lean * (Y / ch - 0.5), y = (wy) => (wy - cam.y) * px + ch / 2, latY = (lat) => y(L.mid + lat * YD * L.q);
  return {
    px, sp: px * 0.55, yd: YD, L, cw, ch, wide: !!cam.wide, rowK, y,
    k: (lat) => rowK(latY(lat)),                                                                  // how big somebody standing there is, next to the middle of the picture
    x: (wx, lat) => (wx - cam.x) * px * rowK(latY(lat)) + cw / 2,                                  // a world x at that depth
    sx: (yd, lat = 0) => Math.round((yardX(yd) - cam.x) * px * rowK(latY(lat)) + cw / 2), sy: (lat) => Math.round(latY(lat)),
  };
}

// Copies what the camera sees of the world onto the screen. The original angle is one copy lined up on whole screen pixels. The broadcast angle goes row by row, each a little wider than
// the one above it.
export function blit(ctx, world, cam) {
  const V = viewOf(ctx.canvas, cam), { cw, ch, px } = V;
  ctx.imageSmoothingEnabled = false; ctx.fillStyle = '#0b0c0f'; ctx.fillRect(0, 0, cw, ch);
  if (!cam.wide) { const w = cw / px, h = ch / px; ctx.drawImage(world, Math.round((cam.x - w / 2) * px) / px, Math.round((cam.y - h / 2) * px) / px, w, h, 0, 0, cw, ch); return; }
  const top = Math.round(cam.y * px - ch / 2), step = Math.max(1, Math.round(px)), first = Math.floor(top / step) * step - top;   // each strip is one world row or less, and the strips stick to the world as he tilts
  for (let Y = first; Y < ch; Y += step) { const k = px * V.rowK(Y + step / 2), w = cw / k, wy = (Y + step / 2 + top) / px; if (wy < 0 || wy >= world.height) continue; ctx.drawImage(world, cam.x - w / 2, Math.min(world.height - 0.02, Math.floor(wy) + 0.01), w, 0.98, 0, Y, cw, step); }
}
