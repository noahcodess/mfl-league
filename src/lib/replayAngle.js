// Instant replay angles. The camera is always the same 2D side view, so an "angle" is what the replay follows and how
// tight it is: the ball (a great throw), the receiver from the snap (he came open: it shows how), the defender the
// whole way (a pick, a breakup, a sack), or the runner (a big run, broken tackles). Picked per play with some chance in it,
// so the same kind of play doesn't always get the same replay. A receiver who was wide open always gets his route shown.
import { pathOf, openSince } from './replayFilm.js';

const ZOOM = { ball: 1.5, route: 1.4, defender: 1.55, runner: 1.5 };
const ev = (p, type) => p.events.filter((e) => e.type === type);

// A steady 0-1 number per play and salt, so a rewind picks the same angle (never touches the scene's own dice).
const roll = (n, salt) => { let h = (n * 2654435761 + salt * 40503) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h >>> 0) / 4294967296; };

// Returns { focus, who, from, zoom } (from: when the replay should start, if the angle needs more than the moment itself).
export function replayAngle(S, play, key) {
  const r = roll(play.n, 7), cat = ev(play, 'catch')[0], thr = ev(play, 'throw')[0], sack = ev(play, 'pressure').find((e) => e.kind === 'sack');
  const tackles = ev(play, 'tackle'), broken = tackles.filter((e) => e.result === 'broken').length, made = tackles.find((e) => e.result === 'made');
  const pick = (focus, who, from) => ({ focus, who, from, zoom: ZOOM[focus] });
  if (S.tLoose) return { ...pick('ball', null, S.tLoose - 1.7), zoom: 2 };   // a fumble: how it came out, and who got it
  if (cat?.line) return pick('defender', cat.def, key - 1.5);   // batted at the line: the man who got his hands up
  if (cat?.result === 'int' || cat?.result === 'breakup') return r < 0.75 ? pick('defender', cat.def, S.tThrow ? S.tThrow - 0.9 : key - 2.4) : pick('ball', null, S.tThrow ? S.tThrow - 0.7 : undefined);
  if (sack) return r < 0.7 ? pick('defender', sack.by, S.T0 - 0.1) : pick('ball', null);
  if (made && play.result.gain < 0 && play.kind === 'run') return r < 0.6 ? pick('defender', made.def, key - 2.2) : pick('ball', null);
  if (cat?.result === 'catch') {
    const P = pathOf(S, cat.target), gap = Math.min(cat.sep ?? 0, 9), since = P && S.tThrow ? openSince(P, S.tThrow) : null, tight = cat.contested || gap < 0.9;
    if (P && !tight && (gap >= 3 || since != null) && gap >= 1.8 && (gap >= 3 || r < 0.8)) return pick('route', cat.target, S.T0 - 0.15);   // he came open: follow him from the snap, never the quarterback
    if ((tight || (thr?.air ?? 0) >= 20) && r < 0.7) return pick('ball', null, S.tThrow ? S.tThrow - 0.8 : undefined);   // the throw (and the catch in traffic)
    if (broken || play.result.gain - (thr?.air ?? 0) >= 12) return pick('runner', cat.target, key - 1);   // what he did after the catch
    return r < 0.5 ? pick('ball', null, S.tThrow ? S.tThrow - 0.8 : undefined) : pick('runner', cat.target, key - 1.6);
  }
  const hand = ev(play, 'handoff')[0];
  if (hand && (broken || play.result.gain >= 12 || play.result.td)) return pick('runner', hand.to, S.T0 + 0.1);   // the whole run, from the handoff
  return pick('ball', null);
}
