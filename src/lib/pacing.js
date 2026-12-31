// The pacing director: decides how each play is shown. Blowouts move fast (short huddles, quick whistles, no replays).
// Close games late are cinematic: longer build-up before the snap, an instant
// replay from the same angle zoomed in, and about 15 to 20 seconds from one snap to the next (more only for a key play).
// Tuned so a full game runs about 30 minutes.
// Flags get a close-up with the call. It only changes how the game is shown, never what happens, and it only changes the time between
// plays: a play itself always runs at real speed, never slowed down and never hurried (only a replay, marked REPLAY, is slowed down).
import { replayPlan } from './replayPlan.js';
import { PLAY_CLOCK } from './simClock.js';
import { RUSH_DEAD } from './sceneRush.js';

const MODES = {
  fast: { T0: 3.8, dead: 2.2, replayFor: () => false, gap: 11 },
  normal: { T0: 5.4, dead: 4, replayFor: big, gap: 18 },
  cinematic: { T0: 6.4, dead: 4.6, replayFor: big, gap: 20 },
};
function big(p) {
  const kick = p.events.find((e) => e.type === 'kick');
  return p.result.td || p.result.turnover || p.result.safety || p.kind === 'sack' || p.result.gain >= 15 || p.onside
    || (p.kind === 'fg' && kick?.dist >= 45) || (p.before.down >= 3 && p.result.firstDown) || p.headline === 'NO GOOD'
    || p.events.some((e) => e.type === 'catch' && e.line) || p.events.some((e) => e.type === 'tackle' && e.result === 'broken') || p.events.some((e) => e.type === 'catch' && e.contested && e.result === 'catch');
}
// How tense the moment is: 'fast' (a blowout), 'cinematic' (close and late, overtime, or a tight two-minute drill), or 'normal'.
export function modeOf(play) {
  const b = play.before, diff = Math.abs(b.score.home - b.score.away), q = b.quarter, twoMin = (q === 2 || q === 4) && b.clock <= 120;
  if (diff >= 21 || (q >= 3 && diff >= 17)) return 'fast';
  if (q >= 5 || (q === 4 && diff <= 8) || (twoMin && diff <= 10)) return 'cinematic';
  return 'normal';
}

// Points in a row for whoever scores on play i, before he does: is his team on its way back? (celebrations.js)
export function streakOf(plays, i) {
  const p = plays[i], a = p?.after?.score, b = p?.before.score; if (!a || (a.home === b.home && a.away === b.away)) return 0; const me = a.home > b.home ? 'home' : 'away', foe = me === 'home' ? 'away' : 'home'; let k = i;
  while (k > 0 && plays[k - 1].before.score[foe] === b[foe]) k -= 1; return b[me] - plays[k].before.score[me];
}
// Before the scene is built: { mode, T0 (seconds before the snap), dead (seconds after the whistle), keyPlay }.
export function paceFor(play) {
  const mode = modeOf(play), m = MODES[mode], key = !!play.keyPlay && !play.rush;
  const run = PLAY_CLOCK - (play.clock?.playClockAtSnap ?? 17), T0 = play.coachDelay ? 3 : play.rush === 2 ? Math.max(4.4, Math.min(7, run - RUSH_DEAD)) : play.rush === 1 ? 4.2 : m.T0 + (key ? 1.2 : 0);   // no huddle: whistle to snap in the real 6 to 8 seconds
  return { mode, T0, dead: play.hurry === 2 ? RUSH_DEAD : play.hurry === 1 ? Math.min(2.6, m.dead) : Math.max(m.dead + (play.result.td ? 1 : 0), play.kind === 'fg' || play.kind === 'xp' ? 3.1 : 0), keyPlay: key };
}

// After the scene is built: { replay: a plan (replayPlan) | null, flag: { x, y, text } | null, dur }.
export function shotsFor(S, pace, names = {}) {
  const play = S.play, m = MODES[pace.mode], out = { replay: null, flag: null };
  const flag = play.events.find((e) => e.type === 'flag');
  if (flag) {
    const who = names[flag.on] || S.by[flag.on]?.p;
    out.flag = { x: S.flag?.x ?? S.los, y: S.flag?.y ?? 0, text: `FLAG: ${flag.name}${who ? `, #${who.number ?? ''} ${who.last || who.name || ''}` : ''} · ${flag.lossDown ? 'loss of down' : `${flag.yards} yards`}` };
  }
  let live = S.tEnd + pace.dead;
  if (!play.hurry && m.replayFor(play)) { // the instant replay: follows whatever made the play, quick on the way there and slow when it happens
    const room = m.gap + 4 - (pace.T0 + (S.tEnd - S.T0) + pace.dead + (out.flag ? 2.4 : 0)) + (pace.keyPlay ? 8 : 0);   // keep snap to snap near the limit
    const big = play.result.td || play.result.turnover || play.result.gain >= 20; out.replay = replayPlan(S, play, Math.max(big ? 4.5 : 3.4, Math.min(big ? 6 : 4.4, room + 1)));   // short: in, show it, out. A big one gets a little longer
  }
  out.dur = live + (out.flag ? 2.4 : 0);
  return out;
}
