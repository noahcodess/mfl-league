// The trenches, live. A rusher and his blocker lock up and fight for every inch: the better man wins his edge faster, so
// pressure comes from who's across from who. On runs the line drives its men off the ball or gets beaten, and the holes are
// wherever that leaves them. Also blocks downfield: a lineman on a linebacker, a receiver on his corner.
import { addEvent } from './simReport.js';
import { clamp, mix, top } from './simCore.js';
import { DT, steer, gap } from './liveWorld.js';

const PAIRS = [['OT1', 'DE1'], ['OG1', 'DT1'], ['C', 'DL'], ['OG2', 'DT2'], ['OT2', 'DE2']];
const PROTECT = { pass_block: 0.45, footwork: 0.2, anchor: 0.2, strength: 0.15 }, DRIVE = { run_block: 0.5, strength: 0.25, footwork: 0.15, agility: 0.1 };
const STOP = { run_stop: 0.4, block_shed: 0.3, strength: 0.3 }, SHED = { block_shed: 0.5, tackling: 0.3, play_rec: 0.2 };
const MOVES = [['speed_rush', 'speed rush'], ['power_moves', 'bull rush'], ['finesse_moves', 'swim move']];
export const rushMove = (p) => [...MOVES].sort((a, b) => (p.r[b[0]] ?? 0) - (p.r[a[0]] ?? 0))[0][1];
const rushSkill = (G, p) => top(G, p, ['speed_rush', 'power_moves', 'finesse_moves', 'blitzing'], 45) * 0.45 + avgMove(G, p) * 0.25 + mix(G, p, { block_shed: 0.15, strength: 0.15 }, 50);

const avgMove = (G, p) => { const k = ['speed_rush', 'power_moves', 'finesse_moves', 'blitzing'].filter((x) => p.r[x] != null); return k.length ? mix(G, p, Object.fromEntries(k.map((x) => [x, 1 / k.length]))) : 50; };   // more than one good move is harder to block

// ---- pass protection ----
// The rusher wins in the end. What the ratings decide is when: about three and a half seconds against an equal, seven or so when a star has
// somebody two stars worse. The quarterback only has as long as the first man to lose, so a clean pocket takes the whole line.
const BEAT = 0.25;
export function setRush(w) {
  const { G, R, O, D, jobs, def, call } = w, duels = [], md = call.mods || {}, free = [];
  w.duels = duels;
  const pair = (o, d, extra = 0) => {
    const edge = rushSkill(G, d.p) - mix(G, o.p, PROTECT) + (o.key === 'RB' ? 4 : 0), move = rushMove(d.p), bull = move === 'bull rush';
    const x = { o, d, move, won: 0, on: false, beat: false, side: Math.abs(d.y - o.y) > 0.5 ? Math.sign(d.y - o.y) : Math.sign(d.y) || (R.chance(0.5) ? 1 : -1),
      rate: BEAT * Math.exp(edge / 27 + R.gauss(0, 0.3)) * (1 + (def.rush || 0) * 0.35) * Math.exp(-(md.protect || 0) * 0.4 - extra), push: clamp(0.5 + (mix(G, d.p, { power_moves: 0.5, strength: 0.5 }, 55) - mix(G, o.p, { anchor: 0.6, strength: 0.4 })) / 40 + (bull ? 0.3 : 0), 0.15, 1.5), wob: R.r() * 6 };
    duels.push(x); return x;
  };
  PAIRS.forEach(([ok, dk]) => { if (jobs[dk].rush) pair(O[ok], D[dk]); else free.push(O[ok]); });
  const extra = ['LB1', 'LB2', 'SS', 'CB2'].filter((k) => jobs[k].rush).map((k) => D[k]);
  for (const b of extra) {
    const helper = free.shift() || (w.rbBlocks ? O.RB : null);   // a lineman with nobody to block, or the back, picks up the blitz
    if (helper) pair(helper, b, helper.key === 'RB' ? -0.12 : 0); else { b.free = true; b.brain = (a) => chaseQb(w, a); }
  }
  free.forEach((o) => { const d = duels.reduce((m, x) => (!m || Math.abs(x.o.y - o.y) < Math.abs(m.o.y - o.y) ? x : m), null); if (d) { d.rate *= 0.62; d.push *= 0.6; } o.brain = () => { o.doing = 'anchor'; steer(o, d.d.x - 0.9, (d.d.y + o.y0) / 2, 0.6, true); }; });   // a double team
  if (w.rbBlocks && !duels.some((x) => x.o === O.RB)) O.RB.brain = () => { O.RB.doing = 'anchor'; const t = nearestFree(w); if (t) steer(O.RB, (t.x + w.O.QB.x) / 2, (t.y + w.O.QB.y) / 2, 0.8, true); else steer(O.RB, w.O.QB.x + 1.9, w.O.QB.y + (O.RB.side || 1) * 1.5, 0.5, true); };
  duels.forEach((x) => { x.o.brain = () => {}; x.d.brain = () => duel(w, x); });
}
const nearestFree = (w) => w.dee.filter((d) => d.free && d.down <= w.t).sort((a, b) => gap(a, w.O.QB) - gap(b, w.O.QB))[0];

