// Fumbles, live. A hit, a punch at the ball, a pile ripping at it or a strip of the quarterback's arm sends it out as hard as it was hit (Hit Power), and then it's a football: it bounces
// funny, sometimes way up. Everybody who sees it goes. Most of them dive on it. A man with nobody near him may pick it up and run, and now and then somebody kicks it or it squirts right
// out from under him. Whoever ends up with it, wherever he's brought down, is how the play ends. Nothing here is decided ahead of time.
import { addEvent } from './simReport.js';
import { clamp, stat } from './simCore.js';
import { DT, WIDE, steer, skill, gap } from './liveWorld.js';
import { take, runner, pursue } from './liveCarry.js';
import { downfield } from './liveTrench.js';

const FALL = 13, side = (w, b) => (b.off ? w.play.off : w.play.def);   // how fast it drops (yards per second, per second)

// After a fumble everybody wraps two hands around it: that team is about half as likely to put it on the ground again for each one it's had today, and for the next few plays nobody on
// either side is loose with it.
export function careful(w, c) { const f = w.G.loose; return f ? 0.5 ** (f[side(w, c)] || 0) * (w.play.n - f.n <= 6 ? 0.25 : 1) : 1; }
const holds = (w, c) => 1 - (w.r(c, 'carrying', 62) - 60) / 80, power = (w, d) => skill(w.r(d, 'hit_power', 55), 42, 92);

// Did this tackle knock it out? how: the kind of tackle (liveTackle). men: how many are on him.
export function jarred(w, d, c, how, men, sack) {
  if (w.fum || w.dir < 0) return false;
  const base = sack ? 0.074 : how === 'hit' ? 0.05 * (0.55 + power(w, d)) : men > 2 ? 0.014 : 0.0054 * (1 + (w.r(d, 'hit_power', 55) - 60) / 70);
  return w.R.chance(careful(w, c) * clamp(base * holds(w, c) * (sack ? 1 : w.reach ? 1.6 : w.stretch ? 1.9 : 1), 0.001, 0.12));
}
// The punch: he goes for the ball instead of the man. It hardly ever works, and going for it on his own usually means he missed the tackle.
export function punches(w, d, c, helped) {
  if (w.fum || w.dir < 0 || w.phase !== 'run' || w.kick || !w.R.chance(helped ? 0.085 : 0.034)) return null;
  const good = w.R.chance(clamp(0.115 * (0.6 + 0.8 * power(w, d)) * holds(w, c) * careful(w, c), 0.012, 0.24)); w.act('punch', { id: c.id, d: d.id, good }); return good ? 'out' : 'missed';
}

// The ball is out. how: 'hit' | 'punch' | 'pile' | 'strip'.
export function fumble(w, d, c, how) {
  const { R, play } = w, t = w.t, h = c.hold, P = power(w, d), men = h ? h.men.map((m) => m.d) : [d], sp = Math.hypot(d.vx, d.vy) || 1, away = Math.atan2(c.y - d.y, c.x - d.x), f = side(w, c);
  let ang, v, up; if (how === 'hit') { ang = Math.atan2(d.vy / sp + Math.sin(away) * 0.5, d.vx / sp + Math.cos(away) * 0.5) + R.gauss(0, 0.6); v = 4.8 + 6 * P + R.r() * 2; up = 2.8 + (2 + 6 * P) * R.r(); } else if (how === 'punch') { ang = away + R.gauss(0, 0.9); v = 3.9 + 4.6 * P + R.r() * 1.6; up = R.chance(0.35) ? 5 + 3.5 * R.r() : 0.5 + 2 * R.r(); }
  else if (how === 'strip') { ang = Math.atan2(d.vy / sp, d.vx / sp) + R.gauss(0, 0.9); v = 3.6 + 4.6 * P + R.r() * 1.6; up = 1.5 + 4.5 * R.r(); } else { ang = R.r() * 6.283; v = 1.6 + R.r() * 2.4; up = 2 + R.r() * 2; }
  const F = (w.fum = { open: true, how, lost: false, spot: w.spot ?? c.x, why: w.phase === 'pocket' || how === 'strip' ? 'sack' : 'down', phase: w.phase, t0: t, forcedBy: d.p, by: d, from: c, path: [], recoveredBy: null, tries: 0 }); w.spot = F.spot;
  addEvent(play, 'fumble', t, { by: c.id, forcedBy: d.id, recoveredBy: null, lost: false, how }); F.ev = play.events[play.events.length - 1]; stat(play, c.p, 'fum'); stat(play, d.p, 'ff');
  w.G.loose = { ...w.G.loose, n: play.n, [f]: (w.G.loose?.[f] || 0) + 1 };
  w.B = { x: c.x, y: c.y, h: how === 'strip' ? 1.7 : 1, vx: Math.cos(ang) * v + c.vx * 0.3, vy: Math.sin(ang) * v + c.vy * 0.3, vh: up }; w.ball.holder = null; w.ball.fly = null; w.carrier = null; w.phase = 'loose'; w.after = null; w.settle = (why) => settle(w, why);
  w.act('loose', { id: c.id, d: d.id, how, v: Math.round(v * 10) / 10, path: F.path });
  c.hold = null; c.dive = null; c.air = false; c.tie = null; const hard = how === 'hit';
  for (const b of w.list) { b.tie = null; b.hitch = null; b.jam = null; b.plan = null; b.sprawl = null; b.wake = t + 0.16 + R.r() * 0.3 + (1 - skill(w.r(b, 'awareness', w.r(b, 'play_rec', 60)), 45, 90)) * 0.2 + Math.min(0.35, gap(b, c) * 0.02); b.brain = (q) => chase(w, q); }
  if (how === 'punch') { c.stun = t + 0.2; c.wake = t + 0.28; d.stun = t + 0.3; d.wake = t + 0.38; for (const m of men) if (m !== d) w.fall(m, 0.9, {}); if (men.some((m) => m !== d)) w.fall(c, 1.1, {}); }
  else { w.fall(c, hard ? 1.7 : 1.2, { back: hard }); for (const m of men) if (m !== d || !hard) w.fall(m, 0.75 + R.r() * 0.45, { back: false }); if (hard) { d.stun = t + 0.45; d.wake = t + 0.5; } }
  w.settled = false; return true;
}

