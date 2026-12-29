// Tempo: what the team with the ball wants from the clock and how fast it gets the next snap off
// (runners read the same answer: liveCarry). Nothing here is on a timer: the coach compares his chance to win if he hurries with his chance if he
// lets it run (coachView), so it changes with the score, the clock, the spot, both teams' timeouts and who gets the ball
// after halftime. The play caller, the tempo and the runners all read the same answer: a team racing the clock throws to the
// sideline AND its runners get out; a team killing it runs AND its runners stay in bounds. Timeouts and spikes: clockStop.
import { view, worth } from './coachView.js';
import { kickPatience } from './fourthDown.js';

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
  // 4th down with the punt or field goal unit coming on: nobody sprints out there to give the ball back sooner than he has to. Tied or ahead late, he
  // drains every second he can first; only a team that needs the time gets the kick off fast.
  if (s.down === 4 && (last ? v.t < 300 : v.t < 150)) {
    const p = kickPatience(G);
    if (p != null) return p >= -0.0015 ? { goal: p > 0.0015 || last && up >= 0 ? 'run' : null, rush: 0 } : { goal: 'stop', rush: p < -0.02 && v.t < 130 ? 2 : 1 };
  }
  const now = worth(v), hurry = worth(v, v.t - 7) - worth(v, v.t - 23), size = hurry / Math.max(0.03, Math.min(now, 1 - now, 0.35));   // how much 16 seconds matters here
  // a kick wins it (or he's stuck deep with the score level): nobody's in a hurry, the other side shouldn't get the ball back
  if (last && v.t <= 75 && ((up <= 0 && up > -3 && v.y >= 75) || (up === 0 && v.y < 40 && v.t < (v.to ? 18 : 30)))) return { goal: 'run', rush: 0 };
  if (!last && v.t < 75 && v.y < (v.to ? 4 : 10) && up > -8 && hurry < 0.006) return { goal: 'run', rush: 0 };   // backed up on his own goal line before the half: get some room first
  if (s.clock > 120 && s.clock <= 127 && s.quarter % 2 === 0) return { goal: last && up > 0 ? 'run' : null, rush: 0 };   // the two-minute warning stops the clock right after this snap: no need for the sideline
  if (last && up > 0 && v.t <= 200) return { goal: 'run', rush: 0 };                      // a lead late: every second off the clock is his
  const push = (!last && v.t <= 85 && v.t >= 12 && v.y >= (v.to ? 6 : 20) && up < 17) || (last && up === 0 && v.t <= 70 && v.t >= (v.to ? 18 : 30) && v.y >= 20);   // time for a drive before the half (or to win it): go get points
  if ((hurry > 0 || push) && !(last && up > 0)) {
    let rush = size > 0.075 ? 2 : size > 0.035 ? 1 : 0;
    if (!last && v.t <= 110) rush = Math.max(rush, hurry > 0.008 ? 2 : hurry > 0.0025 ? 1 : 0);     // the two-minute drill before halftime
    if (push) rush = Math.max(rush, 1);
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
  const { goal, rush } = gear(G), { R } = G, s = G.s, over = s.quarter % 2 === 0 && !s.ot ? s.clock - 120 : 0;   // over: seconds before the two-minute warning
  if (over > 0 && goal === 'run' && over >= 6 && over <= PLAY_CLOCK) return over - R.int(1, 3);                // snap it with 2:01 to 2:03 left, so the play and the warning both eat clock
  if (over >= 7 && over <= 20 && goal !== 'run' && (rush || view(G).lead < 0 && s.quarter === 4 || s.quarter === 2 && over <= 12)) return Math.min(over - 1, R.int(6, 8));   // hurry one more play in before the free stop
  return rush === 2 ? R.int(6, 8) : rush === 1 ? R.int(10, 12) : goal === 'run' ? R.int(22, 23) : R.int(13, 17);
}
