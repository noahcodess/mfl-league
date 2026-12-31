// The live field: 20 players with real bodies. Every play is decided here, by players moving at their own speed, turning as
// sharply as they can and running into each other, 20 times a second. Nobody knows how a play ends until it ends. Yards
// are measured from the line of scrimmage (x: downfield, y: across). The film it records is what the broadcast shows.
import { clamp, val } from './simCore.js';
import { yps } from './sceneCore.js';
import { keepIn } from './liveBounds.js';

export const DT = 1 / 20, WIDE = 26.65;   // half the width of the field
// What a player is busy doing, frame by frame (the broadcast picks his pose from it).
export const DOING = ['', 'block', 'drive', 'anchor', 'driven', 'swim', 'rush', 'backpedal', 'breakdown', 'stumble', 'press', 'shuffle', 'set', 'bull', 'rip', 'seal', 'held', 'heldB', 'hug', 'hugB', 'hugLow', 'trip', 'jersey', 'chop'];
const CODE = Object.fromEntries(DOING.map((k, i) => [k, i]));
// shoved, out: bumped toward the sideline, and he's been over it (liveBounds). air: flying through the air on a dive (liveDive). hold: who has his arms around him (liveHold). grabbed: the defender holding on to a receiver (liveJam).
export const skill = (v, lo = 45, hi = 92) => clamp((v - lo) / (hi - lo), 0, 1);

export class World {
  constructor(G, play, spots, men = { off: G.O, def: G.D }) {   // men: who's out there (the kicking teams bring their own)
    Object.assign(this, { G, R: G.R, play, call: play.call || {}, def: play.defCall || {}, jobs: spots.jobs, t: 0, n: 0, phase: 'pocket', list: [], O: {}, D: {}, acts: [], frames: [], codes: [], over: false,
      toGoal: spots.toGoal ?? 100 - G.s.ballOn, back: -G.s.ballOn, dir: 1, carrier: null, out: {}, ball: { x: 0, y: 0, holder: null, fly: null }, hold: 1, luck: 0.45 });
    for (const [k, at] of Object.entries(spots.off)) if (men.off[k]) this.O[k] = this.add(men.off[k], k, true, at);
    for (const [k, at] of Object.entries(spots.def)) if (men.def[k]) this.D[k] = this.add(men.def[k], k, false, at);
    this.off = Object.values(this.O); this.dee = Object.values(this.D);
  }
  add(p, key, off, [x, y]) {
    const G = this.G, spd = p.r.speed ?? 55, quick = p.r.acceleration ?? p.r.agility ?? p.r.release ?? spd, cut = skill(p.r.agility ?? p.r.elusiveness ?? p.r.route_running ?? spd, 40, 95);
    const day = (G.form?.[p.side] || 0) + (p.form || 0) - (p.mood === 'angry' ? 3 : p.mood === 'unhappy' ? 1.5 : 0);   // his day shows in his legs a little
    const b = { id: p.id, p, key, off, x, y, x0: x, y0: y, vx: 0, vy: 0, top: yps(p) * (1 + day * 0.0022), tau: 0.95 - 0.36 * skill(quick, 40, 97), brake: 10 + 9 * cut, turn: 9.5 + 8 * cut, cut, doing: '', down: 0, stun: 0, ran: 0, tie: null, brain: null, next: 0,
      free: false, job: null, man: null, lag: 0, lev: 0, bite: 0, read: 0.3, slow: 0, side: 0, mate: null, turned: false, pressed: '', hitch: null, rest: 0, noBlock: 0, noTry: 0, route: null, hist: null, jam: null, aim: null, lane: null, dist: 0, see: 1, tk: 0, taken: null, iq: 0, wind: 0, sharp: true, cutAt: 0, mark: null, used: false, slideNo: 0, moveNo: 0, juked: -9, feel: 0, peek: 0, heading: 0, gone: false, moving: 0, hold: null, tripped: 0, shook: false, grabbed: null, shoved: 0, ride: 0, out: false, air: false, dive: null, diveNo: 0, laid: null, laidHow: '' };   // every field up front keeps it fast
    this.list.push(b); return b;
  }
  r(b, key, floor = 50) { return val(this.G, b.p, key, floor); }   // a rating as it plays right now (mood, momentum, his day)
  act(kind, o = {}) { this.acts.push({ t: Math.round(this.t * 1000) / 1000, kind, ...o }); }
  pose(b, name, hold = 0.4, o = {}) { this.act('pose', { id: b.id, name, hold, ...o }); }
  // On the ground for a while (up: when he's back on his feet).
  fall(b, up = 1.2, o = {}) { b.down = this.t + up; b.vx *= 0.3; b.vy *= 0.3; b.tie = null; this.act('fall', { id: b.id, up, ...o }); }
  give(b) { this.ball.holder = b; this.ball.fly = null; this.act('give', { id: b.id }); }
  finish(why, o = {}) { if (this.over) return; if (this.settle) { const z = this.settle(why); why = z.why; o = { by: z.by }; } this.over = true; Object.assign(this.out, { why, t: this.t, ...o }); }   // settle: there was a fumble, and this is how that part ended (liveFumble)