// Where it'll be s seconds from now (near enough to run at).
const ahead = (B, s) => { const k = Math.min(s, 1.1); return [B.x + B.vx * k * 0.72, clamp(B.y + B.vy * k * 0.72, -WIDE, WIDE)]; };
function chase(w, b) {
  const B = w.B; if (w.phase !== 'loose') return; if (b.sprawl) { b.vx = b.sprawl.vx; b.vy = b.sprawl.vy; return; }
  if (w.t < b.wake) { b.vx *= 0.96; b.vy *= 0.96; return; }
  const g = Math.hypot(B.x - b.x, B.y - b.y), [x, y] = ahead(B, g / b.top); steer(b, x, y, b.plan === 'scoop' && g < 2.2 ? 0.72 : 1);
}
// Every step while it's loose: the ball first, then anybody close enough to do something about it.
export function scramble(w) {
  const { R, B, fum: F } = w, t = w.t; if (w.phase === 'pile') { F.path.push(B.x, B.y, 0.2); if (t >= F.until) w.finish('down', { by: null }); return; }
  B.vh -= FALL * DT; B.x += B.vx * DT; B.y += B.vy * DT; B.h += B.vh * DT;
  if (B.h <= 0.12) { B.h = 0.12; if (B.vh < -1.6) { const hop = R.r(); B.vh = -B.vh * (hop < 0.2 ? 0.72 : 0.28 + hop * 0.24); const turn = R.gauss(0, 0.75), c = Math.cos(turn), s = Math.sin(turn), k = 0.58 + R.r() * 0.2, vx = B.vx; B.vx = (vx * c - B.vy * s) * k; B.vy = (vx * s + B.vy * c) * k; } else { B.vh = 0; B.vx *= 1 - DT * 2.4; B.vy *= 1 - DT * 2.4; } }   // it's not a round ball: every bounce goes its own way
  F.path.push(Math.round(B.x * 100) / 100, Math.round(B.y * 100) / 100, Math.round(B.h * 100) / 100); w.ball.x = B.x; w.ball.y = B.y;
  if (Math.abs(B.y) > WIDE || B.x > w.toGoal + 10 || B.x < w.toGoal - 110) { F.oob = true; F.x = B.x; w.finish('oob', { by: null }); return; }
  for (const b of w.list) if (b.sprawl && t >= b.sprawl.until) { lands(w, b); if (w.phase !== 'loose') return; }
  if (t < F.t0 + 0.2) return; const speed = Math.hypot(B.vx, B.vy), near = w.list.filter((b) => b.down <= t && b.stun <= t && b.wake <= t && !b.sprawl && !(b.noBall > t)).map((b) => [Math.hypot(B.x - b.x, B.y - b.y), b]).filter(([g]) => g < 2.6).sort((p, q) => p[0] - q[0]);
  for (const [g, b] of near) {
    b.plan ||= decide(w, b, g, speed);
    if (b.plan === 'scoop') { if (g < 0.8 && B.h < 1.1) { scoop(w, b, speed); if (w.phase !== 'loose') return; } } else if (g < 1.95 && B.h < 1.25) { const dur = 0.2 + g * 0.05, [x, y] = ahead(B, dur); b.sprawl = { until: t + dur, vx: clamp((x - b.x) / dur, -9, 9), vy: clamp((y - b.y) / dur, -9, 9) }; b.air = true; w.act('sprawl', { id: b.id, dur }); }
  }
}
// Pick it up or fall on it? With somebody breathing down his neck he falls on it, and most men fall on it anyway. Late with the lead, everybody does.
function decide(w, b, g, speed) {
  const { G, B } = w, foe = Math.min(...w.list.filter((q) => q.off !== b.off).map((q) => Math.hypot(B.x - q.x, B.y - q.y) / q.top + Math.max(0, q.down - w.t, q.wake - w.t))), room = foe - g / b.top, s = G.s, me = side(w, b), lead = s.score[me] - s.score[me === 'home' ? 'away' : 'home'], late = s.quarter >= 4 && s.clock < 150;
  if (w.play.noStats || (b.off && b !== w.fum.from && fumblerOnly(w)) || (late && lead > 0) || room < 0.32) return w.R.chance(room < 0.32 && !(late && lead > 0) && !w.play.noStats ? 0.03 : 0) ? 'scoop' : 'dive';
  return w.R.chance(clamp((0.36 + (room - 0.32) * 0.95 + (late && lead < 0 ? 0.15 : 0) - speed * 0.02) * ((b.p.weight || 215) > 262 ? 0.6 : 1), 0.05, 0.72)) ? 'scoop' : 'dive';
}
// 4th down, a two-point try, or inside two minutes of either half: a teammate can fall on it, but only the man who dropped it can take it anywhere.
const fumblerOnly = (w) => { const s = w.G.s; return s.down === 4 || w.play.noStats || ((s.quarter === 2 || s.quarter === 4) && s.clock <= 120); };
const hands = (w, b) => skill(w.r(b, 'catching', w.r(b, 'carrying', w.r(b, 'ball_skills', 52))), 35, 92);

