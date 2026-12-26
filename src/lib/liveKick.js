// Kickoffs and punts, live. The ball goes up, everybody runs, and what happens next is up to them: cover men stay in their lanes
// and close on the catch, the return team drops back and picks them up one by one, and the returner reads the grass and
// goes (or waves for a fair catch when somebody is about to be on top of him). He's down wherever they really get him.
import { clamp, top } from './simCore.js';
import { World, WIDE, steer, skill, gap } from './liveWorld.js';
import { downfield } from './liveTrench.js';
import { runner, pursue } from './liveCarry.js';
import { contact } from './liveTackle.js';
import { squeeze } from './liveBounds.js';

const row = (n, w) => Array.from({ length: n }, (_, i) => -w / 2 + (w * i) / Math.max(1, n - 1));
const LANES = [-22, -16.5, -11, -6, 6, 10, 14, 18, 22.5];   // nobody lines up where the kicker comes through
const keyed = (list, name) => Object.fromEntries(list.map((x, i) => [`${name}${i + 1}`, x]));

// kick: { x, y (where it comes down), hang, toGoal (yards from the kick to the goal line it's headed for), at (when it's kicked),
// hold (how long a block out in space lasts), run (how fast the returner is moving as he catches it), roll (seconds it bounces), slip (how much harder a man at full speed in the open is to bring down) }.
function world(G, play, off, def, spots, kick) {
  const w = new World(G, play, { ...spots, jobs: {}, toGoal: kick.toGoal }, { off, def }); w.kick = kick; w.dir = -1; w.phase = 'kick'; w.land = kick.at + kick.hang; w.intAt = kick.x; w.ret = w.D.RET; w.carrier = w.ret; w.hold = kick.hold; w.luck = 0.7; w.pursue = (d) => pursue(w, d); return w;
}
const soon = (w) => w.land - w.t;

// Down his lane as fast as he can go, squeezing in toward the ball, then under control so the first cut doesn't lose him.
function cover(w, b, lane, from) {
  b.brain = () => {
    if (w.phase === 'run') { w.pursue(b); return; }
    if (w.t < from) return; const c = w.ret, g = gap(b, c);
    if (w.kick.down && w.t > w.land - 0.6 && b === (w.first ||= nearest(w))) { steer(b, w.kick.x + (w.t > w.land ? w.kick.down.roll : 0), w.kick.y, 0.9, true); return; }   // he's going to down it
    if (w.phase === 'fair' || w.phase === 'dead') { steer(b, c.x - 2.5, c.y + Math.sign(b.y - c.y || 1) * 1.6, 0.6, true); return; }
    if (g < 9) { b.doing = 'breakdown'; steer(b, c.x - 2.1, c.y + clamp(b.y - c.y, -1.8, 1.8), 0.85, true); return; }   // he can't touch him before the ball gets there
    const k = clamp((b.x - b.x0) / Math.max(10, c.x - b.x0), 0, 1); steer(b, b.x + 6, lane + (c.y + (lane - c.y) * 0.32 - lane) * k * k, 0.98);
  };
}
const nearest = (w) => w.off.filter((b) => b.key !== 'K' && b.down <= w.t).sort((a, b) => Math.hypot(a.x - w.kick.x, a.y - w.kick.y) - Math.hypot(b.x - w.kick.x, b.y - w.kick.y))[0];
// The return team: back up in front of the ball, find your man, get in his way.
function wall(w, b, man, depth, from = 0) {
  b.brain = () => {
    if (w.phase === 'run' || (man && w.t > from + 0.5 && gap(b, man) < 3.4 && man.x < b.x + 1.5)) { downfield(w, b, b.used ? null : man); b.used ||= !!b.hitch; return; }
    if (w.phase === 'fair' || w.phase === 'dead') { steer(b, b.x + b.vx * 0.2, b.y, 0.2); return; }
    if (w.t < from) return; const goal = Math.min(depth, man ? man.x + 11 : depth); steer(b, Math.max(Math.min(b.x0 + w.t * 1.7, depth + 3), goal), man ? man.y * 0.75 + w.ret.y * 0.25 : b.y0, 0.86, true);
  };
}
// Under it: he drifts to where it's coming down and catches it moving forward. One he can't or shouldn't field he lets go: he never
// leaves the field for it, he pulls up beside it (at the end line or the sideline if it's going out) and waves it off with both arms.
function under(w, r) { r.brain = () => { const left = soon(w); if (w.phase === 'dead') { const { x, y } = w.kick, side = Math.sign(y) || 1, wide = Math.abs(y) > WIDE; steer(r, Math.min(x + (wide ? 0.6 : 1.4), w.toGoal + 8.9), wide ? side * (WIDE - 1.6) : y - side * 1.7, 0.8, true); if (!r.used && left < 0.45 && gap(r, w.kick) < 9) { r.used = true; w.act('waveoff', { id: r.id }); } return; } if (left > 0.75) steer(r, Math.min(w.kick.x + 2.6, w.toGoal + 8.6), w.kick.y, 0.7, true); else steer(r, w.kick.x - 1.2, w.kick.y, w.phase === 'fair' ? 0.12 : w.kick.run); }; }

