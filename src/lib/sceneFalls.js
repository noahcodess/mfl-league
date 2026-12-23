// Going down. The tackler already has his arms around him (liveHold), so they fall together: driven onto his back with the tackler on top, dragged down
// from behind, pulled over backward, carried forward over the man underneath, tripped up at the ankles, thrown down by one arm, blown up by a big hit, or
// buried under two or three of them. Whoever lands on top is drawn on top (sceneLayers).
import { B, clamp } from './sceneCore.js';
import { holdPose } from './sceneFilm.js';
import { letGo, onTopOf } from './sceneLayers.js';

// Slides him to a spot, easing out.
export const lerpTo = (a, x, y, dur) => { if (!a) return; let t0 = null, x0, y0; a.roll = (s) => { if (t0 == null) { t0 = s.t; x0 = a.x; y0 = a.y; } const u = clamp((s.t - t0) / dur, 0, 1), e = 1 - (1 - u) ** 2; a.x = x0 + (x - x0) * e; a.y = y0 + (y - y0) * e; if (u >= 1) a.roll = null; }; };

// Which fall this is, from how he was being held and which way his weight was going.
export function fallKind(q, S) {
  const u = S.rand();
  if (q.how === 'hit') return u < 0.6 ? 'blowup' : 'lift';
  if (q.how === 'dive') return u < 0.6 ? 'ankles' : 'flip';
  if (q.how === 'low') return u < 0.75 ? 'legs' : 'flip';
  if (q.how === 'arm') return u < 0.6 ? 'sling' : 'roll';
  if (q.how === 'hug') return q.fwd > 0.55 ? (u < 0.7 ? 'over' : 'roll') : q.back || q.fwd < 0.1 ? (u < 0.75 ? 'drive' : 'lift') : ['drive', 'roll', 'over', 'roll'][Math.floor(u * 4)];
  if (q.how === 'back') return q.back ? (u < 0.65 ? 'pull' : 'ride') : u < 0.6 ? 'ride' : u < 0.82 ? 'roll' : 'legs';
  return 'ride';
}