function lands(w, b) {
  const { R, B, fum: F } = w, g = Math.hypot(B.x - b.x, B.y - b.y), crowd = w.list.filter((q) => q !== b && (q.sprawl || q.fresh > w.t) && gap(q, b) < 1.7).length; b.sprawl = null; b.air = false; b.fresh = w.t + 0.2;
  if (g < 1.05 && B.h < 1.1 && R.chance(clamp(0.66 + 0.2 * hands(w, b) - Math.hypot(B.vx, B.vy) * 0.03 - B.h * 0.18 - crowd * 0.12 + F.tries * 0.06, 0.2, 0.93))) { w.fall(b, 1.6, { lay: true, ball: true }); b.x = B.x; b.y = B.y; recovered(w, b, 'dive'); return; }
  w.fall(b, 0.95, { lay: true }); F.tries += 1; b.noBall = w.t + 1.1; b.plan = null;
  if (g < 1.05) { const a = R.r() * 6.283, v = 1.6 + R.r() * 3; B.vx = Math.cos(a) * v; B.vy = Math.sin(a) * v; B.vh = 1.5 + R.r() * 2.6; B.h = Math.max(B.h, 0.2); w.act('squirt', { id: b.id }); for (const q of w.list) if (q.down <= w.t) q.plan = null; }   // right through his arms
}
function scoop(w, b, speed) {
  const { R, B, fum: F } = w; w.act('scoop', { id: b.id });
  if (R.chance(clamp(0.72 + 0.22 * hands(w, b) - speed * 0.03 - B.h * 0.1, 0.35, 0.95))) { b.vx *= 0.55; b.vy *= 0.55; recovered(w, b, 'scoop'); return; }
  F.tries += 1; b.noBall = w.t + 0.4; b.plan = null; B.vx = b.vx * 0.75 + R.gauss(0, 1.4); B.vy = b.vy * 0.75 + R.gauss(0, 1.8); B.vh = 1.5 + R.r() * 2; w.act('bobble', { id: b.id });   // kicks it ahead of himself
}
// Somebody has it.
function recovered(w, b, how) {
  const F = w.fum, { play } = w; F.lost = b.off !== F.from.off; F.recoveredBy = b.p; F.got = how; F.x = w.B.x; F.end = b; Object.assign(F.ev, { recoveredBy: b.id, lost: F.lost, got: how, at: Math.round(F.x) });
  if (F.lost) { stat(play, F.from.p, 'fuml'); stat(play, b.p, 'fr'); }
  w.act('recover', { id: b.id, how, lost: F.lost });
  if (how === 'scoop') {
    for (const q of w.list) { q.sprawl = null; q.air = false; q.plan = null; } w.dir = b.off ? 1 : -1; w.intAt = b.x; F.ran = true; b.ran = 0; take(w, b); b.brain = runner;
    for (const q of w.list) if (q !== b) q.brain = q.off !== b.off ? (d) => pursue(w, d) : (o) => downfield(w, o); return;
  }
  w.phase = 'pile'; F.until = w.t + 0.55; w.ball.holder = b;   // everybody still coming lands on top
  let n = 0; for (const q of w.list) if (q !== b && q.down <= w.t && gap(q, b) < 3.2 && n < 4 && w.R.chance(0.7)) { n += 1; const s = 0.18 + n * 0.09; q.brain = (z) => steer(z, b.x, b.y, 1, true); w.act('pileon', { id: q.id, on: b.id, wait: s }); } else if (q !== b) q.brain = (z) => steer(z, b.x + Math.sign(z.x - b.x) * 2.5, b.y + Math.sign(z.y - b.y || 1) * 1.5, 0.45, true);
}

