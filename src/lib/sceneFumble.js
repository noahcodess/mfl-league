// A fumble on the broadcast, straight from the film (liveFumble decides all of it): the punch or the hit that did it, the ball bouncing exactly the way it really bounced, men laying out
// for it, one squirting through somebody's arms, a man picking it up and running, the pile, and then however that ended.
import { clamp } from './sceneCore.js';
import { holdPose, coast } from './sceneFilm.js';
import { scoreTD } from './sceneScore.js';
import { fallKind, takeDown, lerpTo } from './sceneFalls.js';
import { onTopOf, letGo } from './sceneLayers.js';
import './fumblePoses.js';

const swing = (s) => (s.rand() < 0.6 ? 'peanut' : 'peanutHook');
export const FUMBLE_ACTS = {
  // he goes for the ball instead of the man. Most of the time he gets nothing but air
  punch: (x, c) => { const d = c.by[x.d]; c.on(x, (s) => { letGo(s, d); holdPose(s, d, swing(s), x.good ? 0.42 : 0.36); }, 0.13); if (!x.good) c.on(x, (s) => { const a = c.by[x.id]; if (a && s.ball.holder === a) s.hit = { t: s.t, amp: 0.5 }; }); },
  loose: (x, c) => { c.S.tLoose = c.T0 + x.t; c.on(x, (s) => {
    const a = c.by[x.id], d = c.by[x.d]; s.holds = []; if (a) { a.tucked = true; a.held = 0; }
    s.loose(0, 0, 0); s.ball.twist = 1; s.ball.track = { path: x.path, t0: s.t, dt: c.F.dt, x0: s.ball.x, y0: s.ball.y, at: c.S.at };
    if (x.how === 'punch') { holdPose(s, a, 'lostit', 0.42); s.hit = { t: s.t, amp: 1.2 }; return; }
    s.hit = { t: s.t, amp: 1.4 + x.v * 0.22 }; if (x.how === 'hit' && d && !d.down) holdPose(s, d, 'square', 0.3); if (x.how === 'strip' && d) holdPose(s, d, 'peanutHook', 0.34);
  }); },
  sprawl: (x, c) => c.on(x, (s) => { const b = c.by[x.id]; if (!b) return; b.laid = 'layout'; holdPose(s, b, 'layout', x.dur + 0.06); b.hop = { t0: s.t, dur: x.dur + 0.06, h: 0.34 }; }),
  scoop: (x, c) => c.on(x, (s) => holdPose(s, c.by[x.id], 'pickup', 0.38), 0.12),
  bobble: (x, c) => c.on(x, (s) => holdPose(s, c.by[x.id], 'lostit', 0.36)),
  recover: (x, c) => { c.S.tGot = c.T0 + x.t; c.on(x, (s) => { const b = c.by[x.id]; s.ball.track = null; if (b) s.give(b); }); },
  pileon: (x, c) => c.on({ t: x.t + x.wait }, (s) => { const q = c.by[x.id], b = c.by[x.on]; if (!q || q.down) return; holdPose(s, q, 'dive', 0.14); s.when(s.t + 0.1, () => { s.knock(q, 1.5 + s.rand() * 0.5, { hug: true, dur: 0.24, face: Math.sign((b?.x ?? q.x) - q.x) || 1 }); onTopOf(s, q, b); }); }),
};
// Where the ball is on its way across the grass (sceneCore asks every step).
export function follow(b, t) {
  const T = b.track, n = T.path.length / 3, q = (t - T.t0) / T.dt, i = Math.floor(q), u = q - i, at = (k) => { if (k < 0) return [T.x0, T.y0, 0.9]; const j = Math.min(n - 1, k) * 3, [x, y] = T.at(T.path[j], T.path[j + 1]); return [x, y, T.path[j + 2]]; };
  const p = at(i - 1), w = at(i); b.x = p[0] + (w[0] - p[0]) * u; b.y = p[1] + (w[1] - p[1]) * u; b.h = p[2] + (w[2] - p[2]) * u; b.loose.vx = (w[0] - p[0]) / T.dt; b.loose.vy = (w[1] - p[1]) / T.dt; b.loose.vh = i > 2 && w[2] < 0.13 && p[2] < 0.13 ? 0 : 1; if (!b.loose.vh) b.twist = 0;
}

// How it ended (sceneTackle hands it over when there was a fumble).
export function endFumble(c) {
  const { S, F, dir, by } = c, f = F.fum, tk = f.fin && F.acts.filter((x) => x.kind === 'tackle').pop(), first = F.acts.find((x) => x.kind === 'tackle'), run = f.lost ? -dir : dir, loose = F.acts.find((x) => x.kind === 'loose');
  S.tackler = by[(tk || first || loose)?.d]; if (f.how === 'strip') S.tSack = S.T0 + loose.t; S.star = { a: by[loose?.d], at: S.T0 + (loose?.t || 0) + 0.2 }; if (!f.ran) S.tEnd += 0.3;
  S.when(S.filmEnd, (s) => {
    for (const p of s.actors) if (!p.down) coast(p); else p.roll = null;
    const a = by[f.end]; s.ball.track = null; if (a) s.star = { a, at: s.t };
    if (f.td && a) { scoreTD(s, a, run > 0 ? 100 : 0, run, !f.ran); return; }
    if (tk && by[tk.id] && f.ran) { const d = by[tk.d], kind = fallKind(tk, s); s.tackleKind = kind; takeDown(s, by[tk.id], d, kind, tk, run, by); return; }
    if (f.oob && !a) { s.loose((s.ball.loose?.vx || 0) * 0.7, clamp((s.ball.loose?.vy || 0) * 0.8, -5, 5), 1.4); return; }
    if (f.ran && a) { lerpTo(a, a.x + run * 1.6, a.y, 0.7); }
  });
}
