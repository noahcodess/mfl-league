// The key play computer: how well each play a coach called himself worked out. It asks three things a real film room would. Did it help his team win (the chance to win before the snap against
// the chance after it, next to how much was riding on it)? Did the play do its job (a first down, enough yards for the down, a good kick)? And on 4th down, was going for it, kicking or
// punting the right idea in the first place, lucky or not? Together that's a grade from 0 to 100, and 50 or better is a success. Letting the play clock run out is a 0. Plays he let the bot
// call never count, and neither does one that never got going (somebody jumped before the snap). A defensive call is graded the other way
// around: the worse the play went for the offense, the better.
import { view, worth, ours, theirs, ifItEnded, deepKick, afterTouchdown } from './coachView.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), PASS = 50;
const seen = (s, side, qlen, receiver) => view({ s: { ...s, qlen, to: s.to || { home: 2, away: 2 }, ot: s.quarter >= 5 }, openingReceiver: receiver }, side);

// The chance his team wins once the dust settles.
function afterwards(p, v, qlen, receiver) {
  const a = p.after, r = p.result, end = seen({ ...a, to: p.before.to }, p.off, qlen, receiver), t = end.t, gain = end.lead - v.lead;
  if (r.td && gain >= 6) return t <= 0 ? ifItEnded(end, end.lead + 0.95) : afterTouchdown(v, t);
  if (gain === 3) return t <= 0 ? ifItEnded(end) : deepKick(v, t, end.lead);
  if (gain <= -6) return ours(v, t, end.lead - 1, 26); if (gain === -2) return theirs(v, t, end.lead, 40);
  if (t <= 0) return ifItEnded(end);
  return a.poss === p.off ? worth(end) : theirs({ ...v, t }, t, end.lead, a.ballOn);
}
// Whether the play did what it was called for, 0 to 1.
function job(p, dist) {
  const r = p.result, b = p.before, kick = (p.events || []).find((e) => e.type === 'kick'), need = Math.min(b.toGo, 100 - b.ballOn), g = r.gain || 0;
  if (p.kind === 'fg') return (p.after.score[p.off] - b.score[p.off]) === 3 ? 1 : dist > 57 ? 0.25 : 0;
  if (p.kind === 'punt') { const at = p.after.poss === p.off ? 50 : p.after.ballOn, net = 100 - b.ballOn - at; return p.after.score[p.def] > b.score[p.def] ? 0 : at <= 10 ? 1 : at <= 20 ? 0.85 : clamp((net - 20) / 25); }
  if (p.kind === 'spike') return 0.6; if (p.kind === 'kneel') return p.before.score[p.off] > p.before.score[p.def] ? 1 : 0.2;
  if (r.turnover === 'int' || r.turnover === 'fumble' || r.safety || p.after.score[p.def] > b.score[p.def]) return 0; if (r.td || r.firstDown) return g >= 20 || r.td ? 1 : 0.9;
  return b.down >= 3 ? (b.down === 3 && kick == null && g >= need - 1 && g > 0 ? 0.35 : clamp(g / need) * 0.3) : clamp((g / need) / (b.down === 1 ? 0.45 : 0.6)) * 0.75;
}

// result: a finished game. Returns [{ n, side, play (its name), type, quarter, clock, down, togo, spot, grade, ok, delay }].
export function gradeKeyPlays(result) {
  const plays = result?.plays || [], qlen = plays[0]?.before?.clock || 360, out = [];
  for (const p of plays) {
    if ((!p.coachCall && !p.coachDelay && !p.defCoachCall) || !p.after) continue; const b = p.before, base = { n: p.n, side: p.off, quarter: b.quarter, clock: Math.round(b.clock ?? 0), down: b.down, togo: Math.round(b.toGo), spot: Math.round(b.ballOn) };
    if (p.coachDelay) { out.push({ ...base, play: 'Delay of game', type: 'delay', grade: 0, ok: false, delay: true }); continue; }
    if (p.kind === 'penalty' || !p.call) continue;
    const v = seen(b, p.off, qlen, result.receiver), did = job(p, 117 - b.ballOn), swing = () => afterwards(p, v, qlen, result.receiver) - worth(v), room = Math.max(0.025, (p.stakes || 0) * 0.45), luck = v.ot ? null : swing() / room;
    if (p.defCoachCall) {   // the defense's call: how badly the play went for the offense
      const stop = 1 - did, held = luck == null ? stop : 0.5 - 0.5 * Math.tanh(luck), grade = Math.round(100 * (0.5 * held + 0.5 * stop)); out.push({ ...base, side: p.def, play: p.defCall.coverage || p.defCall.name, type: 'def', spot: 100 - base.spot, grade, ok: grade >= PASS });
    }
    if (!p.coachCall) continue; const type = p.call.type, say = p.call.name || { fg: 'Field goal', punt: 'Punt', kneel: 'Kneel', spike: 'Spike' }[type] || type;
    const won = luck == null ? did : 0.5 + 0.5 * Math.tanh(luck);
    const idea = b.down === 4 && p.advice ? ((['fg', 'punt'].includes(type) ? type : 'go') === p.advice ? 1 : 0.25) : null;
    const grade = Math.round(100 * (idea == null ? 0.5 * won + 0.5 * did : 0.42 * won + 0.4 * did + 0.18 * idea));
    out.push({ ...base, play: say, type: type === 'run' || type === 'pass' ? type : 'kick', grade, ok: grade >= PASS });
  }
  return out;
}