function go(w) {
  while (!w.over && w.t < 20) {
    w.step(); if (w.over) break;
    if (w.phase === 'run') { contact(w); continue; }
    if (w.t < w.land) continue;
    if (w.phase === 'dead') { if (w.t > w.land + w.kick.roll && (!w.kick.down || w.t > w.land + w.kick.roll + 2 || spotGap(w) < 0.7)) downed(w); continue; }
    w.give(w.ret); if (w.phase === 'fair') { w.spot = w.kick.x; w.finish('fair'); break; }
    const r = w.ret; w.phase = 'run'; r.brain = runner; r.lane = null; r.next = 0; r.start = [r.x, r.y]; r.tk = w.t + 0.12; r.sharp = true;
    r.see = (1 - skill(top(w.G, r.p, ['vision', 'run_after_catch', 'elusiveness'], 58), 48, 88)) * 3.4 + 0.2;
  }
  if (!w.over) { w.spot = w.ret.x; w.finish('down', { by: null }); }
  if (!w.G.opts?.noFilm) { w.play.film = { ...w.film(), scored: w.out.why === 'td', why: w.out.why, forced: !!w.out.forced, from: w.kick.from, land: [w.kick.x, w.kick.y], tKick: w.kick.at }; }
  return w;
}
const spotGap = (w) => (w.first ? gap(w.first, { x: w.kick.x + w.kick.down.roll, y: w.kick.y }) : 9);   // how far the first man there still has to go
// The coverage downs it. If the man who got there first had been out of bounds, that's illegal touching.
function downed(w) {
  const m = w.kick.down && w.first; if (m && spotGap(w) < 1.2) { w.act('downed', { id: m.id }); if (m.out) w.play.foul = { kind: 'touch', by: m.id, t: w.t }; }
  w.finish('dead');
}
const boot = (w, by) => w.act('boot', { id: by.id, x: w.kick.x, y: w.kick.y, h: w.phase === 'kick' || w.phase === 'fair' ? 0.8 : 0.12, dur: w.kick.hang, apex: w.kick.apex, dead: w.phase === 'dead', roll: w.kick.down?.roll ?? 1.5 });
// Yards he brought it back, who got him, and where it leaves them (yards from their own goal line).
function result(w) {
  const K = w.O.K, by = w.tackler || null, yards = Math.round(w.kick.x - w.spot), ballOn = Math.round(w.kick.toGoal - w.spot), saved = by === K && yards >= 25;
  return { why: w.out.why, td: w.out.why === 'td', fair: w.out.why === 'fair', yards: w.out.why === 'td' ? Math.round(w.kick.x - (w.kick.toGoal - 100)) : yards, ballOn, tackler: by?.p || null, saved };
}

