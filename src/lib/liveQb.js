// The quarterback, live. He drops, works through his reads one at a time, and looks at how open each man really is: could
// any defender get to the spot before the ball does? A good one (Reading Defenses) sees it right; a bad one thinks a covered
// man is open. He feels the rush, climbs or slides or takes off, and gets rid of it when nothing's there. He always
// throws to the man who looks open to him, never to one the play picked in advance.
import { addEvent } from './simReport.js';
import { clamp } from './simCore.js';
import { steer, skill, gap } from './liveWorld.js';
import { ahead } from './liveRoutes.js';
import { throwBall } from './liveThrow.js';
import { drawFlag } from './liveJam.js';
import { pocketTime } from './liveTrench.js';
import { takeOff, betterRun, runForIt, noWay } from './liveScramble.js';
import { clockGoal } from './simClock.js';

const DROP = { quick: [-6.2, 0.85], short: [-6.9, 1.15], medium: [-7.7, 1.45], deep: [-8.2, 1.7] };

export function setQb(w) {
  const { call, O } = w, q = O.QB, [depth, first] = DROP[call.sub] || DROP.short, md = call.mods || {}, under = q.x0 > -3;
  const see = w.r(q, 'vision', 55), arm = w.r(q, 'throw_power', 60);
  Object.assign(q, { depth: Math.max(depth, w.back - 6), first: first + (under ? 0.2 : 0) + (call.pa ? 0.45 : 0) + (call.flea ? 0.75 : 0) + (call.screen ? -0.25 : 0), look: 0.4 - 0.2 * skill(see, 45, 92), noise: 0.35 + (1 - skill(see, 45, 90)) * 2.8, arm, eyes: skill(see, 40, 95), bold: q.p.style === 'gunslinger' ? 1 : 0,
    legs: w.r(q, 'speed', 50) * 0.5 + w.r(q, 'break_sack', 50) * 0.5, order: [...new Set([...(call.read || []), 'WR1', 'WR2', 'TE', 'RB'])].map((k) => O[k]).filter((r) => w.runners.includes(r)), k: 0, at: null, seen: {}, roll: md.rollout ? Math.sign(O[call.read?.[0]]?.y0 || 1) : 0 });
  const s = w.G.s, late = s.quarter === 4 && !s.ot, goal = clockGoal(w.G), up = s.score[s.poss] - s.score[w.G.defSide];
  q.eat = late && up > 0 && goal === 'run' && s.clock <= 150 && s.down < 4;                                  // killing the clock: a sack keeps it running, a throwaway stops it for them
  q.must = s.down === 4 || (up < 0 && late && s.clock <= 6);                                                  // the last chance: throwing it away is the same as losing
  q.quick = !q.must && goal === 'stop' && !s.to[s.poss] && s.clock <= 45 && s.quarter % 2 === 0 && !s.ot;     // no timeouts, clock dying: anything but a sack
  q.brain = think;
}

