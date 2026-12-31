// The broadcast angle's camera operator: high up on the side, wide enough to see from one sideline to the other the whole play. He pans with the ball and leaves room on the side the
// offense is going, eases in a little for the finish, and only really goes in for what the original angle goes in for (a replay, a flag, a kick reaching the posts, a celebration).
import { camTarget, nearGoal } from './broadcastCam.js';
import { MID_Y, YD, WIDE, yardX } from './fieldLayout.js';

const WIDE_ZOOM = 0.79, TIGHT = 0.25, CLOSE = 0.82, MID = WIDE.mid - 12;   // both sidelines in the picture, with the far bench on top. TIGHT: how much closer he goes at the goal line
// The same shot as the original angle picked, on the flatter field. body: people are still full height, so look a little higher than the spot on the grass.
export const toWide = (c, close = CLOSE, body = 6) => ({ ...c, wide: true, y: WIDE.mid + (c.y - MID_Y) * WIDE.q - body, zoom: c.zoom * close });

export function wideTarget(S, cur, o) {
  const c = camTarget(S, cur, o), b = cur.ball, party = o.phase === 'live' && (cur.party || (cur.hot && cur.t >= cur.hot.at)), kick = [cur.postCam, cur.postCall].some((p) => p && cur.t >= p.from && cur.t < p.to), tip = cur.tipAt && cur.t < cur.tipAt + 1.9;
  if (o.phase !== 'live' || party || kick || tip) return toWide(c, party ? 0.72 : tip ? 0.8 : CLOSE);
  const snapped = o.t > S.T0, dir = S.dir || 1, tight = nearGoal(S, b), wild = b.track || (cur.tGot && cur.t > cur.tGot && cur.t < Math.max(cur.tEnd, cur.tGot) + 1.6), f = b.flight, h = b.holder, far = f && Math.abs(f.x1 - f.x0) > 18, room = S.lines ? (snapped ? 2.5 : 5) * dir * (1 - tight) : 0;
  const x = b.x + room + (f ? (f.x1 - b.x) * 0.4 : (h?.vx || 0) * 0.35), end = o.t > (cur.tEnd ?? 99) - 0.3 ? 1.07 : 1, open = o.first && o.t < S.T0 ? 0.9 : 1;
  const zoom = (WIDE_ZOOM + TIGHT * tight) * (far ? 0.93 : 1) * end * open * (wild ? Math.max(1, 1.42 - tight * 0.3) : 1), y = MID + (12 - 9 * tight) * (zoom / WIDE_ZOOM - 1);   // the closer he is, the more he follows the ball up and down instead of framing the whole field
  return { x: yardX(x), y: y + (b.y * YD * WIDE.q) * Math.min(0.75, 0.16 + 0.3 * tight + (wild ? 0.55 : 0)), zoom, wide: true, k: wild ? 0.085 : 0.055 };
}