// off: the kickoff unit. def: the kick return unit. dead: 'touchback' | 'oob' when nobody will field it.
export function liveKickoff(G, play, off, def, { x, y, hang, toGoal, from, dead = null }) {
  const cov = off.players.filter((p) => p !== off.kicker).slice(0, 9), ret = def.players.filter((p) => p !== def.returner).slice(0, 9), front = row(5, 34), back = row(4, 26);
  const w = world(G, play, { K: off.kicker, ...keyed(cov, 'COV') }, { RET: def.returner, ...keyed(ret, 'BLK') }, { off: { K: [-0.4, -0.3], ...keyed(cov.map((_, i) => [-0.7, LANES[i]]), 'COV') }, def: { RET: [Math.min(x + 3, toGoal + 8.6), y * 0.6], ...keyed(ret.map((_, i) => (i < 5 ? [12, front[i]] : [34, back[i - 5]])), 'BLK') } }, { x, y, hang, toGoal, from, at: 0, apex: 13, run: 0.5, hold: 2.9, slip: 17, roll: dead ? 0.5 : 0 });
  if (dead) w.phase = 'dead'; boot(w, w.O.K); under(w, w.ret);
  const men = w.off.filter((b) => b !== w.O.K), free = [...men].sort((a, b) => a.y - b.y);
  men.forEach((b) => { b.vx = b.top * 0.74; cover(w, b, b.y0, 0); });
  w.dee.filter((b) => b !== w.ret).forEach((b, i) => { b.mark = free.splice(free.reduce((m, f, k) => (Math.abs(f.y - b.y) < Math.abs(free[m].y - b.y) ? k : m), 0), 1)[0]; wall(w, b, b.mark, i < 5 ? x - 26 : x - 15); });
  const K = w.O.K; K.vx = 4; K.brain = () => { if (w.phase === 'run' && gap(K, w.ret) < 26) w.pursue(K); else steer(K, Math.min(x - 34, 16), w.ret.y * 0.35, 0.5, true); };   // the last man back
  return { ...result(go(w)), w };
}