// How fast a ball of this length travels (yards a second): bullets underneath, and a deep one is still driven. The longer it is, the more his arm decides.
export const pace = (q, d) => clamp(24.2 - Math.max(0, d - 9) * 0.065 + (q.arm - 68) * (0.05 + clamp(d - 14, 0, 20) * 0.004), 17.4, 28);
// Yards of room he'd have when the ball gets there (below 0: a defender is there first).
export function room(w, r, wait = 0.18, blind = false) {   // wait: the time his arm still needs. blind: he doesn't see the man sitting under the route
  const q = w.O.QB; let tf = 0.4, p = [r.x, r.y];
  for (let i = 0; i < 3; i++) { p = ahead(r, tf + wait); tf = Math.hypot(p[0] - q.x, p[1] - q.y) / pace(q, Math.hypot(p[0] - q.x, p[1] - q.y)) + 0.06; }
  p = [Math.min(p[0], w.toGoal + 8.8), clamp(p[1], -25.4, 25.4)];
  let sep = 9, near = 0; const lx = p[0] - q.x, ly = p[1] - q.y, L = Math.hypot(lx, ly) || 1;
  for (const d of w.dee) {
    if (d.down > w.t || d.job == null || d.job.rush) continue;
    const c = Math.min(tf, 0.3), dx = d.x + d.vx * c, dy = d.y + d.vy * c, s = Math.hypot(p[0] - dx, p[1] - dy) - d.top * (0.86 + 0.045 * clamp(tf - 1, 0, 2)) * Math.max(0, tf + wait - 0.34);   // a long ball gives them time to run under it too
    if (s < sep) sep = s; if (s < 2.4) near++;
    const al = ((dx - q.x) * lx + (dy - q.y) * ly) / L, off = Math.abs((dx - q.x) * ly - (dy - q.y) * lx) / L;   // someone sitting in the throwing lane
    if (!blind && al > 2 && al < L - 2.2 && off < 1.5 && L < 24) sep = Math.min(sep, off * 1.1 - 0.5);
  }
  if (near > 1) sep -= 0.8;   // two of them on him
  return { sep, x: p[0], y: p[1], tf, d: L };
}

function think(q, w) {
  const t = w.t; let threat = null; for (const d of w.dee) if (d.free && d.down <= t) { const eta = gap(d, q) / d.top; if (!threat || eta < threat.eta) threat = { d, eta }; }
  if (q.shook) { q.shook = false; if (!w.scramble) flush(q, w, threat); }   // he just tore loose from a sack
  move(q, w, threat);
  if (q.release) { if (t >= q.release.at) { const x = q.release; q.release = null; throwBall(w, x.r, x); } return; }
  if (w.scramble === 'run') { if (q.x > -0.6) w.take(q); return; }
  if (w.scramble && t > (w.flushed ??= t) + 0.2 && takeOff(w, q, bestThrow(q, w))) return;   // out of the pocket: is that open grass?
  // still in it: he feels it closing before anybody's free (a sharp one sooner). Then he looks for a lane, or gets out while he can
  if (!w.scramble && t > q.first && t >= (q.feel || 0)) { q.feel = t + 0.1; q.heat = clamp(1.25 - (pocketTime(w) + w.R.gauss(0, 0.35 - q.eyes * 0.2)), 0, 1); }
  const heat = w.scramble ? 0 : q.heat || 0;
  if (!w.scramble && ((t > q.first + 0.5 && q.k > 1) || heat > 0.25) && takeOff(w, q, bestThrow(q, w))) return;
  if (heat > 0.45 && q.k > 0 && w.R.chance((0.02 + 0.1 * skill(q.legs, 45, 88)) * heat)) flush(q, w, threat || closing(w));
  const hot = threat && threat.eta < 0.3 + 0.3 * q.eyes;
  if (hot && !q.felt) { q.felt = t; w.pressed = threat.d; }
  if (t < q.first && !(hot && t > 0.75)) return;
  // the rush is on him: a hot throw, his legs, the grass, or he eats it
  if (hot) { if (t < (q.nextTry || 0)) return; q.nextTry = t + 0.17; return underFire(q, w, threat); }
  const held = drawFlag(w, q); if (held) { const x = room(w, held); if (!noWay(w, q, x)) return fire(q, w, held, x, true, true); }
  const r = q.order[q.k]; if (!r) { q.k = 0; q.at = null; q.lap = (q.lap || 0) + 1; return; }
  q.at ??= t;
  const wait = r.route.ripe || q.lap ? 0 : 0.7; if (wait && t - q.at < wait) return;
  if (t - q.at < q.look * 0.55 && t > q.first + 0.1) return;
  const look = (q.seen[r.id + (q.lap || 0)] ??= { off: w.R.gauss(0, q.noise), blind: w.R.chance((1 - q.eyes) ** 1.7) }), x = room(w, r, 0.18, look.blind), looks = x.sep + look.off;
  const bar = 0.95 - q.eyes * 0.034 * clamp(x.x - 4, 0, 22) - q.bold * 0.5 - (q.lap || 0) * 0.35 - Math.max(0, t - 1.9) * 1.1 - heat * 0.9 + (x.d > 24 ? (w.call.shot ? 1.7 : 3) + Math.max(0, x.d - 34) * 0.14 : x.d > 19 ? 1.3 : 0) + (r.key === 'RB' ? 0.75 : r.key === 'TE' ? 0.2 : r.key === 'WR1' ? -0.8 : -0.45) + (w.G.s.toGo > 6 && w.G.s.down >= 3 && x.x < w.G.s.toGo - 3 ? 0.5 : 0);
  if (looks > bar && !noWay(w, q, x)) return fire(q, w, r, x);
  if (t - q.at > q.look * (1 - heat * 0.4)) { q.k++; q.at = t; const u = w.R.r(); if (u < 0.36 && Math.hypot(q.vx, q.vy) < 2.2) w.pose(q, u < 0.25 ? 'qbpat' : 'qbhitch', 0.3); }   // on to the next one: he pats the ball, or starts to bring it up and doesn't
  if (t > 2.8 && !w.scramble && w.R.chance(0.11)) flush(q, w, threat);   // it's been too long: he starts to move
  if (t > 3.2 && (w.R.chance((Math.abs(q.y) > 4 ? 0.03 : 0.006) + Math.max(0, t - 3.8) * 0.06) || t > 5.4)) toss(q, w);   // the clock in his head: past four seconds it's time to get rid of it
}

