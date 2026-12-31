// The scorebug clocks during the broadcast: the game clock ticks down through the play, keeps running through the dead
// time and the next pre-snap when the clock didn't stop (that runoff is squeezed into the few seconds we show), and the
// play clock counts down from 24 (it starts at the whistle) to the snap. When the clock runs down to 2:00 between plays
// (the two-minute warning), all of that runoff happens before the warning card: the scorebug reads 2:00 when it shows, and the
// next snap starts from a stopped 2:00 with a fresh play clock. A clock never crawls: when there's less time to take off than there
// is to show, it waits and then ticks at real speed.
import { paceFor } from './pacing.js';
import { PLAY_CLOCK } from './simClock.js';

const PC = PLAY_CLOCK;   // the play clock
// A clock that has to lose `secs` in the `len` seconds on screen, `el` seconds in: how many are gone. At least one a second once it starts.
const gone = (secs, len, el) => (secs >= len ? secs * Math.max(0, Math.min(1, el / Math.max(0.5, len))) : Math.max(0, Math.min(secs, el - (len - secs))));
// The runoff between two plays, split: [after the whistle, before the snap]. The walk to the line gets real seconds if there are enough.
const split = (run, dead, T0, tmw) => { if (tmw) return [run, 0]; const pre = Math.min(run, Math.max(run * (T0 / (dead + T0)), T0)); return [run - pre, pre]; };

// game: the playGame result. i: play index. t: seconds into this play's scene. S: the scene. phase: live | flag | replay.
// Returns { clock (seconds left in the quarter), playClock, running }.
export function clockFace(game, i, t, S, phase, dead) {
  const play = game.plays[i], prev = game.plays[i - 1], next = game.plays[i + 1];
  if (!play || !S) return { clock: 0, playClock: PC, running: false };
  const b4 = play.before.clock, af = play.after.clock;
  // runoff between the last play and this snap (zero if the clock had stopped), split between its dead time and our pre-snap
  const prevRun = prev && prev.after.quarter === play.before.quarter ? Math.max(0, prev.after.clock - b4) : 0;
  const [was, pre] = split(prevRun, prev ? paceFor(prev).dead : 0, S.T0, play.tmwBefore);
  const nextRun = next && next.before.quarter === play.after.quarter ? Math.max(0, af - next.before.clock) : 0;
  const post = next ? split(nextRun, dead, paceFor(next).T0, next.tmwBefore)[0] : 0;   // down to 2:00 before the warning
  const snapPc = play.clock?.playClockAtSnap ?? (prevRun ? Math.max(1, Math.min(PC, Math.round(PC - prevRun))) : 8 + ((play.n * 7) % 6));
  if (t < S.T0) { // before the snap
    const pcStart = prevRun && !play.tmwBefore ? Math.round(PC - was) : PC;
    return { clock: b4 + pre - gone(pre, S.T0, t), playClock: Math.round(pcStart - gone(Math.max(0, pcStart - snapPc), S.T0, t)), running: prevRun > 0 && !play.tmwBefore };
  }
  if (t < S.tEnd || phase !== 'live' && t < S.tEnd) return { clock: b4 - gone(Math.max(0, b4 - af), S.tEnd - S.T0, t - S.T0), playClock: snapPc, running: true };
  const wait = play.result?.oob ? Math.min(1.2, dead * 0.4) : 0, off = phase === 'live' ? gone(post, dead - wait, Math.max(0, t - S.tEnd - wait)) : post;   // after the whistle (out of bounds: it holds until the ball is spotted)
  return { clock: af - off, playClock: nextRun ? Math.round(PC - off) : PC, running: nextRun > 0 && phase === 'live' && t - S.tEnd >= wait };
}