// off: the punt unit. def: the punt return unit. dead: nobody will field it (out of the end zone, a shank, downed deep). roll: seconds it bounces. down: { roll } (yards), when the
// coverage is going to down it.
export function livePunt(G, play, off, def, { x, y, hang, toGoal, dead = null, roll = 1, down = null }) {
  const men = off.players.filter((p) => p !== off.punter).slice(0, 9), them = def.players.filter((p) => p !== def.returner).slice(0, 9), line = row(7, 11.5), at = 1.95;
  const w = world(G, play, { K: off.punter, ...keyed(men.slice(0, 2), 'GUN'), ...keyed(men.slice(2), 'PL') }, { RET: def.returner, ...keyed(them.slice(0, 7), 'PR'), ...keyed(them.slice(7), 'JAM') },
    { off: { K: [-14, 0], GUN1: [-0.8, -19], GUN2: [-0.8, 19], ...keyed(men.slice(2).map((_, i) => [-1.2, line[i]]), 'PL') }, def: { RET: [Math.min(x + 3, toGoal + 2), clamp(y * 0.4, -10, 10)], ...keyed(them.slice(0, 7).map((_, i) => [1.2, line[i] * 1.12]), 'PR'), JAM1: [1, -19.4], JAM2: [1, 19.4] } }, { x, y, hang, toGoal, at, apex: 15, run: 0.05, roll, down, hold: 0.25, slip: 2 });
  const P = w.O.K, R = w.R; w.act('snap', { id: P.id, dur: 0.6 }); under(w, w.ret);
  P.brain = () => { if (w.t < at - 0.55) return; if (w.t < at + 0.2) { steer(P, P.x0 + 2.6, 0, 0.35); return; } if (w.phase === 'run' && gap(P, w.ret) < 24) w.pursue(P); else steer(P, 4, w.ret.y * 0.3, 0.4, true); };
  for (let i = 1; i <= 7; i++) {   // the line holds its blocks until it's gone, then everybody runs
    const o = w.O[`PL${i}`], d = w.D[`PR${i}`]; if (!o) continue; const out = at + 0.05 + R.r() * 0.3, stay = i % 2 === 0 || i === 1, lane = o.y0 * 2.1;
    if (d) { o.tie = d.tie = { i }; }
    const run = () => {}; cover(w, o, lane, out); const later = o.brain; o.brain = (b) => { if (w.t >= out) { if (o.tie && !o.hitch) o.tie = null; later(b, w); return; } run(); o.doing = 'anchor'; if (d && gap(o, d) < 1.4) steer(o, d.x - 0.95, d.y, 0.4, true); else steer(o, -2, o.y0, 0.4, true); };
    if (d) { wall(w, d, stay ? o : null, x - 13 - (i % 3) * 4, at + 0.25); const after = d.brain; d.brain = (b) => { if (w.t >= at + 0.25) { if (d.tie && !o.hitch && !d.hitch) d.tie = null; after(b, w); return; } d.doing = w.t < 0.5 ? 'rush' : 'bull'; steer(d, Math.max(o.x + 0.95, -2.6 - w.t * 0.5), o.y, 0.45, true); }; }
  }
  [1, 2].forEach((n) => {   // the gunners, and the men trying to hold them up at the line
    const g = w.O[`GUN${n}`], j = w.D[`JAM${n}`]; if (!g) return; const e = j ? w.r(j, 'press', w.r(j, 'strength', 50)) * 0.5 + w.r(j, 'speed', 55) * 0.5 - (w.r(g, 'release', 50) * 0.4 + w.r(g, 'speed', 60) * 0.6) : -30, held = clamp(0.5 + e / 26 + R.gauss(0, 0.55), 0.25, 3);
    const wide = R.chance(0.35), side = Math.sign(g.y0); cover(w, g, wide ? side * 25.2 : g.y0 * 0.86, 0);   // some get outside of their man, up the sideline const free = g.brain; g.brain = (b) => { if (j && w.t < held) { g.doing = 'press'; steer(g, g.x + 3, g.y0 + Math.sin(w.t * 7 + n) * 1.2, 0.34); return; } free(b, w); };
    if (j) { wall(w, j, g, x - 6, 0); const chase = j.brain; j.brain = (b) => { if (w.t < held) { j.doing = 'press'; steer(j, g.x + 1.1, g.y, 0.5); return; } if (w.phase !== 'run' && !j.hitch) { downfield(w, j, g); return; } chase(b, w); }; }
  });
  let kicked = false, read = false;
  w.after = () => {
    if (w.phase !== 'run' && w.t > at) squeeze(w, [w.O.GUN1, w.O.GUN2].filter(Boolean), w.dee, 8);
    if (w.t >= 0.6 && !w.held) { w.held = true; w.give(P); }
    if (!kicked && w.t >= at - 0.001) { kicked = true; if (dead) w.phase = 'dead'; w.ball.holder = null; boot(w, P); }
    if (kicked && !read && !dead && soon(w) < 0.85) {   // who's going to be on him when it gets here?
      read = true; const left = soon(w), room = Math.min(...w.off.filter((b) => b.down <= w.t && !b.tie).map((b) => (gap(b, w.ret) - 1.2) / b.top - left)), brave = (w.R.gauss(0, 0.14) + (skill(w.r(w.ret, 'elusiveness', 60), 50, 95) - 0.5) * 0.12);
      if (room + brave < 0.12) { w.phase = 'fair'; w.act('wave', { id: w.ret.id }); }
    }
  };
  return { ...result(go(w)), w };
}