// How many yards the best throw he's got looks like it's worth.
function bestThrow(q, w) { let b = 0; for (const r of w.runners) { const x = room(w, r); if (x.x > w.toGoal + 8 || noWay(w, q, x)) continue; b = Math.max(b, clamp(0.3 + x.sep * 0.24, 0, 0.92) * Math.min(24, x.x + 1.5) - Math.max(0, x.d - 22) * 0.3); } return b; }

function fire(q, w, r, x, hurried = false, bait = false) {   // bait: thrown up for a pass interference call
  if (!bait && betterRun(w, q, x)) return;
  if (!w.readLogged) { w.readLogged = true; addEvent(w.play, 'read', w.t, { qb: q.id, target: r.id, open: w.runners.map((o) => ({ id: o.id, sep: Math.round(Math.max(0, room(w, o).sep) * 10) / 10, depth: Math.round(o.x) })) }); }
  if (x.d > 14 && w.t > 1.9 && !hurried && !q.pumped && w.R.chance(0.13)) { q.pumped = true; addEvent(w.play, 'pump', w.t, { qb: q.id }); w.act('pump', { id: q.id }); const c = w.dee.find((d) => d.man === r); if (c) c.bite = w.t + 0.12 + 0.2 * skill(q.noise, 2, 0.4); q.first = w.t + 0.4; q.at = null; return; }
  q.release = { at: w.t + 0.17, r, hurried, bait }; w.act('windup', { id: q.id });
}

function underFire(q, w, threat) {
  const { R } = w, can = w.runners.filter((r) => r.route.ripe || r.x > 2 || r.key === 'RB').map((r) => ({ r, x: room(w, r) })).filter((o) => !noWay(w, q, o.x)).map((o) => ({ ...o, s: o.x.sep + R.gauss(0, q.noise * 0.95) - Math.max(0, o.x.d - 18) * 0.09 - (o.r.key === 'RB' ? 0.6 : 0) })).sort((a, b) => b.s - a.s)[0];
  if (can && can.s > 0.25 - q.bold * 0.7 - R.r() * 0.6) return fire(q, w, can.r, can.x, true);
  if (q.quick && !w.scramble && R.chance(0.6)) return toss(q, w);
  const run = clamp((q.legs - 38) / 55 + (q.p.style === 'scrambler' ? 0.22 : 0), 0.08, 0.7);
  if (!w.scramble && R.chance(run)) return flush(q, w, threat);
  const out = Math.abs(q.y) > 4.6; if (R.chance(q.must ? 0.85 : out ? 0.48 : 0.1 + skill(w.r(q, 'vision', 55)) * 0.12)) return toss(q, w);
  if (can && R.chance(0.07 + q.bold * 0.16)) fire(q, w, can.r, can.x, true);   // he forces one he shouldn't
}

