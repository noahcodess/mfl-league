// What the sideline and the sticks are worth to a runner right now, in yards. Late in a half getting out of bounds stops the clock, so it's worth something (sometimes a lot)
// to a team that needs time, and it costs a team that wants the clock to run. It comes from the coach's own math (coachView), never from a script.
import { clamp } from './simCore.js';
import { view, worth } from './coachView.js';
import { gear } from './simClock.js';

const STICKS = [0, 0.4, 1.2, 4.5, 14];   // what a first down is worth on top of the yards, by down

// Returns { out: yards the sideline is worth (minus: stay in), hurry: he'd give up most of the run to get there, sticks: yards a first down is worth, last: no snap after this one }.
export function edgeSense(G) {
  const s = G.s, sticks = STICKS[s.down] || 0, none = { out: 0, hurry: false, sticks, last: false };
  if (s.ot || (s.quarter !== 2 && s.quarter !== 4) || s.clock > 126) return none;   // the clock only stops for it in the last two minutes of a half
  const v = view(G), t = v.t - 5, points = v.half === 1 || v.lead <= 0; if (t <= 1.5) return { ...none, out: points ? -15 : 0, last: points };   // the last play: stepping out ends it
  const g = gear(G), run = g.goal === 'run' ? 23 : g.rush === 2 ? 9 : g.rush ? 12 : 15, now = worth(v, t), saved = now - worth(v, Math.max(0.2, t - run)), yard = Math.max(0.0007, (worth({ ...v, y: Math.min(98, v.y + 10) }, t) - now) / 10);
  if (Math.abs(saved) < 0.0008) return none;   // it's decided either way
  const out = clamp(saved / yard, -12, 14); return { out, hurry: out > 7 && !v.to, sticks, last: false };
}
