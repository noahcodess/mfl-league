// Zone coverage, live. Both linebackers, both corners and the safety all drop, and they play it like real teams do: pattern matching.
// Everybody gets to his spot with his eyes on the quarterback, then takes the receiver who comes into his area and runs with him. They pass
// receivers off to each other as they cross, so two men never chase one while another runs free. Whoever has nobody to
// cover helps under the deepest route or leans where the quarterback is looking. Zone Coverage and Play Recognition decide
// how fast each one sees it. Also here: the free safety, the robber and the spy behind man coverage.
import { clamp } from './simCore.js';
import { steer, gap } from './liveWorld.js';

const past = (r, lag) => { const h = r.hist, n = h ? h.length / 4 : 0; if (!n) return [r.x, r.y, r.vx, r.vy]; const i = Math.max(0, n - 1 - Math.round(lag * 20)) * 4; return [h[i], h[i + 1], h[i + 2], h[i + 3]]; };
const DEEP = 12;

// d: a defender with a spot to drop to (d.job.zone). eye: how well he sees it, 40 to 95. feel: how much this play stretches a zone.
export function setZone(w, d, eye, feel) {
  d.slow = clamp(0.15 - (eye - 60) / 170 + feel * 0.05, 0.03, 0.38); d.read *= 0.45;   // his eyes are on the quarterback, so he breaks on a throw sooner
  d.brain = d.job.spy ? spy : d.job.free ? helper : drop; d.mate = null;
  if (!d.job.free && !d.job.spy) (w.zones ||= []).push(d);
}

// Who has who. Every tenth of a second the closest fits are paired off, one receiver each. A deep man never lets the deepest one go.
function match(w) {
  if (w.zoneAt === w.n || w.n % 2) return; w.zoneAt = w.n; const all = [];
  for (const d of w.zones) {
    if (d.down > w.t) { d.mate = null; continue; } const [zx, zy] = d.job.zone, deep = zx >= DEEP;
    for (const r of w.runners) {
      const [x, y, vx, vy] = past(r, d.slow), px = x + vx * 0.5, py = y + vy * 0.5, dy = Math.abs(py - zy), up = px > 8.5 || (vx > 4.5 && x > 4) || (vx > 2.5 && w.t < 1.4);
      if (deep ? !up || dy > 13.5 : dy > 13 || (px > zx + 12 && d.mate !== r) || px > zx + 18) continue;
      all.push({ d, r, c: (deep ? dy * 0.8 - px * 0.35 : dy * 0.75 + Math.abs(px - zx) * 0.35 + (px > zx + 5 ? 4 : 0) + (px < 1 ? 2 : 0)) + gap(d, r) * 0.5 - (d.mate === r ? 2.6 : 0) });
    }
  }
  all.sort((a, b) => a.c - b.c); const got = new Set(), had = new Set();
  for (const d of w.zones) d.next = null;
  for (const { d, r } of all) if (!d.next && !got.has(r) && !had.has(d)) { d.next = r; got.add(r); had.add(d); }
  if (w.t > 1) for (const r of w.runners) {   // somebody's still alone: the closest spare man comes and gets him, a deep one too if nobody is behind him
    if (got.has(r) || r.x < -3) continue; let best = null, bs = 15;
    for (const d of w.zones) { if (d.next || d.down > w.t) continue; const s = gap(d, r) - (d.mate === r ? 2 : 0); if (s < bs) { bs = s; best = d; } }
    if (best) { best.next = r; got.add(r); }
  }
  for (const d of w.zones) d.mate = d.next;
}

