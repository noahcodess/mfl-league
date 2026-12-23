// Stopping the clock, and ending the game: when either coach burns a timeout, when the offense spikes it, when it lets the
// clock run down to kick the winner with nothing left on it, and when it can just take a knee. Same brain for bots and people's teams.
import { view, worth, ifItEnded } from './coachView.js';
import { gear, PLAY_CLOCK } from './simClock.js';
import { fourthOptions } from './fourthDown.js';
import { kickGuess, kickRange } from './simKicks.js';

export const kickDist = (s) => 100 - s.ballOn + 17;
// Would a field goal change who's winning (or tie it), or is it the end of the 2nd quarter, when any points help?
export const fgHelps = (v) => v.half === 1 || (v.lead <= 0 && v.lead >= -3);
export const makeIt = (G) => (kickDist(G.s) <= kickRange(G, G.s.poss) ? kickGuess(G, G.s.poss, kickDist(G.s)) : 0);
const halfClock = (s) => !s.ot && (s.quarter === 2 || s.quarter === 4);

// Taking a knee. With the lead late: only when the knees left really do run out the clock. Each one burns 25 seconds, but every timeout the
// other side has wipes one of those out, so against 2 or 3 timeouts he has to run it and get a first down first. Before halftime or
// overtime: only with a few seconds left and no shot from here. 30 seconds and two timeouts is time to go try to score.
export function canKneel(G) {
  const s = G.s, v = view(G); if (!halfClock(s) || s.down > 3) return false;
  const knees = 4 - s.down, burn = knees * (PLAY_CLOCK + 1) - Math.min(v.toD, knees) * PLAY_CLOCK;
  if (v.half === 2 && v.lead > 0) return s.clock <= burn;
  if (v.half === 2 && v.lead < 0 || kickNow(G)) return false;
  if (s.clock > (v.lead >= 24 ? Math.min(burn, 40) : s.ballOn <= 3 && !v.to ? 20 : 9)) return false;   // too much time left to just give up on it
  return (s.ballOn < 35 || v.lead >= 17) && ifItEnded(v) > worth(v) - 0.004;
}

// The clock is running before a snap. Returns { side, kind: 'timeout', burn (seconds to let run first) }, { kind: 'spike' } or null.
export function clockStop(G) {
  const { s, R } = G, o = s.poss, d = o === 'home' ? 'away' : 'home'; if (!halfClock(s) || canKneel(G) && !view(G).toD) return null;
  const v = view(G), g = gear(G), helps = fgHelps(v), pk = helps && s.clock <= 45 ? makeIt(G) : 0, last = G.plays[G.plays.length - 1];
  // in easy range with the winning (or half-ending) kick: let it run down, then stop it with 3 or 4 seconds left
  const wins = v.half === 2 && v.lead > -3 && pk > 0.6, easy = wins || (v.half === 1 && pk > 0.4 && s.clock <= (s.down === 4 ? 26 : pk > 0.7 ? 14 : 0)) || (pk > 0.8 && s.clock <= 11);
  if (easy && s.clock <= PLAY_CLOCK + 2 && s.clock > 4 && (v.to || (s.down < 4 && s.clock >= 10))) return v.to ? { side: o, kind: 'timeout', burn: s.clock - R.int(3, 4) } : { kind: 'spike', burn: Math.max(R.int(6, 8), s.clock - R.int(3, 5)) };
  if (g.goal === 'stop' && !wins) {
    const slow = (last?.result?.gain || 0) >= 18 || (last?.result?.gain || 0) <= -5, saving = v.to === 1 && pk > 0.4;   // a long way to run back to the ball; the last one is for the kick
    if (s.down === 4) { const w = fourthOptions(G); if (w.punt > Math.max(w.go, w.fg)) return null; }   // about to punt it: no sense stopping the clock for them
    const now = s.clock <= 9 || (!saving && s.clock <= (v.to === 1 ? 18 : 24)) || (v.to >= 2 && s.clock <= 48) || (v.to === 3 && s.clock <= 68) || (slow && v.to >= 2 && s.clock <= 85) || (s.down === 4 && s.clock <= 60);
    if (v.to > 0 && now) return { side: o, kind: 'timeout' };
    // no timeout to use: spike it to get the kicker on, or once to catch their breath (never on 4th down: it costs one)
    if (s.clock >= 10 && v.to < 2 && !(v.to && s.ballOn >= 90) && (!v.to || s.clock <= 16 || R.chance(0.5)) && ((pk > 0.4 && s.down < 4 && s.clock <= 28) || (s.down < 3 && s.clock <= 42 && s.clock >= 14 && R.chance(0.6)))) return { kind: 'spike' };
    return null;
  }
  // the defense wants the ball back with time on it: a timeout now saves the whole play clock
  const gone = g.goal === 'run' ? 23 : 15, warning = s.clock > 120 && s.clock - gone <= 126;   // the two-minute warning is about to stop it for free
  // down late with timeouts: use one before the warning, so the warning works like one more
  if (v.half === 2 && v.lead > 0 && v.lead <= 16 && v.toD >= 2 && !warning && s.clock > 120 && s.clock <= 120 + 18 * v.toD) return { side: d, kind: 'timeout' };
  if (v.toD > 0 && s.clock > 4 && !warning && s.clock <= 42 * v.toD + 15 + (v.half === 2 && v.lead > 8 ? 20 : 0) && (v.half === 2 || s.clock <= 90)) {
    const was = worth(v), gain = worth(v, Math.max(0.5, v.t - gone), v.to, v.toD) - worth(v, v.t, v.to, v.toD);
    if ((v.half === 2 && v.lead > 0 && v.lead <= 16 && was < 0.998) || (gain > (v.half === 2 ? 0.015 : 0.008) && v.lead > -4)) return { side: d, kind: 'timeout' };
  }
  return null;
}

// The clock is nearly gone and there's a down left: kick now, or is there time for one more play first?
export function kickNow(G) {
  const s = G.s, v = view(G); if (!halfClock(s) || s.clock > 15 || !fgHelps(v)) return false;
  const pk = makeIt(G); if (s.clock <= 7) return pk > 0.06 && !(v.half === 1 && pk < 0.1);
  const another = s.clock >= 13 || (v.to > 0 && s.clock >= 9);   // time to run one and still get the kick off
  return pk > 0.93 && v.lead > -3 ? true : !another && pk > 0.2;
}
