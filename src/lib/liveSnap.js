// The snap itself. A center with good Snapping puts it on the quarterback's hands every time. A shaky one sends some of them low or wide: the quarterback has to go get it, and everything
// after that happens late. It never decides a play, it just costs them half a second with the rush coming.
import { addEvent } from './simReport.js';
import { clamp } from './simCore.js';

// How late this snap makes the play, in seconds (0 almost always). Writes a bad one into the film.
export function snapDelay(w) {
  const c = w.O.C, q = w.O.QB, gun = q.x0 < -3, hands = w.r(c, 'snapping', 60);
  if (!w.R.chance(clamp((gun ? 0.011 : 0.004) + (68 - hands) * (gun ? 0.0011 : 0.0004), 0.001, 0.06))) return 0;
  const late = 0.3 + w.R.r() * 0.35; w.badSnap = true; addEvent(w.play, 'snap', 0, { by: c.id, qb: q.id, bad: true }); w.act('pose', { id: q.id, name: 'pickup', hold: late }); return late;
}