function drop(d, w) {
  const t = w.t, [zx, zy] = d.job.zone, deep = zx >= DEEP, q = w.O.QB, end = w.toGoal + 7;
  if (t < d.bite) { d.doing = 'shuffle'; steer(d, d.x - 1, d.y, deep ? 0.25 : 0.55); return; }
  if (t > 0.45) match(w); const r = d.mate;
  if (!r || (!deep && t < 0.6)) {   // getting to his spot, then helping
    let x = Math.min(zx, w.toGoal + 6), y = zy;
    if (t > 1.1) {
      const eyes = q.order?.[q.k], far = w.runners.reduce((m, a) => (a.x > (m?.x ?? 7) && Math.abs(a.y - zy) < 15 ? a : m), null);
      if (deep) { x = Math.min(Math.max(x + (t - 1.1) * 2.6, (far?.x ?? 0) + 3), w.toGoal + 6); if (far) y += (far.y - zy) * 0.45; }
      else if (far) { x = Math.min(far.x - 2.4, zx + 9); y += clamp(far.y - zy, -11, 11) * (t > 1.6 ? 0.9 : 0.55); }   // under the deep one, so he's sandwiched
      else if (eyes) y += clamp(eyes.y - zy, -7, 7) * 0.5;
    }
    d.doing = Math.hypot(d.x - x, d.y - y) > 0.7 ? 'backpedal' : 'shuffle'; steer(d, x, y, t < 1.2 ? 0.84 : 0.74, true); return;
  }
  const [x, y, vx, vy] = past(r, d.slow), px = x + vx * d.slow * 0.85, py = y + vy * d.slow * 0.85;
  if (deep && (r.x > 7 || (vx > 3 && r.x > 3) || t < 1)) {   // over the top of him: gives ground while there's room, then turns and runs with him
    const cush = d.x - r.x, room = (r.x < 9 ? 5.6 : 4.4) + clamp((r.top - d.top) * 1.2, 0, 1.8); if (cush > room + 0.4 && vx > 2.4) { d.doing = 'backpedal'; steer(d, Math.min(d.x + 3, end), zy + (py - zy) * 0.9, clamp(vx / d.top - (cush - room) * 0.15, 0.06, 0.66)); return; }
    steer(d, Math.min(px + (vx > 3 ? 3 : 0.5) + vx * 0.26, end), py + vy * 0.2, 1); return;
  }
  const near = gap(d, r) < 2.2, high = vx > 3 && px > zx; d.doing = near && Math.abs(vy) < 2 && vx < 2 ? 'shuffle' : '';   // underneath: on his hip, between him and the quarterback
  steer(d, Math.min(px + (high ? 0.4 : -0.35) + vx * 0.16, end), py + (q.y - py) * 0.04 + vy * 0.18, 1, !high && !near);
}

// Behind man coverage. The deep one stays over the deepest route and slides to whoever's man is beaten; underneath he robs the middle.
function helper(d, w) {
  const t = w.t, [zx, zy] = d.job.zone, q = w.O.QB, end = w.toGoal + 7;
  if (t < d.bite) { d.doing = 'shuffle'; steer(d, d.x - 1, d.y, 0.3); return; }
  if (zx < DEEP) {
    let best = null, bs = 8; for (const r of w.runners) { const [x, y, vx, vy] = past(r, d.slow), px = x + vx * 0.5, py = y + vy * 0.5, s = Math.abs(py - zy) * 0.7 + Math.abs(px - zx) * 0.6; if (px > 2 && px < 16 && Math.abs(py) < 11 && s < bs) { bs = s; best = [px, py]; } }
    if (best && t > 0.7) steer(d, best[0] - 0.8, best[1] + (q.y - best[1]) * 0.08, 0.9, true); else { d.doing = 'shuffle'; steer(d, zx, zy + clamp((q.order?.[q.k]?.y ?? 0) * 0.25, -3, 3), 0.7, true); }
    return;
  }
  const on = d.job.on && w.O[d.job.on]; let far = null, fs = -1e9, sum = 0, wy = 0;
  for (const r of w.runners) {
    const [x, y, vx, vy] = past(r, d.slow), px = x + vx * 0.6, py = y + vy * 0.6, m = w.dee.find((b) => b.man === r), beat = m ? clamp(px - m.x, 0, 4) : 2.5, s = px + beat * 2.2 + (r === on ? d.job.lean ?? 9 : 0) - Math.abs(py - d.y) * 0.15;
    if (px < 7 && r !== on) continue; const k = Math.exp(s / 5); sum += k; wy += py * k; if (s > fs) { fs = s; far = [px, py, vx, vy, r]; }
  }
  const hold = Math.min(Math.max(zx, d.x) + (t > 1 && t < 2.4 ? 1.4 : 0.4), w.toGoal + 6);
  if (!far) { d.doing = 'backpedal'; steer(d, hold, zy, 0.66, true); return; }
  const [px, py, vx, vy, r] = far, y = sum ? wy / sum : py, sure = t > 1.5 || r === on || px > 13;
  if (d.x > r.x + 5.5 + clamp((r.top - d.top) * 2, 0, 4) && t < 2.2) d.doing = 'backpedal';
  steer(d, Math.min(Math.max(px + (r === on ? 3.2 : 4.4) + clamp((r.top - d.top) * 1.8, 0, 3.4) + vx * 0.2, zx - 3), end), sure ? y + (py - y) * 0.6 + vy * 0.2 : y * 0.55, d.doing ? 0.7 : 1);
}

// The spy: the quarterback is his man. He mirrors him from a few yards off and closes the second he takes off.
function spy(d, w) {
  const q = w.O.QB, go = w.scramble || (q.x > -4 && w.t > 1.6);
  if (go) { const t = Math.min(0.6, gap(d, q) / d.top); steer(d, Math.max(q.x + q.vx * t, -1), q.y + q.vy * t, 1); return; }
  d.doing = 'shuffle'; steer(d, 4, clamp(q.y * 0.8, -9, 9), 0.7, true);
}
