// Key plays for the defense: the 8 coverages a coach picks from, the ones that make the most sense for the moment first (always some man, some zone and some pressure). He sees the formation
// the offense lined up in, like a real coordinator, but never the play. A key is 'def:front:coverage', and the engine runs exactly that call.
import { DEF_CALLS } from './playbookDefense.js';
import { FORMATIONS } from './playbookFormations.js';
import { dice } from './simCore.js';

export const DEF_SLOTS = 8;
const keyOf = (c) => `def:${c.front}:${c.coverage}`, BY = Object.fromEntries(DEF_CALLS.map((c) => [keyOf(c), c]));
export const kindOf = (c) => (c.blitz ? 'Blitz' : c.cov === 'zone' ? 'Zone' : 'Man');
// The call as the engine wants it (null for the bot, or nothing).
export function defCallByKey(key) { const c = key && BY[key]; if (!c) return null; const { name, cov, blitz, deep, under, box, rush, coverage, front } = c; return { name, cov, blitz, deep, under, box, rush, coverage, front, prevent: !!c.prevent, robber: !!c.robber }; }
export const defOptionOf = (key) => (BY[key] ? { key, name: BY[key].coverage, form: BY[key].front, group: kindOf(BY[key]), tag: BY[key].info, note: null } : null);

// The moment as the defense sees it. play: from the report.
export function defMomentOf(play) {
  const b = play.before, off = play.off, d = off === 'home' ? 'away' : 'home', form = play.call?.form;
  return { defense: true, down: b.down, togo: b.toGo, ballOn: b.ballOn, quarter: b.quarter, secs: Math.round(b.clock ?? 0), lead: b.score[d] - b.score[off], to: b.to?.[d], look: play.call?.look || 'base', form: form && FORMATIONS[form]?.name ? FORMATIONS[form].name : null };
}
// The 8 calls for it. The same moment always gives the same list.
export function defPlayKeys(m) {
  const R = dice(m.down * 7 + m.togo * 131 + m.ballOn * 1009 + m.quarter * 7919 + m.secs * 104729 + 5), toGoal = 100 - m.ballOn, goal = toGoal <= 4, short = m.togo <= 2, long = m.togo >= 8 && m.down >= 2, late = (m.quarter === 2 || m.quarter === 4) && m.secs <= 60, best = new Map();
  for (const c of DEF_CALLS) {
    if (c.prevent && !(late && m.lead > 0 && toGoal > 30)) continue; if ((c.front === 'Goal Line') !== goal && (c.front === 'Goal Line' || c.coverage === 'Goal Line Man')) continue;
    let w = (c.vs?.[m.look] ?? 1) * (goal ? (c.cov === 'zone' ? 0.25 : 1.4) : 1) * (short ? (c.box >= 0.15 ? 1.9 : c.box < -0.1 ? 0.45 : 1) : 1) * (long ? (c.tags.includes('long') ? 1.9 : c.box > 0.1 ? 0.5 : 1) : 1) * (c.blitz ? (long ? 1.1 : 0.9) : 1) * (late && m.lead > 0 && (c.deep || 0) < -0.3 ? 1.7 : 1);
    if (c.front === 'Bear') w *= short ? 1.3 : 0.3; if (c.prevent) w = 3; w *= 0.8 + R.r() * 0.4;
    if (w > (best.get(c.coverage)?.w ?? 0)) best.set(c.coverage, { key: keyOf(c), kind: kindOf(c), w });   // one card per coverage, in the front that fits best
  }
  const pool = [...best.values()].sort((a, b) => b.w - a.w), out = [];
  for (const kind of ['Man', 'Zone', 'Blitz']) out.push(...pool.filter((x) => x.kind === kind).slice(0, 2));
  for (const x of pool) if (out.length < DEF_SLOTS && !out.includes(x)) out.push(x);
  return out.sort((a, b) => b.w - a.w).map((x) => x.key);
}
