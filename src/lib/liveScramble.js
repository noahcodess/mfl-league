// The quarterback on the move, live. He looks at how much green grass is really in front of him (how far could he run before
// somebody who isn't blocked gets there?) and weighs it against what's open downfield. Open grass gets taken. Throwing back
// across his body is something he just doesn't do. And once he's running he gets down before the big hit: the slide.
import { addEvent } from './simReport.js';
import { clamp } from './simCore.js';
import { WIDE, skill, gap, steer } from './liveWorld.js';
import { sitOnIt } from './clockStop.js';

const FAN = [-1.25, -0.9, -0.55, -0.25, 0, 0.25, 0.55, 0.9, 1.25], TIMES = [0.25, 0.5, 0.8, 1.1, 1.5, 1.9, 2.4, 3];

// How many yards past the line he'd get, and which way: { yards, h (heading) }.
export function grass(w, q) {
  const v = Math.max(4.5, q.top * 0.9), men = [];
  for (const d of w.dee) { if (d.down > w.t) continue; const x = (w.duels || []).find((o) => o.d === d && o.on && !o.beat); men.push({ d, wait: x ? clamp((1 - x.won) / x.rate, 0.15, 0.95) : d.tie ? 0.95 : d.man && d.x > 3 ? 0.55 : 0.2 }); }   // someone being blocked (until he's about to win), or running with a receiver, is late to it
  let best = { yards: -9, h: 0 };
  for (const h of FAN) {
    const ux = Math.cos(h), uy = Math.sin(h); let far = q.x;
    for (const T of TIMES) {
      const x = q.x + ux * v * T, y = q.y + uy * v * T; if (Math.abs(y) > WIDE - 0.5) break;
      if (men.some(({ d, wait }) => Math.hypot(x - d.x, y - d.y) - 1.1 < Math.max(0, T - wait) * d.top)) break;
      far = x; if (x > w.toGoal) break;
    }
    if (far - Math.abs(h) * 0.4 > best.yards) best = { yards: far, h };
  }
  return best;
}

// How far back across his body a throw would go (yards), when he's running the other way. 0: with his momentum, or standing still.
export function across(q, y) { const way = Math.abs(q.vy) > 2.2 ? Math.sign(q.vy) : q.moving || 0, dy = y - q.y; return way && Math.sign(dy) !== way ? Math.max(0, Math.abs(dy) - 3) : 0; }
// Can he even think about it? A little flip back inside, yes. Across the field: maybe one or two arms in the league, and only to a man who's all alone.
export function noWay(w, q, x) { const a = across(q, x.y); return a > 2.5 && !(a < 11 && x.sep > 4 && w.r(q, 'throw_on_run', 50) > 91 && q.arm > 88); }

// Out of the pocket and still looking. Returns true when he tucks it and goes. best: how good his best throw looks (yards he'd expect from it).
export function takeOff(w, q, best) {
  if (w.t < (q.peek || 0)) return false; q.peek = w.t + 0.1;
  const g = grass(w, q), see = g.yards + w.R.gauss(0, 0.6 + (1 - q.eyes) * 1.8), legs = skill(q.legs, 45, 88) + (q.p.style === 'scrambler' ? 0.2 : 0), s = w.G.s;
  const need = s.down >= 3 && see < s.toGo && s.toGo > 5 ? 0.55 : 1, worth = Math.min(see, 22) * (0.72 + 0.4 * legs) * need + (see >= s.toGo ? 1.8 : 0) - 1.6 * (1 - legs);
  const wait = w.scramble ? -1.4 * clamp(w.t - (w.flushed ?? w.t) - 0.5, 0, 1.5) : 4.5 - 4.5 * (q.heat || 0);   // a clean pocket is worth staying in. The longer he's on the run, the sooner he just goes
  if (see < 1.5 || worth < best + wait) return false;
  return go(w, q, g);
}
function go(w, q, g) {
  if (!w.scramble) addEvent(w.play, 'pocket', w.t, { qb: q.id, move: 'take off' });
  q.gone = true; w.scramble = 'run'; q.heading = g.h; w.act('tuck', { id: q.id }); return true;
}
// About to throw on the run into a crowd with a field of grass in front of him? He runs instead.
export function betterRun(w, q, x) { if (!w.scramble || x.sep > 2.4 || w.R.chance(0.3 * (1 - q.eyes))) return false; const g = grass(w, q); return g.yards > 5 && g.yards > x.x * 0.4 && go(w, q, g); }
export function runForIt(w, q) { q.doing = ''; if (w.t >= (q.peek || 0)) { q.peek = w.t + 0.12; q.heading = grass(w, q).h; } steer(q, q.x + Math.cos(q.heading) * 5, q.y + Math.sin(q.heading) * 5, 1); }

// Nobody near him, the end zone right there, and a first down wins it: a smart runner slides at the 1 and lets the clock die (clockStop sitOnIt).
export function sitsDown(w, c) {
  if (!c.off || w.play.noStats || w.dir < 0 || w.phase !== 'run' || w.sat != null || c.x < w.toGoal - 3.2 || c.x > w.toGoal - 0.8) return false;
  if (w.dee.some((d) => d.down <= w.t && gap(d, c) < 1.9)) return false;
  w.sat = sitOnIt(w.G, w.toGoal - 1 >= w.G.s.toGo) && w.R.chance(0.55 + 0.45 * skill(w.r(c, 'vision', w.r(c, 'awareness', 62)), 45, 80)); if (!w.sat) return false;
  w.slid = true; w.spot = w.toGoal - 1; w.act('slide', { id: c.id }); w.finish('down', { by: null }); return true;
}

// A quarterback in the open gets down before he gets hit, unless he needs the yard more than he needs his ribs.
export function slides(w, c) {
  if (c.key !== 'QB' || w.dir < 0 || c.slideNo > w.t || c.x < 1.5 || w.phase !== 'run' || !w.scramble) return false;
  const s = w.G.s, close = w.dee.filter((d) => d.down <= w.t && !d.tie && gap(d, c) < 3.4 && ((d.x - c.x) > -0.6 || gap(d, c) < 1.6)); if (!close.length) return false;
  const left = s.toGo - c.x, goal = w.toGoal - c.x; if (goal < 4.5 || (left > 0 && left < (s.down >= 3 ? 5 : 2.2)) || (s.down === 4 && left > 0)) return false;
  c.slideNo = w.t + 0.5; if (!w.R.chance(clamp(0.93 - (w.r(c, 'toughness', 60) - 60) / 130 - (c.p.style === 'scrambler' ? 0.15 : 0), 0.4, 0.95))) return false;   // a tough one lowers his shoulder instead
  w.slid = true; w.spot = c.x; w.act('slide', { id: c.id }); w.finish('down', { by: null }); return true;
}
