// The play clock on a key play. Once a call is in before 0 the ball is always snapped in time: with room to spare they break the huddle like any other play, with less they
// hurry out of it, and with next to nothing we cut to them already at the line. The clock may slow down to fit that, never below half speed, and never reaches 0.
import { PLAY_CLOCK } from './simClock.js';

export const DEAD = 3;      // seconds for the key to fly in before the play clock starts
export const GRACE = 1.5;   // the server takes a call this long after the coach's own clock hits 0, so one he made in time always counts
export const QUICK_T0 = 4.2, HELD_AT = 0.45, CUT = 1.4;   // a hurried huddle (seconds to the snap), where the huddle is held, and how long a cut to the line takes
export const DEF_SECS = 25, DEF_UP = DEAD + DEF_SECS + GRACE + 0.4;   // a defensive key play: his own 25 seconds, with the play clock stopped
const SLOW = 3, END = GRACE + 0.4;   // the last 3 seconds stretch a little, so a call still on its way beats the 0

// Seconds on the clock while he picks, t seconds in (a fraction, 0 when time is really up).
export function waitClock(t) {
  const r = PLAY_CLOCK - Math.max(0, t - DEAD);
  return Math.min(PLAY_CLOCK, Math.max(0, r >= SLOW ? r : (SLOW * (r + END)) / (SLOW + END)));
}
export const TIME_UP = DEAD + PLAY_CLOCK + END;   // when it hits 0

// The call is in with `left` on the clock, and a normal huddle needs `need` seconds to the snap: { how: 'huddle' | 'quick' | 'cut', secs (to the snap), rate (how fast the clock runs) }.
export function snapPlan(left, need) {
  const room = Math.max(0, left - 1), quick = QUICK_T0 - HELD_AT;
  if (room >= need) return { how: 'huddle', secs: need, rate: 1 };
  const how = room >= quick / 2 ? 'quick' : 'cut', secs = how === 'quick' ? quick : CUT;
  return { how, secs, rate: Math.max(0.5, Math.min(1, room / secs)) };
}