// The whistle after a fumble: where the ball goes, by the book. Everything's in yards from the line of scrimmage, like w.spot.
function settle(w, why) {
  const F = w.fum, goal = w.toGoal, own = goal - 100, r = F.end; w.settle = null; F.open = false; let at = F.oob ? F.x : F.ran ? w.spot ?? w.carrier?.x ?? F.x : F.x;
  if (F.oob) {   // nobody got it: the offense keeps it, but never farther up than where it came out. Out through the end zone it's a touchback (or a safety in his own)
    if (at >= goal) { F.lost = true; F.touchback = true; F.recoveredBy = null; stat(w.play, F.from.p, 'fuml'); } else if (at <= own) F.safety = true; else at = Math.min(at, F.spot);
    Object.assign(F.ev, { oob: true, lost: F.lost });
  } else if (F.lost) { F.td = (F.ran && why === 'td') || at <= own; F.touchback = !F.td && at >= goal; F.ret = F.ran ? Math.max(0, Math.round(F.x - at)) : 0; }
  else { if (r !== F.from && fumblerOnly(w)) at = Math.min(at, F.spot); F.td = (F.ran && why === 'td') || at >= goal; F.safety = !F.td && at <= own; F.ret = F.ran ? Math.round(at - F.x) : 0; }
  Object.assign(F, { at: clamp(at, own, goal), stop: why, fin: w.tackler && F.ran ? w.tackler.id : null }); w.tackler = F.by; w.spot = F.spot; w.dir = 1; w.phase = F.phase; w.carrier = null; Object.assign(F.ev, { ret: F.ret || 0, td: !!F.td });
  return { why: F.why, by: F.by };
}
export const fumbleFilm = (w) => { const F = w.fum; return F ? { how: F.how, got: F.got || null, end: F.end?.id || null, ran: !!F.ran, stop: F.stop, td: !!F.td, lost: F.lost, fin: F.fin, oob: !!F.oob } : null; };

const HOW = { hit: (d) => `${d} blows him up and the BALL IS OUT!`, punch: (d) => `${d} PUNCHES THE BALL OUT!`, pile: (d) => `The ball comes out of the pile! ${d} ripped it loose.`, strip: (d) => `${d} knocks it loose! STRIP SACK!` };
// How the report says it.
export function fumbleText(F) {
  const who = F.recoveredBy?.last, go = `FUMBLE! ${HOW[F.how](F.forcedBy.last)} `;
  if (F.oob) return go + (F.touchback ? 'It rolls out through the end zone: touchback!' : F.safety ? 'It goes out through his own end zone.' : 'It bounces out of bounds.');
  if (F.got === 'scoop') return go + `${who} scoops it up${F.td ? ' and takes it ALL THE WAY!' : F.ret > 0 ? ` and runs it ${F.lost ? 'back' : 'ahead'} ${F.ret} yard${F.ret === 1 ? '' : 's'}.` : '.'}`;
  return go + (F.td ? `${who} falls on it in the end zone! TOUCHDOWN!` : `${who} dives on it${F.touchback ? ' in the end zone. Touchback.' : F.lost ? '!' : ' to keep the ball.'}`);
}