  step() {
    this.t += DT; this.n++;
    for (const b of this.list) {
      if (b.down > this.t) { b.vx *= 0.72; b.vy *= 0.72; b.doing = ''; } else if (b.stun > this.t) { b.vx *= 0.85; b.vy *= 0.85; } else { b.doing = ''; b.brain?.(b, this); }
    }
    const L = this.list;
    for (const b of L) { b.x += b.vx * DT; b.y += b.vy * DT; if (b === this.ball.holder && b !== this.carrier) b.y = clamp(b.y, -WIDE - 1.2, WIDE + 1.2); else if (b !== this.carrier) keepIn(this, b); }
    for (let i = 0; i < L.length; i++) for (let k = i + 1; k < L.length; k++) {   // two men can't stand in the same spot
      const a = L[i], b = L[k], dx = b.x - a.x; if (dx > 0.85 || dx < -0.85) continue;
      const dy = b.y - a.y; if (dy > 0.85 || dy < -0.85) continue;
      if (a.air || b.air || a.down > this.t || b.down > this.t || (a.tie && a.tie === b.tie)) continue;
      const d = Math.hypot(dx, dy) || 0.01; if (d >= 0.85) continue;
      const push = (0.85 - d) * 0.42, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
    }
    this.after?.(this);
    if (this.ball.holder) { this.ball.x = this.ball.holder.x; this.ball.y = this.ball.holder.y; }
    this.shoot();
  }
  shoot() { if (this.G.opts?.noFilm) return; for (const b of this.list) { this.frames.push(b.x, b.y); this.codes.push(CODE[b.doing] || 0); } }
  film() {   // everything the broadcast needs to show it again
    return { dt: DT, who: this.list.map((b) => [b.id, b.key, b.off]), xy: Float32Array.from(this.frames), code: Uint8Array.from(this.codes), start: this.list.flatMap((b) => [b.x0, b.y0]), acts: this.acts, end: this.t };
  }
}

// Heads for (tx, ty): he speeds up at his own rate, needs time to brake, and can only turn so hard, so every cut costs him.
// eff: how much of his top speed he's using. stop: he means to stop there. late: legs left (tired men are slower).
export function steer(b, tx, ty, eff = 1, stop = false) {
  const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy);
  if (d < 0.03) { drive(b, 0, 0); return 0; }
  let v = b.top * eff * (1 - b.ran); if (stop) v = Math.min(v, Math.sqrt(2 * 7 * d));
  drive(b, (dx / d) * v, (dy / d) * v); return d;
}
export function drive(b, wx, wy) {
  const sp = Math.hypot(b.vx, b.vy), wl = Math.hypot(wx, wy), ux = sp > 0.4 ? b.vx / sp : wl ? wx / wl : 1, uy = sp > 0.4 ? b.vy / sp : wl ? wy / wl : 0;
  const ax = wx - b.vx, ay = wy - b.vy, al = ax * ux + ay * uy, pe = ay * ux - ax * uy;
  const f = al > 0 ? Math.min(al, (Math.max(0.4, b.top * 1.07 - sp) / b.tau) * DT) : Math.max(al, -b.brake * DT), s = clamp(pe, -b.turn * DT, b.turn * DT);
  b.vx += ux * f - uy * s; b.vy += uy * f + ux * s;
}
export const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
