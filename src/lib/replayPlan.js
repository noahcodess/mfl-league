// Plans an instant replay like a TV truck would: it runs quicker than real life while nothing is happening, slows down as something is about to (the cut that got him open, the catch, a
// broken tackle, the hit), then picks back up. Only replays do this. A live play always runs at real speed.
// A plan: { from, to, focus, who, zoom, quick (the speed in between), beats: [{ t, v (the speed then), a (starts this long before), b (stays this long after) }] }.
import { replayAngle } from './replayAngle.js';
import { pathOf, cutOf, openSince, actsOf } from './replayFilm.js';

const EASE = 0.3;   // seconds of the play it takes to slow down or speed back up
const soft = (p) => { const u = Math.max(0, Math.min(1, p)); return u * u * (3 - 2 * u); };

// How much of a moment is on right now (0 to 1), and the speed that makes.
export const heat = (rp, t) => (rp.beats || []).reduce((m, b) => Math.max(m, Math.min(soft((t - (b.t - b.a - EASE)) / EASE), soft((b.t + b.b + EASE - t) / EASE))), 0);
export function rateAt(rp, t) {
  let v = rp.quick;
  for (const b of rp.beats) v = Math.min(v, rp.quick + (b.v - rp.quick) * Math.min(soft((t - (b.t - b.a - EASE)) / EASE), soft((b.t + b.b + EASE - t) / EASE)));
  return v;
}
export const lengthOf = (rp) => { let s = 0; for (let t = rp.from; t < rp.to; t += 0.02) s += 0.02 / rateAt(rp, t); return s; };   // real seconds it stays up

// The moments worth slowing down for, and how slow: big plays go slower.
function moments(S, play, ang, key) {
  const big = play.result.td || play.result.turnover || play.result.safety || play.kind === 'sack' || play.result.gain >= 20, slow = big ? 0.36 : 0.46, out = [], add = (t, v, a, b) => { if (t != null) out.push({ t, v, a, b }); };
  const cat = play.events.find((e) => e.type === 'catch'), P = ang.who && pathOf(S, ang.who), end = S.tEnd;
  if (ang.focus === 'route' && P) {   // the cut that did it, just before he came open (or his sharpest one, if he was open the whole way)
    const until = S.tThrow ?? key - 0.6, open = openSince(P, until), cut = cutOf(P, S.T0 + 0.45, open != null && open > S.T0 + 0.9 ? Math.min(until, open + 0.35) : until, 1.2);
    if (cut) add(cut.t, slow + 0.08, 0.2, 0.42);
  }
  if (S.tBat) add(S.tBat, slow, 0.25, 0.7);
  else if (S.tCatch && cat) add(S.tCatch, slow, 0.3, cat.result === 'catch' ? 0.28 : 0.6);
  if (ang.focus === 'ball' && S.tThrow) add(S.tThrow, 0.75, 0.15, 0.12);   // the release
  const runner = play.kind === 'run' || play.scramble ? play.carrier : cat?.result === 'catch' ? cat.target : cat?.result === 'int' ? cat.def : null, after = S.tCatch && play.kind !== 'run' ? S.tCatch : S.T0 + 0.5;
  if (runner) {
    for (const t of actsOf(S, runner, 'broken').slice(-3)) if (t > after) add(t, slow + 0.06, 0.14, 0.24);
    const R = pathOf(S, runner), cut = R && end - after > 1.2 ? cutOf(R, after + 0.2, end - 0.6) : null; if (cut && cut.turn > 48) add(cut.t, slow + 0.14, 0.14, 0.24);   // his best cut with the ball
  }
  if (play.kind === 'sack' || play.result.td) add(end, slow, 0.35, 0.5); else if (Math.abs(end - key) > 0.9 || !S.tCatch) add(end, slow + 0.16, 0.22, 0.4);
  return out.sort((a, b) => a.t - b.t);
}

// room: how many real seconds the replay can take. S: the play's scene. Returns the plan, or null if there's no room for a real one.
export function replayPlan(S, play, room = 9) {
  const caught = S.tCatch && play.events.find((e) => e.type === 'catch')?.result === 'catch';
  const key = S.tBat ? S.tBat + 0.15 : caught ? S.tCatch : play.result.td || play.kind === 'sack' ? S.tEnd - 0.2 : S.tEnd - 0.6;
  const ang = replayAngle(S, play, key), run = caught && S.tEnd - S.tCatch > 1.6 && (ang.focus !== 'ball' || play.result.td);   // what he did with it afterwards is part of the story
  const rp = { focus: ang.focus, who: ang.who, zoom: ang.zoom, from: Math.max(S.T0 - 0.2, ang.from ?? key - 2.4), to: run ? S.tEnd + 0.5 : Math.min(S.tEnd + 0.5, key + 1.4), quick: 1.45, beats: moments(S, play, ang, key) };
  rp.beats = rp.beats.filter((b) => b.t > rp.from - 0.1 && b.t < rp.to + 0.1);
  while (lengthOf(rp) > room && rp.quick < 1.95) rp.quick += 0.15;   // tight on time: hurry through the quiet parts first
  if (lengthOf(rp) > room && run) { rp.to = Math.min(rp.to, key + 1.4); rp.beats = rp.beats.filter((b) => b.t < rp.to); }
  for (let k = 0; k < 5 && lengthOf(rp) > room; k++) rp.beats = rp.beats.map((b) => ({ ...b, v: Math.min(1, b.v * 1.14) }));
  while (lengthOf(rp) > room && rp.to - rp.from > 1.2 && ang.focus !== 'route') rp.from += 0.1;   // and only then start later (never on a route: how he got open is the point)
  return lengthOf(rp) > room + 1.5 || rp.to - rp.from < 1.2 ? null : rp;
}
