// Key plays (offense only): which moments go to the coach, and the 10 plays he picks from. Kicks go on top when they're legal, then plays
// from the real playbook, the most sensible for the moment first (always at least 2 runs and 2 passes, even on 4th & 40).
import { RUNS } from './playbookRuns.js';
import { PASSES } from './playbookPasses.js';
import { playByKey } from './simPlaybook.js';
import { rng } from './sceneCore.js';

export const KEY_PLAY_SLOTS = 10, MAX_KICK = 69;   // the longest field goal anyone gets to try
export const kickDistance = (ballOn) => 100 - ballOn + 17;   // from the spot of the hold (7 back), plus the 10-yard end zone
const lastSecs = (m) => m.quarter === 2 || m.quarter === 4;

// The moment before a snap, from the play report: what the options are picked from (and what the coach sees).
export function momentOf(play) {
  const b = play.before, opp = play.off === 'home' ? 'away' : 'home';
  return { down: b.down, togo: b.toGo, ballOn: b.ballOn, quarter: b.quarter, secs: Math.round(b.clock ?? 0), lead: b.score[play.off] - b.score[opp], to: b.to?.[play.off], advice: play.advice || null };   // to: his timeouts left. advice: what his staff would do
}

// Does this snap go to the coach? The engine measures what's riding on every snap (stakes, keyMoment): how much his chance to win
// swings if it works or doesn't. The bigger it is the surer he gets asked, so it's the snaps that decide games: every real 4th down
// choice, the 3rd downs that matter, most of a close finish and overtime. Never a no-huddle snap (there's no time to ask), an
// obvious punt, or garbage time.
export function isCoachMoment(play) {
  if (!play || play.rush || (!['run', 'pass', 'sack', 'punt', 'fg', 'penalty'].includes(play.kind) && !play.scramble)) return false;   // kickoffs, tries, kneels and spikes aren't his to call
  const m = momentOf(play), big = play.stakes || 0, luck = (((play.n * 7919 + m.quarter * 104729) >>> 0) % 100) / 100;   // the same play always gets the same answer
  if (m.quarter >= 5) return m.down >= 3 || luck < 0.8;
  if (m.down === 4) return big >= 0.03;
  return big >= (m.down === 3 ? 0.048 : 0.07) * (0.8 + 0.5 * luck);
}

// How much sense each play makes right now. need: the yards he has to have.
function weigh(m) {
  const toGoal = 100 - m.ballOn, all = Math.min(m.togo, toGoal), hurry = lastSecs(m) && m.secs < 60 && (m.quarter === 2 || m.lead <= 0);
  const need = m.down <= 2 && !hurry ? Math.ceil(all * 0.55) : all;   // on early downs he only has to stay on schedule
  const kill = m.quarter === 4 && m.lead > 0 && m.secs < 240, lastPlay = lastSecs(m) && m.secs <= 8 && (m.quarter === 2 || m.lead < 0), heave = lastPlay && toGoal > 35 && toGoal < 70;
  const depth = need <= 2 ? { quick: 3, short: 2, medium: 0.8, deep: 0.5 } : need <= 6 ? { quick: 2.2, short: 3, medium: 1.3, deep: 0.7 }
    : need <= 12 ? { quick: 0.7, short: 1.5, medium: 3, deep: 1.5 } : need <= 20 ? { quick: 0.25, short: 0.6, medium: 2.5, deep: 2.6 } : { quick: 0.15, short: 0.35, medium: 1.6, deep: 3.6 };
  const passy = (need <= 1 ? 0.55 : need <= 2 ? 0.8 : need <= 6 ? 1.3 : 2) * (hurry ? 1.6 : 1) * (kill ? 0.6 : 1);
  return (type, p) => {
    const t = (tag) => p.tags.includes(tag), md = p.mods || {};
    if (type === 'run') {
      let w = p.sub === 'sneak' ? (need <= 1 ? 4 : need === 2 ? 1.6 : 0) : p.sub === 'outside' ? 1.3 : 1.5;
      if (need <= 2 && t('short')) w *= 1.7;
      if (toGoal <= 4) w *= t('goal') ? 1.6 : 0.6;
      else if (toGoal <= 20 && t('red')) w *= 1.3;
      if (need >= 7) w *= t('long') ? 2.4 : p.sub === 'outside' ? 1 : 0.5;
      if (kill) w *= t('clock') ? 1.8 : 1.3;
      if (md.qb) w *= 0.6;
      if (md.carrier) w *= need <= 6 && toGoal > 5 ? 0.8 : 0.3;
      return w;
    }
    if (t('hail')) return heave ? 60 : 0;
    let w = md.screen ? (need >= 9 ? 1.9 : 1.1) * (toGoal <= 8 ? 0.2 : 1) : depth[p.sub];
    if (p.sub === 'deep') w *= toGoal < 23 ? 0 : heave ? 2.5 : 1;
    if (p.sub === 'medium' && toGoal < 12) w *= t('red') ? 0.7 : 0.2;
    if (toGoal <= 10) w *= t('goal') ? 2 : t('red') ? 1.5 : 1;
    if (p.concept === 'Fade' && toGoal > 20) w = 0;
    if (hurry) w *= t('hurry') ? 1.8 : md.pa ? 0.3 : 1;
    if (need <= 3 && t('short')) w *= 1.3;
    if (need >= 8 && t('long')) w *= 1.4;
    if (md.pa) w *= need <= 3 ? 1.3 : need <= 10 ? 0.9 : 0.35;
    if (md.flea) w *= hurry || need <= 2 ? 0 : 0.5;
    return w * passy;
  };
}
// Which formation it comes out of tonight: heavy sets for a yard, spread sets when he has to throw.
const HEAVY = ['jumbo', 'hback', 'tight'], SPREAD = ['shotgun', 'gun_trips', 'gun_bunch', 'empty'];
const formFit = (f, need, toGoal) => (HEAVY.includes(f) ? (need <= 2 ? 2.2 : need >= 7 ? 0.25 : 0.8) : SPREAD.includes(f) ? (need >= 6 ? 2 : need <= 2 ? 0.7 : 1.2) : 1) * (f === 'jumbo' && toGoal > 5 && need > 1 ? 0.05 : 1);

