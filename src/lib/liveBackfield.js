// Behind the line on a pass: the quarterback and the running back share a small space without running into each other. On a
// fake the back goes past on one side, the quarterback sticks the ball out on his way by, and he drops back on the other side.
import { steer, gap } from './liveWorld.js';
import { clamp } from './simCore.js';

const APART = 1.6;   // yards between them at their closest: past each other, not through each other

export function setBackfield(w) {
  const { O, call, R } = w, q = O.QB, b = O.RB; if (!q || !b || Math.abs(b.y0) > 5) return;
  const out = b.route?.pts?.find((p) => Math.abs(p[1] - b.y0) > 1), s = q.roll ? -q.roll : Math.abs(b.y0) > 0.6 ? Math.sign(b.y0) : out ? Math.sign(out[1] - b.y0) : R.chance(0.5) ? 1 : -1;
  const behind = b.x0 < q.x0 - 1; b.side = s; q.lane = behind ? -s * 0.5 : 0;
  const own = b.brain; let faked = !call.pa;
  b.brain = (a) => {
    const past = a.x > q.x + 0.35;
    if (!faked && (past || Math.abs(a.x - q.x) < 1)) { faked = true; w.act('fake', { id: a.id }); }
    if (behind && !past && w.t < 1.6 && w.phase === 'pocket') {   // on his way by: he picks his side right away
      a.hist?.push(a.x, a.y, a.vx, a.vy); steer(a, Math.max(a.x + 2, q.x + 1), q.y + s * (APART + 0.1), call.pa ? 0.86 : 0.8);
    } else own?.(a, w);
    if (w.phase === 'pocket' && !w.scramble) stepAround(a, q, s);
  };
}

// Close and getting closer: slide off to his own side instead of walking into him.
function stepAround(a, q, s) {
  const d = gap(a, q); if (d > APART + 0.5) return;
  const side = Math.abs(a.y - q.y) > 0.25 ? Math.sign(a.y - q.y) : s, need = clamp((APART + 0.5 - d) * 5, 0, 4.5);
  if (Math.abs(a.y - q.y) < APART) a.vy = side * Math.max(side * a.vy, need);
  const dx = a.x - q.x; if (d < APART && dx * (a.vx - q.vx) < 0) a.vx = q.vx + (a.vx - q.vx) * 0.35;
}
