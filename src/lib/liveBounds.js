// The sideline. Nobody but the man with the ball runs out of bounds on his own: receivers and cover men pull up inside the white line. A
// defender running shoulder to shoulder with him can still ride him out by a step, once in a long while. He comes right back in, but he
// can't be the first to touch the ball after that (illegal touching, called in liveThrow and liveKick).
import { DT, WIDE, gap } from './liveWorld.js';
import { top } from './simCore.js';

const INSIDE = 0.45, NEAR = 5.6, ODDS = 1.6;   // INSIDE: yards inside the line he pulls up. NEAR: how close to it he can get ridden out. ODDS: how often, a second, hip to hip with an equal man

// Every step, for everybody without the ball.
export function keepIn(w, b) {
  const s = Math.sign(b.y), y = Math.abs(b.y), IN = WIDE - INSIDE; if (y <= IN) return;
  if (b.shoved > w.t) {
    if (y > WIDE && !b.out && b.off) { b.out = true; w.act('stepout', { id: b.id, x: b.x, y: s * WIDE }); }
    if (y > WIDE + 0.8) b.y = s * (WIDE + 0.8); return;
  }
  if (y - b.vy * s * DT > IN + 0.01) { b.vy = -s * Math.max(3.4, -s * b.vy); return; }   // he was pushed out: right back in
  b.y = s * IN; if (b.vy * s > 0) b.vy = 0;
}

// men: the receivers (or the gunners on a punt). One who's squeezed against the sideline can get ridden over it.
export function squeeze(w, men, foes, rough = 1) {   // rough: how much harder they go at it (punts)
  for (const r of men) {
    if (r.shoved > w.t && !r.out) { r.vy = Math.sign(r.y) * r.ride; continue; }   // he's leaning on him all the way to the line
    if (r.out || r.shoved > w.t || r.down > w.t || Math.abs(r.y) < WIDE - NEAR || r === w.carrier) continue;
    const d = foes.find((x) => x.down <= w.t && Math.abs(x.y) < Math.abs(r.y) && gap(x, r) < 1.6); if (!d) continue;
    const edge = top(w.G, d.p, ['strength', 'press', 'hit_power'], 52) - top(w.G, r.p, ['strength', 'release', 'tackling'], 52) + ((d.p.weight || 200) - (r.p.weight || 200)) * 0.2;
    if (!w.R.chance(ODDS * rough * Math.exp(edge / 24) * DT)) continue;
    r.ride = 3.6 + w.R.r() * 1.6; const sec = (WIDE + 0.5 - Math.abs(r.y)) / r.ride; r.shoved = w.t + sec; w.pose(d, 'jam', sec * 0.8); w.pose(r, 'stumble', sec + 0.15);
  }
}
// The first to touch it after he'd been out. (If he was fouled on the way, it's on the defender instead.)
export function touched(w, r) { if (r.out && !w.foul?.seen) w.foul = { kind: 'touch', by: r, on: r, t: w.t, x: r.x, seen: true }; }
