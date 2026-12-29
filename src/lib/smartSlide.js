// Smart sliding: a runner deciding to give himself up. A quarterback about to get hit weighs what the yards are worth right now (the end zone, the first
// down, the clock, the score) against the hit that's coming and how much of it he thinks he can run through. Real ones slide on roughly 1 scramble in 5.
import { clamp } from './simCore.js';
import { skill, gap } from './liveWorld.js';
import { sitOnIt } from './clockStop.js';
import { view } from './coachView.js';

// Nobody near him, the end zone right there, and a first down wins it: a smart runner slides at the 1 and lets the clock die (clockStop sitOnIt).
export function sitsDown(w, c) {
  if (!c.off || w.play.noStats || w.dir < 0 || w.phase !== 'run' || w.sat != null || c.x < w.toGoal - 3.2 || c.x > w.toGoal - 0.8) return false;
  if (w.dee.some((d) => d.down <= w.t && gap(d, c) < 1.9)) return false;
  w.sat = sitOnIt(w.G, w.toGoal - 1 >= w.G.s.toGo) && w.R.chance(0.55 + 0.45 * skill(w.r(c, 'vision', w.r(c, 'awareness', 62)), 45, 80)); if (!w.sat) return false;
  w.slid = true; w.spot = w.toGoal - 1; w.act('slide', { id: c.id }); w.finish('down', { by: null }); return true;
}

// Everybody who's about to hit him: free, close, and closing fast enough that he can't just run away from it.
function comingFor(w, c) {
  return w.dee.filter((d) => {
    if (d.down > w.t || d.stun > w.t || d.tie) return false;
    const g = gap(d, c), close = -((c.vx - d.vx) * (c.x - d.x) + (c.vy - d.vy) * (c.y - d.y)) / (g || 1); return g < 3.2 && d.x - c.x > -0.7 && (g < 1.7 || (close > 1 && g / close < 0.42));
  });
}

const STYLE = { scrambler: 0.6, gunslinger: 0.85, field_general: 1.1, pocket_passer: 1.3 };

// How many more yards he thinks he can get through this hit. Toughness, slipping tackles, his size and his nerve against how hard and how many. Sharp
// ones judge it right. Others talk themselves into it, or out of it.
function belief(w, c, men, eyes) {
  const me = (w.r(c, 'toughness', 60) - 60) / 22 + (w.r(c, 'break_sack', 60) - 60) / 28 + (w.r(c, 'throw_pressure', 60) - 60) / 40 + ((c.p.weight || 215) - 215) / 30;
  const them = Math.max(...men.map((d) => (w.r(d, 'hit_power', w.r(d, 'strength', 55)) - 60) / 24 + ((d.p.weight || 215) - 215) / 45)) + (men.length - 1) * 0.9;
  return { yards: clamp(1.9 + 0.75 * (me - them) + w.R.gauss(0, 0.35 + 1.1 * (1 - eyes)), 0.2, 5), them };
}

// Slide, or take it on? Asked once for each hit that's coming.
export function slides(w, c) {
  if (c.key !== 'QB' || w.dir < 0 || c.slideNo > w.t || c.x < 1 || w.phase !== 'run' || !w.scramble) return false;
  const men = comingFor(w, c); if (!men.length) return false;
  c.slideNo = w.t + 0.7; const s = w.G.s, v = view(w.G), eyes = skill(w.r(c, 'vision', 62), 45, 88), left = s.toGo - c.x, goal = w.toGoal - c.x, { yards, them } = belief(w, c, men, eyes);
  const late = v.half === 2 && !s.ot && s.clock < 300 && s.quarter === 4, mark = goal <= 5 ? 'goal' : left > 0 && left <= 5 ? 'first' : null, near = mark === 'goal' ? goal : left;
  let p;
  if (s.down === 4 && left > 0) p = 0;   // short is a turnover
  else if (mark === 'goal') p = yards >= near - 0.6 ? 0 : 0.14;   // the end zone's right there. Only a man who's sure he can't get in gives it up
  else if (mark) p = yards >= near - 0.4 ? 0.02 : s.down === 3 ? 0.16 : near <= 2 ? 0.2 : 0.4;   // the sticks: 3rd down is worth a bruise, 1st down isn't
  else p = left <= 0 ? 0.46 : s.down === 3 ? 0.3 : 0.4;   // already moved the chains, or nowhere near them
  if (p > 0 && s.down < 4) {
    if (men.length > 1) p *= 1.35; else if (them < -0.3 && yards > 2) p *= 0.5;   // two of them, or one little corner he can handle
    p *= 1 + clamp(them, -0.6, 1.2) * 0.25; p *= (STYLE[c.p.style] ?? 1) * clamp(1 - (w.r(c, 'toughness', 60) - 60) / 60, 0.45, 1.5);
    if (late && v.lead > 0) p = Math.max(p * 1.7, mark ? p : 0.4);   // ahead late: stay in bounds, hold on to it, let the clock run
    else if (late && v.lead < 0) p *= 0.5; else if (Math.abs(v.lead) >= 21 && v.half === 2) p *= 1.4;   // behind late he fights for every yard. In a blowout there's nothing to prove
    if (!s.ot && v.t < 45 && v.lead <= 0 && !v.to) p *= 0.15;   // no timeouts and the clock dying: down in the middle of the field is the worst place to be
  }
  if (w.R.chance(clamp(p, 0, 0.92))) { w.slid = true; w.brave = null; w.spot = c.x; w.act('slide', { id: c.id }); w.finish('down', { by: null }); return true; }
  if (mark) w.brave ||= { mark, at: mark === 'goal' ? w.toGoal : s.toGo };   // he saw the hit and wanted the yards more
  return false;
}
