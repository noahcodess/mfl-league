// The broadcast angle's camera operator: high up on the side, wide enough to see from one sideline to the other the whole play. He pans with the ball and leaves room on the side the
// offense is going, eases in a little for the finish, and only really goes in for what the original angle goes in for (a replay, a flag, a kick reaching the posts, a celebration).
import { camTarget } from './broadcastCam.js';
import { MID_Y, YD, WIDE, yardX } from './fieldLayout.js';

const WIDE_ZOOM = 0.64, CLOSE = 0.82, MID = WIDE.mid - 20;   // both sidelines in the picture, with the far bench on top
// The same shot as the original angle picked, on the flatter field. body: people are still full height, so look a little higher than the spot on the grass.
export const toWide = (c, close = CLOSE, body = 6) => ({ ...c, wide: true, y: WIDE.mid + (c.y - MID_Y) * WIDE.q - body, zoom: c.zoom * close });

export function wideTarget(S, cur, o) {
  const c = camTarget(S, cur, o), b = cur.ball, party = o.phase === 'live' && (cur.party || (cur.hot && cur.t >= cur.hot.at)), kick = [cur.postCam, cur.postCall].some((p) => p && cur.t >= p.from && cur.t < p.to), tip = cur.tipAt && cur.t < cur.tipAt + 1.9;
  if (o.phase !== 'live' || party || kick || tip) return toWide(c, party ? 0.72 : tip ? 0.8 : CLOSE);
  const snapped = o.t > S.T0, dir = S.dir || 1, room = S.lines ? (snapped ? 3 : 6) * dir : 0, f = b.flight, h = b.holder;
  const x = b.x + room + (f ? (f.x1 - b.x) * 0.4 : (h?.vx || 0) * 0.35), end = o.t > (cur.tEnd ?? 99) - 0.3 ? 1.07 : 1, open = o.first && o.t < S.T0 ? 0.95 : 1;
  return { x: yardX(x), y: MID + (b.y * YD * WIDE.q) * 0.1, zoom: WIDE_ZOOM * end * open, wide: true, k: 0.055 };
}