// The plays for this moment: a list of keys ('fg', 'punt', 'kneel', 'spike' or a playbook key). The same moment always gives the same list.
export function keyPlayKeys(m) {
  const R = rng(m.down * 7 + m.togo * 131 + m.ballOn * 1009 + m.quarter * 7919 + (m.secs ?? 0) * 104729), toGoal = 100 - m.ballOn, need = Math.min(m.togo, toGoal), out = [];
  const lastSnap = lastSecs(m) && m.secs <= 8 && (m.quarter === 2 || m.lead <= 0);
  if ((m.down === 4 || lastSnap) && kickDistance(m.ballOn) <= MAX_KICK) out.push('fg');
  if (m.down === 4) out.push('punt');
  if (out.length === 2 && (m.advice ? m.advice === 'punt' : kickDistance(m.ballOn) > 60)) out.reverse();   // the sensible kick first
  if (m.down < 4 && m.quarter === 4 && m.lead > 0 && m.secs <= 130) out.push('kneel');
  if (m.down < 3 && lastSecs(m) && m.secs <= 25 && m.secs > 3 && (m.quarter === 2 || m.lead <= 0)) out.push('spike');
  const w = weigh(m), byName = new Map();   // one card per play, in the formation that fits best
  [['run', RUNS], ['pass', PASSES]].forEach(([type, list]) => list.forEach((p) => {
    const name = p.concept || p.name, score = w(type, p), f = formFit(p.form, need, toGoal) * (0.5 + R()), was = byName.get(name);
    if (score > 0 && (!was || f > was.f)) byName.set(name, { key: `${type}:${p.form}:${name}`, type, sub: p.mods?.screen ? 'screen' : p.sub, score, f });
  }));
  const pool = [...byName.values()].map((p) => ({ ...p, score: p.score * (0.75 + R() * 0.5) })), picked = [], n = { run: 0, pass: 0 }, room = KEY_PLAY_SLOTS - out.length;
  while (picked.length < room && pool.length) {
    const left = room - picked.length, owed = ['run', 'pass'].filter((t) => n[t] < 2), must = owed.reduce((a, t) => a + 2 - n[t], 0) >= left;   // hold the last spots for the 2 runs and 2 passes
    const best = pool.filter((p) => !must || owed.includes(p.type)).sort((a, b) => b.score - a.score)[0];
    if (!best) break;
    pool.splice(pool.indexOf(best), 1); picked.push(best); n[best.type] += 1;
    pool.forEach((p) => { if (p.type === best.type && p.sub === best.sub) p.score *= 0.72; });   // a mix, not ten of the same
  }
  const plays = picked.sort((a, b) => b.score - a.score).map((p) => p.key);
  return m.advice === 'go' ? [...plays, ...out] : [...out.sort((a, b) => (b === m.advice) - (a === m.advice)), ...plays];   // best first
}