// a: the runner. d: the tackler. tk: how it ended (liveTackle). run: which way the runner was going. by: { id: player on the field }.
export function takeDown(s, a, d, kind, tk, run, by) {
  const up = s.upIn?.[a.id] ?? 1.7, fx = a.x + run * (tk.fwd || 0), more = tk.men.slice(1).map((id) => by[id]).concat(tk.men.length < 2 && tk.help ? [by[tk.help]] : []).filter(Boolean), at = d && Math.sign(a.x - d.x) || run;
  const stay = (p, t) => s.upIn?.[p.id] ?? t;
  for (const p of [d, ...more]) if (p) { letGo(s, p); p.roll = null; p.held = 0; }
  const down = (p, after, o) => { if (p) s.knock(p, stay(p, after), o); }, later = (t, fn) => s.when(s.t + t, fn);
  if (kind === 'blowup') {   // stood straight up and planted
    s.hit = { t: s.t, amp: 2.5 }; holdPose(s, a, 'rocked', 0.34); a.hop = { t0: s.t, dur: 0.36, h: 0.35 }; lerpTo(a, a.x - run * 1.1, a.y, 0.36); later(0.34, () => down(a, up, { back: true, dur: 0.14 }));
    lerpTo(d, a.x - run * 0.8, a.y - 0.25, 0.4); if (d) holdPose(s, d, 'hug', 0.3); later(0.3, () => { down(d, 1.2, { dur: 0.2, face: -run, hug: true }); onTopOf(s, d, a); });
  } else if (kind === 'lift') {   // picked up off his feet
    s.hit = { t: s.t + 0.3, amp: 1.6 }; a.hop = { t0: s.t, dur: 0.44, h: 0.36 }; holdPose(s, a, 'heldB', 0.28); if (d) holdPose(s, d, 'hug', 0.28); lerpTo(a, fx - run * 0.5, a.y, 0.42); lerpTo(d, fx - run * 0.2, a.y - 0.25, 0.42);
    later(0.28, () => { down(a, up, { back: true, dur: 0.2 }); down(d, 1.3, { dur: 0.2, face: -run, hug: true }); onTopOf(s, d, a); });
  } else if (kind === 'drive') {   // chest to chest: walked back and put on his back, the tackler landing on him
    lerpTo(a, fx - run * 0.35, a.y, 0.4); down(a, up, { back: true, dur: 0.36 }); lerpTo(d, fx - run * 0.1, a.y - 0.28, 0.42); down(d, 1.35, { dur: 0.38, face: -run, hug: true }); onTopOf(s, d, a);
  } else if (kind === 'over') {   // his legs win: he falls forward right on top of the man holding him
    lerpTo(a, fx, a.y - 0.22, 0.44); down(a, up, { dur: 0.4, face: run }); lerpTo(d, fx + run * 0.15, a.y + 0.05, 0.4); down(d, 1.7, { back: true, dur: 0.34, face: -run }); onTopOf(s, a, d);
  } else if (kind === 'ride') {   // from behind: rides him down
    holdPose(s, a, 'trip', 0.12); lerpTo(a, fx, a.y, 0.46); later(0.1, () => down(a, up, { dur: 0.34, face: run })); lerpTo(d, fx - run * 0.35, a.y - 0.26, 0.48); later(0.12, () => { down(d, 1.4, { dur: 0.36, face: at, hug: true }); onTopOf(s, d, a); });
  } else if (kind === 'pull') {   // sat down backward: he pulls him over on top of himself
    lerpTo(a, fx - run * 0.5, a.y - 0.2, 0.42); down(a, up, { back: true, dur: 0.38, face: run }); lerpTo(d, fx - run * 0.75, a.y + 0.04, 0.4); down(d, 1.6, { back: true, dur: 0.34, face: at }); onTopOf(s, a, d);
  } else if (kind === 'roll') {   // twisted down: they go over sideways together
    const side = d && d.y > a.y ? 1 : -1; lerpTo(a, fx, a.y + side * 0.9, 0.46); down(a, up, { dur: 0.38, face: run }); lerpTo(d, fx - run * 0.2, a.y + side * 1.15, 0.46); down(d, 1.45, { dur: 0.36, face: at, hug: true });
  } else if (kind === 'sling') {   // one arm, all his weight: slung around and down
    const side = s.rand() < 0.5 ? 1 : -1; holdPose(s, a, 'spin', 0.36); lerpTo(a, fx, a.y + side * 1.3, 0.4); if (d) d.brain = B.to(a.x, a.y + side * 0.5, 2.4); later(0.36, () => { down(a, up, { dur: 0.24 }); down(d, 1.4, { dur: 0.3 }); });
  } else {   // at his feet: 'legs' he's still holding on, 'ankles' a shoestring, 'flip' cut right out from under him
    lerpTo(d, fx - run * (kind === 'flip' ? 0.3 : 0.95), a.y + 0.22, 0.2); down(d, 1.5, { low: true, face: at, dur: 0.1 }); holdPose(s, a, kind === 'flip' ? 'flip' : 'trip', 0.3); if (kind === 'flip') a.hop = { t0: s.t, dur: 0.36, h: 0.4 };
    lerpTo(a, fx + run * 0.3, a.y, 0.46); later(kind === 'flip' ? 0.32 : 0.2, () => down(a, up, { dur: 0.28, back: kind === 'flip' }));
  }
  more.forEach((m, i) => {   // the pile
    holdPose(s, m, 'hug', 0.2); lerpTo(m, fx + (i ? -0.5 : 0.45) * run, a.y - 0.42 - i * 0.16, 0.44 + i * 0.1); if (!i) s.hit ||= { t: s.t, amp: 1.1 };
    later(0.18 + i * 0.12, () => { if (m.hurt) return; down(m, 1.35 - i * 0.2, { dur: 0.32, face: Math.sign(a.x - m.x) || 1, hug: true }); onTopOf(s, m, i ? more[i - 1] : d || a); });
  });
}
