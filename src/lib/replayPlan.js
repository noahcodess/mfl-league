// Plans an instant replay like a TV truck would: a touch quicker than real life while nothing is happening, then it eases down as something is about to (the cut that got him open, the
// catch, a broken tackle, the hit) and eases back up. It never jumps from one speed to another: the whole thing is one smooth curve (speedCurve). It starts just before the
// story and gets out right after it. Only replays do this. A live play always runs at real speed.
// A plan: { from, to, focus, who, zoom, quick (the speed in between), beats: [{ t, v (the speed then), a (starts this long before), b (stays this long after) }] }.
import { replayAngle } from './replayAngle.js';
import { pathOf, cutOf, openSince, actsOf } from './replayFilm.js';

const STEP = 0.03, BLUR = 0.3, QUICK = 1.2;   // BLUR: how gradual every change of speed is, in seconds of the play

// The speed at every moment, worked out once: the slow spots, blurred twice so there isn't an edge anywhere. Spots close together melt into one long slow stretch.
function speedCurve(rp) {
  const lo = Math.log(rp.quick), n = Math.ceil((rp.to - rp.from + 3) / STEP), raw = Array.from({ length: n }, (_, i) => { const t = rp.from - 1.5 + i * STEP; return rp.beats.reduce((m, b) => (t >= b.t - b.a - 0.1 && t <= b.t + b.b + 0.1 ? Math.min(m, Math.log(b.v)) : m), lo); });
  const r = Math.round(BLUR / STEP), blur = (l) => { let s = 0; const at = (i) => l[Math.max(0, Math.min(n - 1, i))]; for (let i = -r; i <= r; i++) s += at(i); return l.map((_, i) => { const v = s / (2 * r + 1); s += at(i + r + 1) - at(i - r); return v; }); };
  return { t0: rp.from - 1.5, v: blur(blur(raw)).map(Math.exp) };
}
const curves = new WeakMap(), curveOf = (rp) => { if (!curves.has(rp)) curves.set(rp, speedCurve(rp)); return curves.get(rp); };
export function rateAt(rp, t) { const c = curveOf(rp), q = Math.max(0, Math.min(c.v.length - 1.001, (t - c.t0) / STEP)), i = Math.floor(q); return c.v[i] + (c.v[i + 1] - c.v[i]) * (q - i); }
// How much of a moment is on right now (0 to 1): the camera leans in with it.
export const heat = (rp, t) => { if (!rp.beats?.length) return 0; const low = Math.min(...rp.beats.map((b) => b.v)); return Math.max(0, Math.min(1, (rp.quick - rateAt(rp, t)) / Math.max(0.05, rp.quick - low))); };
export const lengthOf = (rp) => { let s = 0; for (let t = rp.from; t < rp.to; t += 0.02) s += 0.02 / rateAt(rp, t); return s; };   // real seconds it stays up