function duel(w, x) {
  const { o, d } = x, qb = w.O.QB, t = w.t;
  if (w.phase === 'run' && w.t > (x.until ?? 0)) { x.beat = true; d.brain = (b) => w.pursue(b); o.brain = (b) => downfield(w, b); return; }   // the ball's gone downfield: go get in the way (or go get him)
  if (x.beat) { chaseQb(w, d); if (o.stun <= t && w.phase === 'pocket') { o.doing = 'driven'; steer(o, (d.x + qb.x) / 2, (d.y + qb.y) / 2, 0.75); } return; }
  if (o.down > t) { x.beat = true; d.free = true; return; }
  if (!x.on) {   // the line kicks back into its set while the rush comes off the ball
    const wide = Math.abs(o.y0) > 3 ? Math.sign(o.y0) * 0.7 : 0, back = o.key === 'RB' ? null : -(Math.abs(o.y0) > 3 ? 2.9 : 2.4);
    o.doing = 'set'; d.doing = 'rush';
    if (back != null) steer(o, back, o.y0 + wide + (d.y - o.y0) * 0.2, 0.62, true); else steer(o, d.x - 1, d.y, 0.8, true);
    steer(d, o.x + 0.3, o.y + x.side * 0.35, 0.9);
    if (gap(o, d) < 1.15) { x.on = true; x.t0 = t; w.pose(o, 'punch', 0.26); }
    return;
  }
  // locked up: he works for his edge, the blocker gives ground and keeps himself between his man and the quarterback
  const roll = Math.abs(qb.y - o.y0) > 6 || qb.x > -2.5 ? 1.8 : 1;   // the quarterback left the pocket: the angles are gone
  const late = 1 + Math.max(0, t - 2.5) * 0.5;   // nobody blocks forever: past two and a half seconds even a great blocker starts to give
  x.won += x.rate * roll * late * DT * (0.75 + 0.5 * Math.sin(t * 2.1 + x.wob) ** 2) * (1 + w.R.gauss(0, 0.5));
  const ux = o.x - qb.x, uy = o.y - qb.y, m = Math.hypot(ux, uy) || 1, th = x.side * clamp(x.won, 0, 1) * 1.35, c = Math.cos(th), s = Math.sin(th), nx = ux / m, ny = uy / m;
  const back = m > (x.won > 0.6 ? 2 : 3.6) ? x.push * (0.8 + clamp(x.won, 0, 1) * 0.7) : 0;   // he won't be walked all the way into his quarterback's lap
  drive2(o, o.x - nx * back * 0.33, o.y - ny * back * 0.33 + Math.sin(t * 3 + x.wob) * 0.03, 3);
  drive2(d, o.x + (nx * c - ny * s) * 0.98, o.y + (nx * s + ny * c) * 0.98, 5);
  o.doing = x.push > 0.95 ? 'driven' : 'anchor'; d.doing = x.move === 'bull rush' ? 'bull' : x.won > 0.55 ? (x.move === 'speed rush' ? 'rip' : 'swim') : 'rush';
  if (x.won >= 1) win(w, x);
}
function win(w, x) {   // he's past him
  x.beat = true; x.d.free = true; x.freeAt = w.t; x.o.stun = w.t + 0.35;
  if (x.move === 'bull rush' && w.R.chance(0.3)) w.fall(x.o, 1.4, { back: true }); else w.pose(x.o, 'driven', 0.4);
  addEvent(w.play, 'block', w.t, { off: x.o.id, def: x.d.id, win: 'def', move: x.move, margin: 10 });
}
const drive2 = (b, tx, ty, max) => { const dx = (tx - b.x) / DT, dy = (ty - b.y) / DT, v = Math.hypot(dx, dy), k = v > max ? max / v : 1; b.vx = dx * k; b.vy = dy * k; };   // hand fighting: small, strong steps
export function chaseQb(w, d) { const q = w.O.QB, t = Math.min(0.5, gap(d, q) / d.top); steer(d, q.x + q.vx * t, q.y + q.vy * t, 1); }
// Seconds until the pocket caves in, as it looks from the middle of it: the rusher who's closest to winning, plus how far he still has to go.
export function pocketTime(w) {
  const q = w.O.QB; let s = 9;
  for (const d of w.dee) if (d.free && d.down <= w.t) s = Math.min(s, gap(d, q) / d.top);
  for (const x of w.duels || []) if (x.on && !x.beat && x.d.down <= w.t) s = Math.min(s, (1 - x.won) / (x.rate * (1 + Math.max(0, w.t - 2.5) * 0.5)) + Math.max(0, gap(x.d, q) - 1) / x.d.top);
  return s;
}
export const blockerOf = (w, d) => w.duels?.find((x) => x.d === d)?.o || null;

