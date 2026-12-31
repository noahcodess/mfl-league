// What the stands are doing right now, one fan at a time. The home crowd and the visiting fans each have a mood (crowdTake): just watching, making noise before a big snap, cheering, going
// crazy, groaning or stunned. How many of them join in and how hard depends on how big the moment is, and nobody's in step with the fan next to him.
import { YD, yardX } from './fieldLayout.js';
import { POSE as P, CW, CH, FOOT, PEOPLE } from './fanArt.js';

const wave = (t, f, ms) => Math.floor(t / ms + f.ph * 17);
// Returns [pose, how far off his seat]. m: { act, k (0 to 1: how much) }. t: milliseconds.
function fanPose(f, m, t) {
  const k = m.k ?? 0, in_ = f.loud < k * 1.05;
  if (m.act === 'party' && in_) {   // touchdowns and turnovers: jumping up and down, arms up, high fives
    const style = f.ph * 5 % 1, q = ((t + f.ph * 420) % 440) / 440, up = q < 0.6 ? Math.round(Math.sin((q / 0.6) * Math.PI) * (3 + f.loud * 2)) : 0;
    if (style < 0.5) return [up ? P.up : P.wide, up + 2]; if (style < 0.72) return [wave(t, f, 170) % 2 ? P.waveA : P.waveB, 2 + (up >> 1)]; if (style < 0.86) return [wave(t, f, 260) % 3 ? P.fist : P.up, 2 + up]; return [wave(t, f, 120) % 2 ? P.clapA : P.clapB, 2];
  }
  if ((m.act === 'cheer' && in_) || (m.act === 'party' && f.loud < 0.97)) { const s = f.ph * 7 % 1; if (s < 0.55) return [wave(t, f, 140) % 2 ? P.clapA : P.clapB, 2]; if (s < 0.8) return [wave(t, f, 330) % 3 ? P.fist : P.yell, 2]; return [wave(t, f, 300) % 2 ? P.up : P.wide, 2 + (wave(t, f, 300) % 2)]; }
  if (m.act === 'noise' && in_) { const s = f.ph * 11 % 1; if (s < 0.45) return [P.yell, 2 + (wave(t, f, 190) % 2)]; if (s < 0.7) return [wave(t, f, 210) % 2 ? P.waveA : P.waveB, 2]; if (s < 0.85) return [wave(t, f, 150) % 2 ? P.clapA : P.clapB, 2]; return [P.up, 2 + (wave(t, f, 230) % 2)]; }
  if (m.act === 'groan' && in_) return [f.ph < 0.5 ? P.head : f.ph < 0.8 ? P.sad : P.wide, f.ph < 0.5 ? 1 : 0];
  if (m.act === 'sad' && in_) return [f.ph < 0.3 ? P.head : P.sad, 0];
  const b = wave(t, f, 420) % 23; return b === 0 ? [P.clapA, 0] : b === 1 ? [P.clapB, 0] : b < 5 || f.ph > 0.8 ? [P.lean, 0] : [P.sit, b === 9 ? 1 : 0];   // just watching
}

// The fans he's right in front of. reach: going up for him (or the ball). grab: all over him, jumping. boo: letting the visitors have it (their own fans love it).
function closeUp(f, act, d, t) {
  const q = ((t + f.ph * 300) % 360) / 360, hop = Math.round(Math.max(0, Math.sin(q * Math.PI * 2)) * (6 - d * 3));
  if (act === 'reach') return [wave(t, f, 130) % 3 ? P.up : P.wide, 3 + Math.round((1 - d) * 4)];
  if (act === 'grab' && d < 0.17) return [P.up, 4 + hop];   // the one who's got it
  if (act === 'grab') return [wave(t, f, 120) % 4 === 0 ? P.fist : wave(t, f, 120) % 2 ? P.up : P.waveA, 3 + hop];
  if (f.away) return [wave(t, f, 170) % 2 ? P.up : P.clapA, 2 + (hop >> 1)]; const s = f.ph * 9 % 1; return [s < 0.45 ? P.yell : s < 0.75 ? (wave(t, f, 210) % 2 ? P.fist : P.yell) : wave(t, f, 260) % 2 ? P.wide : P.head, 2 + (wave(t, f, 190) % 2)];
}
// Draws the ones the camera can see. sheets: fanArt's. moods: { home, away }. box: { x0, x1, y0, y1 } in the world.
export function drawFans(ctx, fans, sheets, moods, t, box) {
  const q = moods.spot, S = q && box.L && { x: yardX(q.x), y: box.L.mid + q.lat * YD * box.L.q - (q.up || 0) * YD, r: q.r * YD };   // right where a player is celebrating with them (sceneCrowd)
  for (const f of fans) {
    if (f.x < box.x0 || f.x > box.x1 || f.y < box.y0 || f.y > box.y1) continue;
    const d = S ? Math.hypot(f.x + 4 - S.x, (f.y + 4 - S.y) * 1.15) / S.r : 9, [pose, up] = d < 1 && (!f.away || q.act === 'boo') ? closeUp(f, q.act, d, t) : fanPose(f, f.away ? moods.away : moods.home, t);
    ctx.drawImage(f.back ? sheets.back : sheets.front, pose * CW, (f.away ? PEOPLE.home + f.who : f.who) * CH, CW, CH, f.x - 4, f.y - FOOT + 1 - up, CW, CH - (f.back ? 0 : 3));
  }
}
export const WATCHING = { home: { act: 'watch', k: 0 }, away: { act: 'watch', k: 0 } };
