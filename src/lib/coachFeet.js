// Where a head coach is on his sideline and what he's doing there. He works his way up and down with the ball: near the line of scrimmage before the snap, sometimes a few yards behind it for
// a better angle, following the play while it's going and jogging when it breaks a long way. He never leaves the team area. In between he paces (more when it's close and late), hides his
// mouth behind the play sheet to call one in, claps, points, or puts his hands on his head. It only watches the game: nothing he does here changes a play.
import { BOX, EDGE } from './benchPlan.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), LOW = BOX[0] + 1.5, HIGH = BOX[1] - 1.5;
// Arm angles for each thing he does (the officials' numbers, refSprite: left shoulder, elbow, right shoulder, elbow). u: seconds into it.
export const GESTURES = {
  stand: () => [9, 2, 9, 2], hips: () => [40, -82, 40, -82], folded: () => [16, -104, 20, -97], chin: () => [16, -104, 26, -140], sheet: () => [9, 0, 30, -146], radio: () => [34, -150, 9, 0], knees: () => [18, -16, 18, -16],
  clap: (u) => { const w = 9 * Math.abs(Math.sin(u * 9)); return [30 + w, -104 - w, 30 + w, -104 - w]; }, point: (u, d) => (d > 0 ? [9, 0, 86 + 3 * Math.sin(u * 5), 0] : [86 + 3 * Math.sin(u * 5), 0, 9, 0]),
  head: () => [116, 84, 116, 84], what: (u) => [58 + 6 * Math.sin(u * 4), 26, 58 + 6 * Math.sin(u * 4), 26], up: (u) => [166 + 4 * Math.sin(u * 7), 4, 166 + 4 * Math.sin(u * 7), 4], pump: (u) => { const w = Math.abs(Math.sin(u * 7)); return [14, -20, 60 + 70 * w, 110 - 80 * w]; }, wave: (u, d) => (d > 0 ? [9, 0, 120 + 40 * Math.sin(u * 7), 30] : [120 + 40 * Math.sin(u * 7), 30, 9, 0]),
};
const GOOD = ['clap', 'pump', 'clap'], GREAT = ['up', 'pump', 'up'], BAD = ['hips', 'what', 'folded'], AWFUL = ['head', 'what', 'head'];

export function newCoach(seed) { let s = (seed * 2654435761) >>> 0 || 9; const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; return { rand, x: 50, d: EDGE + 0.4, v: 0, go: 0, dir: 1, ges: 'hips', at: 0, clock: 0, next: 1, play: null, spot: 0 }; }

// c: his state. dt: seconds. g: { n (which play), t, T0, tEnd, los, ball (yard line), dir (the way the offense is going), mine ('off' when his team has the ball), down, feel (how good the play was for him), since
// (seconds since that), stress (0 to 1) }.
export function stepCoach(c, dt, g) {
  if (c.play !== g.n) { c.play = g.n; const r = c.rand(); c.spot = r < 0.55 ? (c.rand() - 0.6) * 3 : r < 0.85 ? -3.5 - c.rand() * 3.5 : 2 + c.rand() * 3; c.told = null; if (!c.seen) { c.seen = true; c.x = clamp(g.los + c.spot * g.dir, LOW, HIGH); } }
  c.clock += dt; c.next -= dt; const live = g.t > g.T0 && g.t < g.tEnd, hot = g.feel && g.since >= 0 && g.since < 1.2 + Math.abs(g.feel) * 2.6;
  let want = g.los + c.spot * g.dir; if (live || g.t >= g.tEnd) { const far = g.ball - want; if (Math.abs(far) > 5) want = g.ball - Math.sign(far) * 4; }
  if (!live && !hot && g.stress > 0.35) want += Math.sin(c.clock * 0.8) * 2.4 * g.stress;   // pacing
  want = clamp(want, LOW, HIGH); const gap = want - c.x, far = Math.abs(gap), top = far > 11 ? 5.2 : far > 4 ? 2.5 : 1.35;
  if (c.moving ? far < 0.35 : far > 1.1) c.moving = !c.moving; const v = c.moving ? Math.sign(gap) * Math.min(top, far * 2.2 + 0.4) : 0; c.v += (v - c.v) * Math.min(1, dt * 5); c.x = clamp(c.x + c.v * dt, LOW, HIGH); c.go += Math.abs(c.v) * dt; if (Math.abs(c.v) > 0.3) c.dir = Math.sign(c.v);
  c.d += ((live ? EDGE + 0.15 : EDGE + 0.55 + 0.4 * Math.sin(c.clock * 0.37)) - c.d) * Math.min(1, dt * 1.5);
  const pose = (k, len) => { if (c.ges !== k) { c.ges = k; c.at = c.clock; } c.next = len; }, any = (a) => a[Math.floor(c.rand() * a.length)];
  if (hot && c.told !== g.n) { c.told = g.n; const s = Math.abs(g.feel); pose(any(g.feel > 0 ? (s > 0.75 ? GREAT : GOOD) : s > 0.75 || (s > 0.45 && g.stress > 0.6) ? AWFUL : BAD), 1 + s * 2.6); }
  else if (c.next <= 0) {   // nothing big going on: whatever a coach does right now
    if (live) pose(any(['knees', 'stand', 'hips']), 2); else if (g.t < g.T0 && g.T0 - g.t > 1.2) pose(g.mine === 'off' ? any(['sheet', 'sheet', 'radio', 'point', 'hips']) : g.down >= 3 ? any(['clap', 'wave', 'point', 'chin']) : any(['folded', 'chin', 'radio', 'hips', 'point']), 1.4 + c.rand() * 2); else pose(any(g.stress > 0.7 ? ['head', 'folded', 'chin'] : ['folded', 'hips', 'stand', 'chin']), 1.6 + c.rand() * 2);
  }
}
// How tense it is for him: close, late and behind is the worst.
export function stressOf(b, side) { if (!b) return 0.2; const d = b.score[side] - b.score[side === 'home' ? 'away' : 'home'], late = b.quarter >= 5 ? 1 : b.quarter === 4 ? 0.85 : b.quarter === 2 && (b.clock ?? 999) < 120 ? 0.55 : 0.3; return clamp(late * (Math.abs(d) <= 8 ? 1 : Math.abs(d) <= 16 ? 0.7 : 0.35) + (d < 0 ? 0.12 : 0), 0, 1); }