// ---- run blocking ----
// hole: where the play is supposed to go (y at the line). lean: yards a second of help from the play, the formation and the box.
export function setRunBlocks(w, hole, lean) {
  const { G, R, O, D } = w; w.duels = [];
  PAIRS.forEach(([ok, dk]) => {
    const o = O[ok], d = D[dk], edge = mix(G, o.p, DRIVE) - mix(G, d.p, STOP), side = Math.sign(hole - d.y) || 1, near = Math.abs(d.y - hole);
    const x = { o, d, on: false, side, push: clamp(0.44 + edge / 11 + lean + R.gauss(0, 1.7), -3.6, 3.8), hold: 0.9 * Math.exp(edge / 32 + R.gauss(0, 0.5)) + 0.55 + near * 0.05, wob: R.r() * 6, t0: 0, lost: false, reach: false };
    if (x.push < 0) x.hold = Math.max(0.3, x.hold * Math.exp(x.push * 0.55));   // beaten off the ball: his man is through him in a hurry
    w.duels.push(x); o.brain = () => runDuel(w, x); d.brain = () => { if (x.lost || !x.on) chase(w, d, x); };
  });
  w.hole = hole;
}
function chase(w, d, x) {
  if (w.carrier && (x.lost || w.t > 0.9)) w.pursue(d); else { d.doing = 'rush'; steer(d, x.o.x + 0.2, d.y0, 0.8); }
}
function runDuel(w, x) {
  const { o, d } = x, c = w.carrier || w.O.RB;
  if (x.lost || d.down > w.t) { climb(w, o); return; }
  if (!x.on) { if (!x.fired) { x.fired = true; w.pose(o, 'fireout', 0.34); } o.doing = 'drive'; steer(o, d.x - 0.7, d.y + (x.side * 0.3), 0.75); if (gap(o, d) < 1.2) { x.on = true; x.t0 = w.t; o.tie = d.tie = x; } return; }
  const el = w.t - x.t0, near = Math.hypot(c.x - d.x, c.y - d.y), fade = Math.exp(-el * 0.75);
  // he's driven off the ball (or holds his ground), and slides toward the runner as well as he can
  const slide = clamp(c.y - d.y, -1, 1) * clamp(0.95 - x.push * 0.28, 0.1, 1.5), vx = x.push * fade * (el < 0.12 ? 0.4 : 1);
  d.vx = vx; d.vy = slide * 0.9 + Math.sin(w.t * 4 + x.wob) * 0.12;
  const tx = d.x - 0.92, ty = d.y + x.side * 0.42 * (x.push > 0 ? 1 : -0.6); drive2(o, tx, ty, 5);
  o.doing = x.push > 0.7 ? 'drive' : x.push > -0.4 ? 'seal' : 'driven'; d.doing = x.push > 0.7 ? 'driven' : el > x.hold - 0.35 ? 'swim' : 'block';
  if (x.push > 0.9 && el > 0.45 && Math.abs(d.y - w.hole) > 3.4 && !x.up) { x.up = true; if (w.R.chance(0.6)) { x.lost = true; o.tie = d.tie = null; d.stun = w.t + 0.4; return; } }   // his man's out of the play: up to the next level
  if (el > x.hold || (near < 1.7 && el > x.hold * 0.84)) {   // he sheds it
    x.lost = true; o.tie = d.tie = null; d.stun = w.t + 0.12; o.stun = w.t + 0.35;
    if (x.push > 2.3 && w.R.chance(0.5)) { w.fall(d, 1.5, { back: true }); if (w.R.chance(0.6)) w.fall(o, 0.9, { flat: true }); addEvent(w.play, 'block', w.t, { off: o.id, def: d.id, win: 'off', move: 'pancake', margin: Math.round(x.push * 5) }); }
  }
}
// Done with his man: a lineman works up to the next defender who can get to the ball.
function climb(w, o) { downfield(w, o); }

