// What the broadcast tells the booth, several times a second. Nothing about the play on screen is in it until everybody watching has seen it: no play call, no
// result and no hint of how long it lasts. Only the situation before the snap, the clocks, and (once it's over) what happened.
import { flashOf } from './boothFlash.js';
import { slotWindow } from './slotWindow.js';

const PRE = { drive: () => 'Drive summary', fg: (p) => `Field goal bar, ${p.dist} yards`, card: (p, playerOf) => `${playerOf(p.id)?.name} stat card` };

// ended: the final score in words. b: the beat ({ i, post, t, phase }). flash: what flashOf needs. key: useKeyPlay. to: { home, away } timeouts left as the scoreboard shows them.
export function boothSnapshot({ i, total, play, b, T0, faces, score, to, paused, speed, brk, key, pre, pace, intro, marks, flash, sound, cam, playerOf, ended }) {
  const over = b.post, t = b.t ?? 0, done = i >= total, snapped = !done && t >= (T0 ?? 0);
  return {
    i, final: done, paused, speed, brk, key: key.info && { ...key.info, name: snapped ? key.info.name : null }, lock: key.lock, who: key.who, score, to, sound, cam, t: Math.min(t, T0 ?? t), T0,
    clock: faces.clock, playClock: snapped ? null : faces.playClock, snapped: snapped && !over, over, half: marks.half > i,
    play: play && { n: play.n, off: play.off, tryFor: play.kind === 'xp' ? 'Extra point' : play.kind === 'two' ? 'Two-point try' : play.kind === 'kickoff' ? 'Kickoff' : null, before: play.before },
    flash: done ? { id: 'final', word: 'FINAL', line: ended, tone: 'info' } : flashOf({ i, play, over, ...flash }), last: over ? play?.text || null : null,
    pre: pre ? { id: `pre-${i}`, label: PRE[pre.type]?.(pre, playerOf) || 'Ball on tag', window: slotWindow(pre, pace) } : null, intro,
  };
}
