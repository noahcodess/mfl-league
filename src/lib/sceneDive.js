// Dives on the broadcast, straight from the film (liveDive decides them): stretched out flat, one arm reaching for the pylon, over the top of the pile, or a
// lunge at the line. Then how it ends: met in the air and dropped, spun around like a helicopter, dragged by the ankle, or skidding and rolling on the turf.
import { holdPose } from './sceneFilm.js';
import { lerpTo } from './sceneFalls.js';
import { letGo, onTopOf } from './sceneLayers.js';

const AIR = { superman: ['superman', 'superman', 'divearm'], pylon: ['divearm'], over: ['overtop'], lunge: ['lunge', 'divearm'] }, CATCH = { flat: 'layout', one: 'layone', scoop: 'lowscoop' };
const pick = (S, list) => list[Math.floor(S.rand() * list.length) % list.length];

// He leaves his feet with the ball.
export function stageDive(x, c) {
  const a = c.by[x.id]; if (!a) return; const pose = pick(c.S, AIR[x.how] || AIR.superman); a.dove = { pose, how: x.how };
  c.on(x, (s) => { holdPose(s, a, pose, x.dur + 0.5); a.hop = { t0: s.t, dur: x.dur + 0.12, h: x.how === 'over' ? 0.95 : x.how === 'lunge' ? 0.14 : 0.32 }; });
}
// He goes and gets it, all the way out (the catch, the miss and the landing are sceneHands').
export function stageLayout(x, c) {
  const a = c.by[x.id]; if (!a) return; a.laid = CATCH[x.how] || 'layout';
  c.on(x, (s) => { holdPose(s, a, a.laid, x.left + 0.16); if (x.how !== 'scoop') a.hop = { t0: s.t, dur: x.left + 0.16, h: 0.3 }; }, 0.03);
}
// Down on the turf after a layout: he slides a little and either stays there or rolls through it.
export function skid(s, a, run, up = 1.5, far = 0.9) {
  if (!a || a.down) return; const roll = a.laid === 'lowscoop' ? 0 : s.rand() < 0.4; lerpTo(a, a.x + run * far, a.y, 0.34); s.knock(a, s.upIn?.[a.id] ?? up, { out: true, roll, dur: 0.06, face: run }); a.hop = null;
}

export const wasDive = (tk) => !!tk && ['air', 'leg', 'touch'].includes(tk.how);
// The end of a runner's dive. tk.how: 'air' (somebody met him up there), 'leg' (caught by the ankle), 'touch' (he got down on his own and was touched).
export function landDive(s, a, d, tk, run) {
  const up = s.upIn?.[a.id] ?? 1.6, stay = (p, t) => s.upIn?.[p.id] ?? t, fx = a.x + run * Math.max(-0.4, tk.fwd || 0), later = (t, fn) => s.when(s.t + t, fn), u = s.rand(); if (d) { letGo(s, d); d.roll = null; d.held = 0; }
  if (tk.how === 'air' && u < 0.45) {   // hit from the side: he goes around like a helicopter
    s.hit = { t: s.t, amp: 2.2 }; holdPose(s, a, 'copter', 0.5); a.hop = { t0: s.t, dur: 0.5, h: 0.55 }; lerpTo(a, fx, a.y + (u < 0.22 ? 0.9 : -0.9), 0.5); later(0.48, () => s.knock(a, up, { dur: 0.08, face: -run, out: true }));
    if (d) { holdPose(s, d, 'square', 0.3); later(0.28, () => s.knock(d, stay(d, 1.2), { dur: 0.24 })); }
  } else if (tk.how === 'air') {   // stopped cold and dropped straight down, the tackler on top
    s.hit = { t: s.t, amp: 2 }; if (d) { holdPose(s, d, 'hug', 0.24); lerpTo(d, fx + run * 0.25, a.y - 0.22, 0.26); } lerpTo(a, fx - run * 0.35, a.y, 0.28); later(0.1, () => s.knock(a, up, { dur: 0.18, face: run, back: u > 0.8 }));
    later(0.2, () => { if (!d) return; s.knock(d, stay(d, 1.3), { dur: 0.24, face: -run, hug: true }); onTopOf(s, d, a); });
  } else if (tk.how === 'leg') {   // somebody's got his foot: he belly-flops short of where he was going
    if (d) { lerpTo(d, a.x - run * 0.9, a.y + 0.2, 0.16); s.knock(d, stay(d, 1.5), { low: true, dur: 0.1, face: run }); } lerpTo(a, fx, a.y, 0.3); s.knock(a, up, { out: true, dur: 0.12, face: run });
  } else {   // his own landing. The man closest falls on him, or pulls up and touches him down
    skid(s, a, run, up, Math.max(0.35, (tk.fwd || 0) - 0.4)); if (!d) return;
    if (u < 0.5) { lerpTo(d, a.x + run * 0.2, a.y - 0.3, 0.4); holdPose(s, d, 'tackle', 0.3); later(0.26, () => { s.knock(d, stay(d, 1.2), { dur: 0.2, face: run, hug: true }); onTopOf(s, d, a); }); } else { later(0.12, () => holdPose(s, d, 'scoop', 0.36)); }
  }
}