// A blocker out in space finds the most dangerous man near him and gets in his way for as long as he can hold him.
export function downfield(w, o, first = null) {
  const c = w.carrier; if (!c || c.off !== o.off) return;
  if (o.hitch && (o.hitch.d.down > w.t || w.t > o.hitch.until || (c.x - o.hitch.d.x) * w.dir > 1.2)) { const h = o.hitch; o.hitch = null; o.tie = null; h.d.tie = null; h.d.stun = Math.max(h.d.stun, w.t + 0.1); o.rest = w.t + 0.7; h.d.noBlock = w.t + 1.1; }
  if (o.hitch) { const d = o.hitch.d; o.doing = 'block'; d.doing = 'block'; d.vx = c.vx * 0.25 + o.hitch.push * w.dir; d.vy = clamp(c.y - d.y, -1, 1) * 0.8; const m = Math.hypot(c.x - d.x, c.y - d.y) || 1; drive2(o, d.x + ((c.x - d.x) / m) * 0.92, d.y + ((c.y - d.y) / m) * 0.92, 5.5); return; }
  if (o.rest > w.t) { steer(o, c.x + w.dir * 3, c.y, 0.7); return; }
  const foes = (o.off ? w.dee : w.off); let best = first && first.down <= w.t && !first.tie ? first : null, bs = 1e9;
  if (!best) for (const d of foes) { if (d.down > w.t || d.tie || d.noBlock > w.t) continue; const s = gap(o, d) + gap(d, c) * 0.5 - ((d.x - c.x) * w.dir > -0.5 ? 2 : -4); if (s < bs) { bs = s; best = d; } }
  if (!best) { steer(o, c.x + w.dir * 4, c.y, 0.75); return; }
  const t = Math.min(0.7, gap(o, best) / o.top), bx = best.x + best.vx * t, by = best.y + best.vy * t, m = Math.hypot(c.x - bx, c.y - by) || 1;
  steer(o, bx + ((c.x - bx) / m) * 0.8, by + ((c.y - by) / m) * 0.8, 0.95);
  if (gap(o, best) < 1.15 && best.noBlock <= w.t) {
    const sk = top(w.G, o.p, ['run_block', 'strength', 'catch_traffic', 'tackling'], 45) * 0.8 + 12 - mix(w.G, best.p, best.key.startsWith('D') ? STOP : SHED, 50);
    if (w.R.chance(clamp(0.55 + sk / 60 + (w.hold - 1) * 0.12, 0.2, 0.92))) { o.hitch = { d: best, until: w.t + clamp(0.75 * w.hold * Math.exp(sk / 30 + w.R.gauss(0, w.luck)), 0.3, 1.9 * w.hold), push: clamp(sk / 30, -0.4, 1.4) }; o.tie = best.tie = o.hitch; }
    else { best.noBlock = w.t + 0.8; o.rest = w.t + 0.6; w.pose(o, 'reach', 0.3); }   // he slips it
  }
}
