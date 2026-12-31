// A move in the open field: a tackler is squaring him up, so he shows him one way and goes the other. Elusiveness and agility against how well the tackler reads it. A great one is a
// joystick: two cuts before the other man has made one. It only buys him a step. He still has to be tackled or missed like anybody else (liveTackle).
import { clamp } from './simCore.js';
import { WIDE, skill, gap } from './liveWorld.js';

export function feint(w, c) {
  if (w.t < (c.moveNo || 0) || c.tripped > w.t || c.hold || c.dive || w.phase === 'pocket') return; const sp = Math.hypot(c.vx, c.vy); if (sp < 3.6) return;
  for (const d of c.off ? w.dee : w.off) {
    if (d.down > w.t || d.stun > w.t || d.tie) continue; const g = gap(d, c); if (g > 3.1 || g < 1.75) continue;
    const dx = (d.x - c.x) / g, dy = (d.y - c.y) / g, square = (dx * c.vx + dy * c.vy) / sp, close = (c.vx - d.vx) * dx + (c.vy - d.vy) * dy; if (square < 0.72 || close < 3) continue;
    const feet = skill(Math.max(w.r(c, 'elusiveness', 40), w.r(c, 'run_after_catch', 40) - 4, w.r(c, 'agility', 45) - 6), 50, 94); c.moveNo = w.t + 0.9 + (1 - feet) * 0.8; if (!w.R.chance(0.16 + 0.62 * feet)) return;
    let go = Math.abs(d.y - c.y) > 0.35 ? -Math.sign(d.y - c.y) : w.R.chance(0.5) ? 1 : -1; if (Math.abs(c.y + go * 2.4) > WIDE - 0.5) go = -go;   // away from him, unless that's the sideline
    const read = skill(w.r(d, 'pursuit', 55) * 0.6 + w.r(d, 'tackling', 55) * 0.4, 45, 92), bites = w.R.chance(clamp(0.42 + (feet - read) * 0.5, 0.08, 0.86));
    c.vx *= 0.9; c.vy = c.vy * 0.5 + go * (2.2 + feet * 2.6); c.lane = [Math.cos(0.75) * w.dir, Math.sin(0.75) * go]; c.next = w.t + 0.22; c.cutAt = w.t; c.juked = w.t;
    if (bites) { d.vy -= go * (1 + feet * 1.6); d.vx *= 0.75; d.stun = Math.max(d.stun, w.t + 0.1 + feet * 0.12); }   // he went for the fake
    w.act('juke', { id: c.id, d: d.id, how: feet > 0.78 ? 'joystick' : feet > 0.38 ? 'dart' : 'jab', go, bites }); return;
  }
}
