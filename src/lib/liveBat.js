// Hands in the passing lane. A big man up front who isn't getting home gets his hands up when the ball comes out, and a low throw over a
// tall one can catch a piece of him. It gets swatted into the ground, smothered with both hands, glances off and sails, or pops straight up,
// and a ball that's still in the air belongs to whoever gets under it.
import { addEvent } from './simReport.js';
import { clamp, stat } from './simCore.js';
import { WIDE, steer, skill } from './liveWorld.js';

const ODDS = 0.047;   // a low throw right past an average lineman (tuned to about 2 batted balls for every 100 passes)
const front = (d) => /^D/.test(d.key);

// Is he one of the men the throw has to come out over? (The rush. Everybody else is in coverage and plays the ball in liveThrow.)
export const upFront = (d) => front(d) || !!d.free || d.job == null;

// As it leaves his hand: the ones in the way put their hands up, whether they get a piece of it or not.
export function handsUp(w, q, f) {
  const lx = f.x - q.x, ly = f.y - q.y, L = Math.hypot(lx, ly) || 1; let n = 0;
  for (const d of w.dee) {
    if (n > 1 || !upFront(d) || d.down > w.t || d === w.hurry) continue;
    const al = ((d.x - q.x) * lx + (d.y - q.y) * ly) / L, off = Math.abs((d.x - q.x) * ly - (d.y - q.y) * lx) / L;
    if (al > 1.6 && al < 9 && off < 2 && w.R.chance(0.55)) { n++; w.pose(d, w.R.chance(0.5) ? 'handsup' : 'batreach', 0.5); }
  }
}

// The ball is passing him right now. bh: how high it is. True when he got it.
export function bat(w, d, f, bx, by, bh) {
  const tall = (d.p.height || 75) - 75, legs = skill(w.r(d, 'jumping', w.r(d, 'speed', 55)), 40, 85), p = ODDS * Math.exp(tall / 6) * (0.75 + 0.5 * legs) * clamp((2.95 - bh) / 0.7, 0.25, 1.4);
  if (!w.R.chance(p)) return false;
  const { R } = w, roll = R.r(), how = roll < 0.34 ? 'down' : roll < 0.48 ? 'smother' : roll < 0.76 ? 'up' : 'glance', live = how === 'up' || how === 'glance';
  w.bat = { d, how, t: w.t }; w.act('bat', { id: d.id, how, x: d.x - 0.35, y: d.y, style: how === 'smother' ? 'battwo' : R.chance(0.3) ? 'batreach' : how === 'down' ? 'batswat' : 'batjump' });
  if (!live) { w.phase = 'tip'; w.ball.fly = { ...f, tip: true, dead: true, x: bx - 1, y: by, x0: bx, y0: by, t0: w.t, t1: w.t + 0.4 }; return true; }   // on the ground before anybody can do anything about it
  const lx = f.x - f.x0, ly = f.y - f.y0, L = Math.hypot(lx, ly) || 1, turn = R.gauss(0, 0.5), far = how === 'up' ? R.gauss(0.6, 1.5) : 3.5 + R.r() * 5.5, dur = how === 'up' ? 0.95 + R.r() * 0.5 : 0.5 + far * 0.05;
  const c = Math.cos(turn), s = Math.sin(turn), x = bx + ((lx * c - ly * s) / L) * far, y = clamp(by + ((lx * s + ly * c) / L) * far + (how === 'up' ? R.gauss(0, 1.3) : 0), -WIDE - 1, WIDE + 1), apex = how === 'up' ? 1.9 + R.r() * 1.5 : 0.5 + R.r() * 0.6;
  w.phase = 'tip'; w.ball.fly = { ...f, tip: true, x, y, x0: bx, y0: by, t0: w.t, t1: w.t + dur }; w.act('tip', { x, y, h: 0.75, dur, apex });
  const see = w.t + 0.18; const close = (off) => w.list.filter((b) => b.off === off && b.down <= w.t && Math.hypot(b.x - x, b.y - y) < 8).sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, off ? 1 : 3);
  for (const b of [...close(false), ...close(true)]) { const old = b.brain; b.tie = null; b.brain = (a) => { if (w.t < see + (a.off ? 0.08 : 0)) old?.(a, w); else { a.doing = ''; steer(a, x, y, 1, true); } }; }
  return true;
}

// It's in the air again: somebody comes down with it, or it hits the grass. pick(w, d, f): an interception.
export function tipped(w, pick) {
  const f = w.ball.fly, u = (w.t - f.t0) / (f.t1 - f.t0); w.ball.x = f.x0 + (f.x - f.x0) * u; w.ball.y = f.y0 + (f.y - f.y0) * u; if (u < 1) return; if (f.dead) return fallen(w);
  const near = w.list.filter((b) => b.down <= w.t).map((b) => ({ b, s: Math.hypot(b.x - f.x, b.y - f.y) })).filter((x) => x.s < 1.15).sort((a, b) => a.s - b.s).slice(0, 3);
  if (Math.abs(f.y) < WIDE - 0.2) for (const { b, s } of near) {
    const hands = skill(w.r(b, 'ball_skills', w.r(b, 'catching', 42)), 40, 92); if (b.off) { if (w.R.chance(0.45)) break; continue; }   // his own man gets a hand on it first and knocks it down
    if (w.R.chance((b === w.bat.d ? 0.08 : 0.13) + hands * 0.28 - s * 0.08)) { stat(w.play, w.bat.d.p, 'pd'); w.bat.picked = true; return pick(w, b, f); }
  }
  fallen(w);
}
function fallen(w) {
  const { d, how, t } = w.bat; addEvent(w.play, 'catch', t, { target: w.ball.fly.to.id, def: d.id, result: 'breakup', contested: false, sep: 0, line: how }); w.cover = d; w.finish('breakup', { by: d });
}

// What the announcer says about it. go: "Smith throws for Jones..."
export const batText = (go, d, how) => ({ down: `${go} BATTED DOWN at the line by ${d.last}!`, smother: `${go} ${d.last} gets both hands on it at the line and knocks it down!`, up: `${go} TIPPED at the line by ${d.last}! It hangs in the air... and falls incomplete.`, glance: `${go} ${d.last} gets a piece of it at the line. Incomplete.` })[how];
