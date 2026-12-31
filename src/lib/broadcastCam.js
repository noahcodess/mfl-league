// The broadcast camera operator. He follows the ball like a real camera: a beat behind (the field camera glides toward
// what he aims at), leading the play in the direction it's going, panning out to the sideline when the ball goes there
// (as far as the field lets him), keeping the action up out of the scorebug at the bottom of the screen, widening while
// the ball is in the air, zooming in for replays, flags and a pass batted at the line, and biting a little on a pump fake.
import { yardX, MID_Y, YD, VIEW_H } from './fieldLayout.js';
import { heat } from './replayPlan.js';

const LIVE = 0.9, AIR = 0.76,   // pulled back a touch so you see more of the field around the play
      TACKLE = 1.14, BAT = 1.6, REPLAY = 1.6, FLAG = 1.9, PARTY = 1.95;

// How close the play is to a goal line, 0 to 1: every inch matters there, so both cameras move in. Backed up at his own end counts a little less.
export function nearGoal(S, b) { const at = S.dir > 0 ? 100 - b.x : b.x, up = (d, from, to) => Math.max(0, Math.min(1, (from - d) / (from - to))); return Math.max(up(at, 24, 7), 0.6 * up(100 - at, 14, 4)); }

// S: the scene. cur: the scene stepped to now. phase: live | replay | flag. t: seconds into the play.
// first: the opening kickoff (starts wide and pushes in). flag: { x, y } for the flag close-up. replay: the replay's angle
// ({ who, zoom }, and it pushes in when something happens): it stays on that player (a receiver from his route, the defender, the runner) instead of the ball.
export function camTarget(S, cur, { phase, t, first, flag, replay }) {
  if (phase === 'flag' && flag) return { x: yardX(flag.x), y: MID_Y + flag.y * YD, zoom: FLAG };
  const pc = phase !== 'flag' && [cur.postCam, cur.postCall].find((c) => c && cur.t >= c.from && cur.t < c.to); if (pc) return { x: yardX(pc.x), y: MID_Y + pc.y * YD, zoom: pc.zoom };   // a kick: in on the posts as it gets there, then on the two officials making the call
  const b = cur.ball, holder = b.holder, star = phase === 'replay' && replay?.who ? cur.by[replay.who] : null;
  let ax = b.x, ay = b.y;
  if (star) {   // the replay's man, the whole way, leaning a little toward the man he's up against so both are in the picture
    ax = star.x + (star.vx || 0) * 0.3; ay = star.y + (star.vy || 0) * 0.25;
    const foe = cur.actors.filter((a) => a.side !== star.side).map((a) => [Math.hypot(a.x - star.x, a.y - star.y), a]).sort((p, q) => p[0] - q[0])[0]; if (foe && foe[0] < 9) { const k = 0.28 * Math.min(1, (9 - foe[0]) / 3); ax += (foe[1].x - star.x) * k; ay += (foe[1].y - star.y) * k; }
  }
  else if (b.flight) { ax = b.x + (b.flight.x1 - b.x) * 0.45; ay = b.y + (b.flight.y1 - b.y) * 0.5; }   // look ahead to where it's going
  else if (holder) { ax += (holder.vx || 0) * 0.35; ay += (holder.vy || 0) * 0.3; }                 // lead the runner
  const party = phase === 'live' && cur.party; if (party) { const m = party.track, k = 0.4; ax = m ? m.x + (party.x - m.x) * k : party.x; ay = m ? m.y + (party.y - m.y) * k : party.y; }   // a touchdown: he goes in on the celebration
  const hot = phase === 'live' && !party && cur.hot && cur.t >= cur.hot.at ? cur.hot : null; if (hot) { ax = hot.who.x; ay = hot.who.y; }   // a player celebrating after the play
  const grabbed = holder && (cur.holds?.some((h) => h.c === holder) || (cur.tackleKind && cur.t > cur.tEnd - 0.1 && cur.t < cur.tEnd + 0.9));   // somebody has him: he leans in to see the tackle
  const batted = cur.tipAt && cur.t < cur.tipAt + 1.9;   // a ball batted at the line: in tight on it, all the way to the grass
  if (batted) ay -= 2.6;   // his hands are up high, and the words go across the top
  let zoom = party ? PARTY * (party.z || 1) : hot ? hot.zoom : phase === 'replay' ? (replay?.zoom || REPLAY) * (1 + 0.2 * heat(replay || {}, t)) : batted ? BAT : b.track || (cur.tGot && cur.t > cur.tGot && cur.t < cur.tEnd + 1.6) ? 1.4 : (grabbed ? TACKLE : b.flight && b.h > 3 ? AIR : LIVE) * (1 + 0.24 * nearGoal(S, b));   // a loose ball: right in on the scramble
  if (first && phase === 'live') { const k = Math.min(1, t / (S.T0 + 0.6)), e = k * k * (3 - 2 * k); zoom = 0.62 + (zoom - 0.62) * e; ay *= e; }
  const bugLift = (VIEW_H * 0.09) / zoom;   // the scorebug sits at the bottom: aim a little below the ball so it rides higher
  const pk = party?.k; let x = yardX(ax), y = MID_Y + ay * YD * 0.92 + bugLift;
  // the pump fake: he leans with it for a moment before he catches himself
  if (phase === 'live' && S.pumpAt != null && t > S.pumpAt && t < S.pumpAt + 0.55) x += Math.sin(((t - S.pumpAt) / 0.55) * Math.PI) * 9 * S.dir / zoom;
  return { x, y, zoom, k: phase === 'replay' ? 0.11 : pk };   // k: how quickly the camera gets there (a replay moves faster than a play, so he has to too)
}
