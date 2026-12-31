// Where the man with the ball goes next. For every way out of there he works out who can cut him off and where, so he bends away from a safety coming across the field, takes the angle
// that makes him run the farthest, or gets him going one way and cuts back behind him. A defender can only turn so fast, and a tackle from the side is easier to slip than one square in
// the chest. Better Vision sees more of it. Near the sideline he knows what stepping out is worth (edgeSense).
import { WIDE, gap } from './liveWorld.js';

const FAN = [-1.35, -1.12, -0.9, -0.7, -0.5, -0.33, -0.16, 0, 0.16, 0.33, 0.5, 0.7, 0.9, 1.12, 1.35], FIRST = [-1.12, -0.7, -0.33, 0, 0.33, 0.7, 1.12], THEN = [-1.2, -0.7, 0, 0.7, 1.2], TURN = [0.4, 0.75];
const ARM = 0.95, FAR = 3;   // how close is caught. How many seconds ahead he can picture

// When a man at (dx, dy) from him, running at `s` after `lag` seconds, can get to him if he runs at (ux, uy) yards a second.
function meet(dx, dy, ux, uy, s, lag) {
  const uu = ux * ux + uy * uy, near = Math.max(0, Math.min(lag, (dx * ux + dy * uy) / uu)), nx = dx - ux * near, ny = dy - uy * near; if (nx * nx + ny * ny < ARM * ARM) return near * 0.7;
  if (!s) { const t = (dx * ux + dy * uy) / uu, m = dx * dx + dy * dy - t * t * uu; return t > 0 && m < ARM * ARM ? t - Math.sqrt((ARM * ARM - m) / uu) : 99; }   // tied up with a blocker: only a wall
  const k = ARM - s * lag, a = uu - s * s, b = -(dx * ux + dy * uy) - k * s, c = dx * dx + dy * dy - k * k; if (Math.abs(a) < 0.01) return b < 0 ? Math.max(lag, -c / (2 * b)) : 99;
  const q = b * b - a * c; if (q < 0) return 99; const r = Math.sqrt(q), t1 = (-b - r) / a, t2 = (-b + r) / a, lo = Math.min(t1, t2), hi = Math.max(t1, t2); return lo >= 0 && k + s * lo >= 0 ? lo : hi >= 0 && k + s * hi >= 0 ? hi : 99;
}

export function lane(c, w) {
  const v = Math.max(5.5, Math.hypot(c.vx, c.vy) * 0.5 + c.top * 0.5), D = w.dir, goal = (w.dir > 0 ? w.toGoal : 100 - w.toGoal) - c.x * D, now = c.lane ? Math.atan2(c.lane[1], c.lane[0] * D) : Math.atan2(c.vy, Math.max(0.5, c.vx * D));
  const E = c.off && D > 0 && w.edge, left = E ? w.G.s.toGo - c.x : 0, mark = left > 0.3 && w.G.s.toGo < w.toGoal ? left : null, feel = c.feel || 0, lag = 0.16 + 0.18 * feel, foes = []; let ahead = false;
  for (const d of c.off ? w.dee : w.off) {   // everything from here on is measured from him, upfield first
    if (d.down > w.t) continue; const g = gap(c, d); if (g > 30) continue; const tied = !!d.tie, x = (d.x - c.x) * D, y = d.y - c.y;
    foes.push({ g, x: x + (tied ? 0 : d.vx * D * 0.22 * feel), y: y + (tied ? 0 : d.vy * 0.22 * feel), s: tied ? 0 : d.top * (d.stun > w.t ? 0.5 : 0.86) }); if (!tied && g > 1.6 && g < 16 && x > 0.4) ahead = true;
  }
  if (foes.length > 8) { foes.sort((a, b) => a.g - b.g); foes.length = 8; }
  const walls = w.list.filter((b) => b !== c && b.down <= w.t && gap(b, c) < 5 && (b.tie || b.off === c.off));

  // How far he gets from (px, py) on heading h with these men after him, and what that's worth. t0: seconds already gone.
  const run = (px, py, h, men, late, t0 = 0) => {
    const ux = Math.cos(h) * v, uy = Math.sin(h) * v; let T = FAR - t0, by = null, out = false;
    for (const f of men) { const t = meet(f.x - px, f.y - py, ux, uy, f.s, late); if (t < T) { T = t; by = f; } }
    const wide = uy > 0.05 ? (WIDE - c.y - py) / uy : uy < -0.05 ? (-WIDE - c.y - py) / uy : 99; if (wide < T) { T = Math.max(0, wide); out = true; by = null; }
    let got = px + ux * T, s = got; if (got >= goal) return goal + 12; if (got > 14) s = 14 + (got - 14) * 0.6;
    s += 1.5 * Math.cos(h); if (out) s += E?.out || 0.9;   // all else equal he'd rather step out than get hit
    if (by?.s) { const x = by.x - px - ux * T, y = by.y - py - uy * T, g = Math.hypot(x, y) || 1; s += (0.4 + feel) * (1 - (x * ux + y * uy) / (g * v)); }   // from the side or behind beats head on
    if (mark != null && got >= mark) s += E.sticks;
    return s;
  };
  const cost = (h) => {   // what it takes to go that way at all: the cut itself, and people in the road
    const ux = Math.cos(h) * D, uy = Math.sin(h); let s = Math.abs(h - now) * (1.1 - c.cut * 0.5);
    for (const b of walls) { const rx = b.x - c.x, ry = b.y - c.y, al = rx * ux + ry * uy, si = Math.abs(rx * uy - ry * ux); if (al > 0.2 && al < 4 && si < 0.8) s += (4.4 - al) * 0.85; }
    return s;
  };
  let best = 0, bs = -1e9; for (const h of FAN) { const s = run(0, 0, h, foes, lag) - cost(h) + w.R.gauss(0, c.see); if (s > bs) { bs = s; best = h; } }
  if (feel > 0.25 && ahead) for (const h of FIRST) for (const t of TURN) {   // somebody's in the way: get him going one way, then cut back the other
    const ux = Math.cos(h) * v, uy = Math.sin(h) * v; if (Math.abs(c.y + uy * t) > WIDE - 0.5 || foes.some((f) => meet(f.x, f.y, ux, uy, f.s, lag) < t + 0.12)) continue;
    const men = foes.map((f) => { if (!f.s) return f; const T = t + f.g / f.s * 0.5, x = ux * T - f.x, y = uy * T - f.y, g = Math.hypot(x, y) || 1, go = f.s * t; return { x: f.x + x / g * go, y: f.y + y / g * go, s: f.s }; });   // where they'd be, chasing what he showed them
    const k = cost(h) + 1.1 - 0.6 * feel; for (const h2 of THEN) { if (Math.abs(h2 - h) < 0.6) continue; const s = run(ux * t, uy * t, h2, men, lag + 0.12, t) - k - Math.abs(h2 - h) * (0.9 - c.cut * 0.4) + (c.see > 0.8 ? w.R.gauss(0, c.see * 0.4) : 0); if (s > bs) { bs = s; best = h; } }
  }
  if (E?.hurry && Math.abs(c.y) > 11 && c.x > 3) best = Math.sign(c.y) * 1.2;   // no timeouts and the clock dying: get out
  return [Math.cos(best) * D, Math.sin(best)];
}
