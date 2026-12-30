// The Home screen's camera. It keeps the ball in the exact middle of the picture, whatever shape the screen is, from the snap to the celebration: on the ground, in the air and near
// the edges of the stadium, where it moves in closer instead of letting the ball slide off to the side.
import { yardX, MID_Y, YD, VIEW_W, VIEW_H, WORLD_W, WORLD_H } from './fieldLayout.js';

const QUICK = 9, ZOOM = 2.6;   // how fast it catches up when the ball suddenly changes direction, and how fast it zooms (both per second)

// frame: { w, h } the picture's real size on the page (the 16:9 view is cropped to fill it, so a phone only sees the middle of it).
export function homeCam() {
  let cam = null, was = null;
  return (cur, frame, dt) => {
    const b = cur.ball, k = Math.max((frame.w || VIEW_W) / VIEW_W, (frame.h || VIEW_H) / VIEW_H), see = { w: (frame.w || VIEW_W) / k, h: (frame.h || VIEW_H) / k };   // how much of the view you can really see
    const qb = cur.t < cur.T0 && cur.t > cur.T0 - 0.45 && cur.actors.find((a) => a.qb), u = qb ? ((cur.t - cur.T0 + 0.45) / 0.45) ** 2 * 0.5 : 0;   // the snap is instant, so he starts leaning toward the quarterback just before it
    const x = yardX(b.x + (qb ? (qb.x - b.x) * u : 0)), y = MID_Y + (b.y + (qb ? (qb.y - b.y) * u : 0) - (b.holder ? 0.9 : b.h)) * YD, party = cur.party;
    const reach = Math.max(see.w / 2 / Math.max(60, Math.min(x, WORLD_W - x)), see.h / 2 / Math.max(60, Math.min(y, WORLD_H - y)));   // any wider and the edge of the stadium would show
    const base = Math.max(0.7, Math.min(1.35, see.w / (28 * YD))) * (party ? 1.45 : b.flight && b.h > 3 ? 0.86 : 1), zoom = Math.max(base, Math.min(2.3, reach));
    if (!cam) { cam = { x, y, zoom }; was = { x, y }; return { ...cam, cut: true, free: true }; }
    const step = Math.max(0.001, dt), vx = (x - was.x) / step, vy = (y - was.y) / step, near = 1 - Math.exp(-QUICK * step), lead = Math.hypot(vx, vy) < 45 * YD ? 1 / QUICK : 0; was = { x, y };
    cam.x += (x + vx * lead - cam.x) * near; cam.y += (y + vy * lead - cam.y) * near; cam.zoom += (zoom - cam.zoom) * (1 - Math.exp(-ZOOM * step)); cam.zoom = Math.max(cam.zoom, Math.min(2.3, reach));
    return { ...cam, cut: true, free: true };
  };
}
