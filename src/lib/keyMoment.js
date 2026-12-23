// How big is this snap? stakes: how far apart the two teams' chances end up if it works and if it doesn't (coachView), so a 3rd
// and 6 in a tie game late is huge and the same down up 28 is nothing. advice: what the coach's own staff would do (go, fg, punt,
// kneel, spike), shown on a key play. Reads the game, never changes it.
import { view, ours, theirs, worth } from './coachView.js';
import { fourthOptions } from './fourthDown.js';
import { canKneel, kickNow } from './clockStop.js';

export function keyMoment(G) {
  const s = G.s, v = view(G), y = s.ballOn;
  if (s.down === 4) {
    const w = fourthOptions(G), best = Math.max(w.go, w.fg, w.punt), advice = best === w.go ? 'go' : best === w.fg ? 'fg' : 'punt';
    const good = s.ot ? 0.9 : ours(v, v.t - 6, v.lead, Math.min(99, y + s.toGo + 3)), bad = s.ot ? 0.3 : theirs(v, v.t - 6, v.lead, 100 - y);
    const plain = advice === 'punt' && w.punt - w.go > 0.02;                              // everybody in the building knows it's a punt
    return { stakes: plain ? 0 : Math.max(0.03, good - bad), advice, key: !plain && !s.rush };
  }
  if (s.ot) return { stakes: s.down === 3 ? 0.3 : 0.16, advice: null, key: s.down === 3 };
  const good = ours(v, v.t - 6, v.lead, Math.min(99, y + s.toGo + 2)), bad = worth({ ...v, down: s.down + 1 }, Math.max(1, v.t - 6)), stakes = Math.max(0, good - bad);
  return { stakes, advice: canKneel(G) ? 'kneel' : kickNow(G) ? 'fg' : null, key: stakes >= 0.13 && !s.rush };
}