// The moments worth slowing down for, and how slow: big plays go slower. At most two, plus the finish.
function moments(S, play, ang, key) {
  const big = play.result.td || play.result.turnover || play.result.safety || play.kind === 'sack' || play.result.gain >= 20, slow = big ? 0.52 : 0.6, out = [], add = (t, v, a, b, rank) => { if (t != null) out.push({ t, v, a, b, rank }); };
  const cat = play.events.find((e) => e.type === 'catch'), P = ang.who && pathOf(S, ang.who), end = S.tEnd;
  if (ang.focus === 'route' && P) {   // the cut that did it, just before he came open (or his sharpest one, if he was open the whole way)
    const until = S.tThrow ?? key - 0.6, open = openSince(P, until), cut = cutOf(P, S.T0 + 0.45, open != null && open > S.T0 + 0.9 ? Math.min(until, open + 0.35) : until, 1.2);
    if (cut) add(cut.t, slow + 0.06, 0.12, 0.3, 1);
  }
  if (S.tLoose) { add(S.tLoose, 0.5, 0.2, 0.4, 0); if (S.tGot) add(S.tGot, 0.62, 0.25, 0.2, 1); return out; }   // the ball coming out, then whoever ends up with it
  if (S.tBat) add(S.tBat, slow, 0.15, 0.5, 0); else if (S.tCatch && cat) add(S.tCatch, slow, 0.18, cat.result === 'catch' ? 0.18 : 0.4, 0);
  const runner = play.kind === 'run' || play.scramble ? play.carrier : cat?.result === 'catch' ? cat.target : cat?.result === 'int' ? cat.def : null, after = S.tCatch && play.kind !== 'run' ? S.tCatch : S.T0 + 0.5;
  if (runner) {
    for (const t of actsOf(S, runner, 'broken').slice(-2)) if (t > after) add(t, slow + 0.04, 0.1, 0.2, 1.2);
    const R = pathOf(S, runner), cut = R && end - after > 1.2 ? cutOf(R, after + 0.2, end - 0.6) : null; if (cut && cut.turn > 48) add(cut.t, slow + 0.1, 0.1, 0.2, 2);   // his best cut with the ball
  }
  const last = play.kind === 'sack' || play.result.td; if (last || Math.abs(end - key) > 0.9 || !S.tCatch) add(end, last ? slow : slow + 0.14, 0.2, 0.3, last ? 0 : 3);
  return out.sort((a, b) => a.rank - b.rank).slice(0, 3).sort((a, b) => a.t - b.t);
}

// room: how many real seconds the replay can take. S: the play's scene. Returns the plan, or null if there's no room for a real one.
export function replayPlan(S, play, room = 5) {
  const caught = S.tCatch && play.events.find((e) => e.type === 'catch')?.result === 'catch', big = play.result.td || play.result.turnover || play.result.gain >= 20;
  const key = S.tLoose ? S.tLoose + 0.3 : S.tBat ? S.tBat + 0.15 : caught ? S.tCatch : play.result.td || play.kind === 'sack' ? S.tEnd - 0.2 : S.tEnd - 0.6;
  const ang = replayAngle(S, play, key), run = caught && S.tEnd - S.tCatch > 1.6 && (ang.focus !== 'ball' || play.result.td);   // what he did with it afterwards is part of the story
  const all = moments(S, play, ang, key), to = S.tLoose ? Math.min(S.tEnd + 0.5, play.result.td ? 99 : (S.tGot ?? S.tEnd) + 0.9) : run ? S.tEnd + 0.5 : Math.min(S.tEnd + 0.5, key + 1.2), told = all.filter((b) => b.t < to + 0.1), first = told[0]?.t ?? key;
  const from = Math.max(S.T0 - 0.1, ang.from ?? key - 2.5, Math.min(first, key) - (ang.focus === 'route' ? 1.4 : 2.1)), rp = (o) => ({ focus: ang.focus, who: ang.who, zoom: ang.zoom, from, to, quick: QUICK, beats: told, ...o }); let p = rp();
  const cut = (o) => { p = rp({ from: p.from, to: p.to, quick: p.quick, beats: p.beats, ...o }); }, over = () => lengthOf(p) > room;
  while (over() && p.quick < 1.4) cut({ quick: p.quick + 0.05 });   // tight on time: a little quicker through the quiet parts
  if (over() && run) cut({ to: Math.min(p.to, key + 0.95), beats: p.beats.filter((b) => b.t < key + 1) });
  while (over() && p.beats.length > 1) { const drop = p.beats.reduce((m, b) => (b.rank > m.rank ? b : m)); cut({ beats: p.beats.filter((b) => b !== drop) }); }   // then fewer slow spots
  while (over() && key - p.from > 1) cut({ from: p.from + 0.1 });   // and only then start later
  for (let k = 0; k < 4 && over(); k++) cut({ beats: p.beats.map((b) => ({ ...b, v: Math.min(0.85, b.v * 1.12) })) });
  return lengthOf(p) > room + (big ? 2 : 1.2) || p.to - p.from < 1.1 ? null : p;
}