const SPECIAL = { fg: ['Field Goal', 'Kick'], punt: ['Punt', 'Kick'], kneel: ['Take a Knee', 'Clock'], spike: ['Spike It', 'Clock'] };
const SPECIAL_TAG = { punt: 'Flip the field', kneel: 'Run out the clock', spike: 'Stop the clock' };
const beats = (md) => [['beatsMan', 'man'], ['beatsZone', 'zone'], ['beatsBlitz', 'the blitz']].filter(([k]) => (md[k] || 0) >= 0.2).sort((a, b) => md[b[0]] - md[a[0]])[0]?.[1];
// One option as the coach sees it: { key, name, form, group (Run | Pass | Kick | Clock), tag, note }.
export function optionOf(key, m) {
  if (SPECIAL[key]) return { key, name: SPECIAL[key][0], group: SPECIAL[key][1], tag: key === 'fg' ? `${kickDistance(m.ballOn)}-yard try` : SPECIAL_TAG[key], note: key === 'fg' && kickDistance(m.ballOn) > 58 ? 'Long shot' : null };
  const p = playByKey(key); if (!p) return null;
  const md = p.mods || {}, name = p.concept || p.name, formation = p.concept ? p.name.replace(p.concept, '').trim() : 'Under center';
  const tag = p.type === 'run' ? (md.carrier ? 'Receiver run' : md.qb || p.sub === 'sneak' ? 'QB run' : md.option ? 'Option run' : p.sub === 'outside' ? 'Outside run' : 'Inside run')
    : md.flea ? 'Trick play' : md.screen ? 'Screen' : md.pa ? 'Play action' : md.rollout ? 'Rollout' : { quick: 'Quick pass', short: 'Short pass', medium: 'Medium pass', deep: 'Deep shot' }[p.sub];
  const b = beats(md);
  return { key, name, form: formation, group: p.type === 'run' ? 'Run' : 'Pass', tag, note: b ? `Beats ${b}` : null };
}
// Best first; the first one is marked as the staff's pick when they're sure (advice).
export const keyPlayOptions = (m, keys = keyPlayKeys(m)) => keys.map((k) => optionOf(k, m)).filter(Boolean).map((o, i) => (i === 0 && m.advice ? { ...o, note: 'Staff pick' } : o));

export const TEST_MOMENTS = [
  { down: 4, togo: 4, ballOn: 66, quarter: 4, secs: 161, lead: -4, to: 2, advice: 'go' }, { down: 4, togo: 1, ballOn: 45, quarter: 3, secs: 310, lead: 3 }, { down: 3, togo: 9, ballOn: 58, quarter: 2, secs: 38, lead: 0 },
  { down: 3, togo: 3, ballOn: 97, quarter: 4, secs: 12, lead: -5 }, { down: 4, togo: 8, ballOn: 30, quarter: 4, secs: 95, lead: -7, to: 3, advice: 'punt' }, { down: 4, togo: 40, ballOn: 35, quarter: 3, secs: 200, lead: -3, to: 3, advice: 'punt' },
  { down: 3, togo: 2, ballOn: 52, quarter: 1, secs: 240, lead: 0 }, { down: 2, togo: 8, ballOn: 60, quarter: 4, secs: 10, lead: -2 },
];

const ORD = ['1st', '2nd', '3rd', '4th'];
export const downLine = (m) => `${ORD[m.down - 1]} & ${100 - m.ballOn <= m.togo ? 'Goal' : m.togo}`;
export function momentText(m) {
  const spot = m.ballOn === 50 ? '50' : m.ballOn < 50 ? `Own ${m.ballOn}` : `Opp ${100 - m.ballOn}`, q = m.quarter >= 5 ? `OT${m.quarter > 5 ? m.quarter - 4 : ''}` : `${ORD[m.quarter - 1]} ${Math.floor(m.secs / 60)}:${String(m.secs % 60).padStart(2, '0')}`;
  return `${downLine(m)} · ${spot} · ${q}`;
}
export const leadText = (m) => (m.lead > 0 ? `Up ${m.lead}` : m.lead < 0 ? `Down ${-m.lead}` : 'Tied') + (m.to != null && m.quarter < 5 ? ` · ${m.to} timeout${m.to === 1 ? '' : 's'}` : '');