// The rusher about to win: that's the side he gets away from.
const closing = (w) => { const x = (w.duels || []).filter((o) => o.on && !o.beat).sort((a, b) => b.won - a.won)[0]; return x ? { d: x.d } : null; };

// Out of the pocket: away from the rush, to pass on the move or to take off if the grass is there.
function flush(q, w, threat) {
  w.scramble = 'roll'; q.roll = threat ? (threat.d.y > q.y ? -1 : 1) : w.R.chance(0.5) ? 1 : -1; if (Math.abs(q.y) > 9) q.roll = -Math.sign(q.y) || 1; q.moving = q.roll;
  addEvent(w.play, 'pocket', w.t, { qb: q.id, move: 'escape' });
}
// Getting rid of it, unless that's the wrong thing to do right now. On 4th down (or the last snap) he never does: somebody gets a chance at it, covered
// or not. On 3rd down he gives a man a shot at it too, or keeps the play alive. He only throws it away there when a sack would cost him the field goal or a safety.
function toss(q, w) {
  const s = w.G.s, third = s.down === 3; if (q.release || (q.eat && q.x + s.ballOn > 2)) return;
  if (q.must || third) {
    const all = w.runners.map((r) => ({ r, x: room(w, r) })).filter((o) => o.x.d < 58), ok = all.filter((o) => !noWay(w, q, o.x)), worth = (o) => o.x.sep + (o.x.x >= s.toGo ? 1.5 : 0) - (o.x.x < 1 ? 1 : 0);
    const b = (ok.length || !q.must ? ok : all).sort((m, n) => worth(n) - worth(m))[0];
    if (b && (q.must || worth(b) > 0.4 - q.bold * 0.5)) return fire(q, w, b.r, b.x, true);
    const costly = s.ballOn + q.x < 3 || (s.ballOn >= 60 && s.ballOn <= 72); if (q.must || (!costly && !w.R.chance(0.2))) return;
  }
  q.release = { at: w.t + 0.15, r: null }; w.act('windup', { id: q.id });
}

function move(q, w, threat) {
  const t = w.t, near = threat && threat.eta < 0.62 ? threat.d : null;
  if (w.scramble || (q.roll && t > 0.55)) {
    if (q.gone) { runForIt(w, q); return; }
    if (q.release?.r && Math.sign(q.release.r.y - q.y) !== Math.sign(q.vy)) { steer(q, q.x, q.y, 0.3, true); return; }   // sets his feet to throw it
    steer(q, Math.min(q.x + (w.scramble ? 0.8 : 0.4), -2), clamp(q.y + q.roll * 5, -23, 23), w.scramble ? 0.86 : 0.78); return;
  }
  if (t < q.first - 0.15) { steer(q, q.depth, q.lane, 0.62, true); return; }
  if (near && !q.release) {   // he feels it: steps up under the edge, or slides away from pressure up the middle
    const edge = Math.abs(near.y - q.y) > Math.abs(near.x - q.x) * 0.8 || near.x < q.x; q.slid ??= (addEvent(w.play, 'pocket', t, { qb: q.id, move: edge ? 'step up' : 'slide' }), true);
    if (edge) steer(q, Math.min(-3.6, q.x + 2), q.y - Math.sign(near.y - q.y) * 0.5, 0.55, true); else steer(q, q.x - 0.7, q.y - (Math.sign(near.y - q.y) || 1) * 3, 0.6, true); return;
  }
  steer(q, q.depth + Math.min(1, (t - q.first) * 0.35), q.lane + Math.sin(t * 1.4) * 0.4, 0.25, true);
}
