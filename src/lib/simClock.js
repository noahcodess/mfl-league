// Tempo: what the team with the ball wants from the clock, how fast it gets the next snap off, and whether a ball carrier
// gets out of bounds. Nothing here is on a timer: the coach compares his chance to win if he hurries with his chance if he
// lets it run (coachView), so it changes with the score, the clock, the spot, both teams' timeouts and who gets the ball
// after halftime. The play caller, the tempo and the runners all read the same answer: a team racing the clock throws to the
// sideline AND its runners get out; a team killing it runs AND its runners stay in bounds. Timeouts and spikes: clockStop.
import { view, worth } from './coachView.js';

// The gear for this snap: { goal: 'stop' | 'run' | null, rush: 2 (no huddle, sprint to the line) | 1 (a quick huddle) | 0 }.
export function gear(G) {
  const s = G.s, key = `${s.quarter}|${s.clock}|${s.poss}|${s.down}|${s.ballOn}|${s.score.home}|${s.score.away}|${s.to.home}${s.to.away}`;
  if (G.gearKey !== key) { G.gearKey = key; G.gearNow = pick(G); }
  return G.gearNow;
}
function pick(G) {
  const s = G.s, v = view(G), last = v.half === 2, up = v.lead;
  if (s.ot) return { goal: null, rush: 0 };
  if (last && up < -16 && v.t < 240) return { goal: null, rush: 0 };                     // out of reach: nobody burns timeouts down 24
  if ((last && up >= 17) || up >= 24) return { goal: 'run', rush: 0 };                 // way ahead: get out of here
  const now = worth(v), hurry = worth(v, v.t - 7) - worth(v, v.t - 23), size = hurry / Math.max(0.03, Math.min(now, 1 - now, 0.35));   // how much 16 seconds matters here
  // a kick wins it (or he's stuck deep with the score level): nobody's in a hurry, the other side shouldn't get the ball back
  if (last && v.t <= 75 && ((up <= 0 && up > -3 && v.y >= 75) || (up === 0 && v.y < 40 && v.t < 45))) return { goal: 'run', rush: 0 };
  if (!last && v.t < 75 && v.y < 15 && up > -8 && hurry < 0.006) return { goal: 'run', rush: 0 };   // backed up before the half: don't hand them a short field
  if (hurry > 0 && !(last && up > 0)) {
    let rush = size > 0.075 ? 2 : size > 0.035 ? 1 : 0;
    if (!last && v.t <= 110) rush = Math.max(rush, hurry > 0.008 ? 2 : hurry > 0.0025 ? 1 : 0);     // the two-minute drill before halftime
    if (!last && v.t <= 85 && v.y >= 22 && up < 17) rush = Math.max(rush, 1);
    if (last && up < 0 && up >= -16) rush = Math.max(rush, v.t < 45 ? 2 : v.t < 130 ? 1 : 0);
    if (v.t > (last ? 180 : 110)) rush = Math.min(rush, 1);
    return { goal: rush ? 'stop' : null, rush };
  }
  if (last && up < 0) return v.t < 100 ? { goal: 'stop', rush: 1 } : { goal: null, rush: 0 };   // behind with time to burn: play football, just don't dawdle
  return { goal: size < (last ? -0.02 : -0.028) && v.t < (last ? 340 : 150) ? 'run' : null, rush: 0 };
}
export const clockGoal = (G) => gear(G).goal;

// The play clock is 24 seconds and starts at the whistle.
export const PLAY_CLOCK = 24;
// How many seconds run off before the next snap when the clock is moving: most snaps come with about 10 left on the play
// clock, no huddle gets everyone set in 6 to 8 seconds, and a team killing the clock lets it run down to 1.
export function tempo(G) {
  const { goal, rush } = gear(G), { R } = G;
  return rush === 2 ? R.int(6, 8) : rush === 1 ? R.int(10, 12) : goal === 'run' ? R.int(22, 23) : R.int(13, 17);
}

// Does the ball carrier end up out of bounds? base: how often this kind of play ends there in normal football (rare:
// runners fight to stay in bounds; outside runs and scrambles a bit more than catches). A runner who wants the clock stopped heads for the sideline and gives up
// a yard to get there (smarter, more aware players find it more often); one killing the clock cuts back inside and takes
// the hit. Returns { oob, gain, forced } (forced: he was driven out by a defender, not stepping out on purpose).
export function outOfBounds(G, carrier, base, gain) {
  const goal = clockGoal(G), r = carrier?.r || {}, iq = ((r.vision ?? r.awareness ?? r.route_running ?? 60) - 60) / 100;
  if (goal === 'stop') { const oob = G.R.chance(Math.min(0.85, base * 4 + 0.16 + iq * 0.4)); return { oob, gain: oob && gain > 3 ? gain - 1 : gain }; }
  if (goal === 'run') return { oob: G.R.chance(base * 0.12), gain, forced: true };
  return { oob: G.R.chance(base), gain, forced: true };   // he didn't want out: a defender drove him out
}
