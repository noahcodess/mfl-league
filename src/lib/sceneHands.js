// The ball in the air on the broadcast, and how it ends, straight from the film: in stride, over the shoulder, high-pointed,
// scooped off the grass, one-handed, laid out for, dropped, knocked away, picked off or out of reach the way it really was.
import { holdPose } from './sceneFilm.js';
import { stageBat } from './sceneBat.js';

const HOW = { 'in stride': 'hands', 'over the shoulder': 'shoulder', contested: 'highpoint', 'one-handed': 'onehand', diving: 'layout' };
export function stageHands(c) {
  const { S, F, dir, by } = c, thr = F.acts.find((x) => x.kind === 'throw'); if (!thr) return;
  const end = F.acts.find((x) => x.t > thr.t && ['catch', 'miss', 'drop', 'breakup', 'pick'].includes(x.kind)), to = by[thr.to], tT = c.T0 + thr.t, tC = end ? c.T0 + end.t : tT + thr.dur;
  S.tThrow = tT; if (!thr.away) S.tCatch = tC; const [x, y] = S.at(thr.x, 0), yy = thr.y; S.catchAt = [x, yy];
  const who = !end || end.kind === 'miss' ? null : ['breakup', 'pick'].includes(end.kind) ? by[end.id] : to;
  const bat = F.acts.find((q) => q.kind === 'bat'); if (bat) return stageBat(c, thr, bat);   // knocked down at the line (sceneBat)
  S.when(tT, (s) => s.throwBall(x, yy, thr.h, Math.max(0.1, thr.dur), thr.apex, (ss) => { if (thr.away || !end) ss.loose(dir * 4, Math.sign(yy) * 2, 2); else if (ss.ball.holder == null) ss.ball.wait = true; }, { to: who, wobble: !!thr.wob }));
  if (!end) return;
  const hop = (a, h, d = 0.5) => { if (a) a.hop = { t0: tC - d / 2, dur: d, h }; };
  if (end.kind === 'catch') {
    const how = end.type === 'in stride' && end.h > 2 ? 'highpoint' : end.type === 'in stride' && end.h < 0.6 ? 'scoop' : HOW[end.type] || 'hands', up = how === 'highpoint' || how === 'onehand';
    if (up) hop(to, 0.42); S.when(tC - (up ? 0.24 : 0.3), (s) => holdPose(s, to, how, how === 'layout' ? 0.5 : 0.56));
    if (end.type === 'diving') S.when(tC + 0.12, (s) => s.knock(to, 1.2, { dur: 0.16 }));
    const d = by[end.d]; if (d) { if (up) hop(d, 0.34); S.when(tC - 0.22, (s) => holdPose(s, d, 'contest', 0.45)); }
    S.when(tC, (s) => s.give(to)); return;
  }
  if (end.kind === 'pick') { const d = by[end.id]; if (thr.h > 1.7) hop(d, 0.4); S.when(tC - 0.26, (s) => holdPose(s, d, thr.h > 1.7 ? 'highpoint' : 'hands', 0.5)); S.when(tC, (s) => { s.star = { a: d, at: s.t + 0.1 }; }); return; }
  if (end.kind === 'breakup') {
    const d = by[end.id]; hop(d, 0.3); S.when(tC - 0.16, (s) => { holdPose(s, d, 'swat', 0.45); if (to) holdPose(s, to, 'highpoint', 0.4); });
    S.when(tC, (s) => { s.loose(-dir * 2, (s.rand() - 0.5) * 5, 4.4); s.star = { a: d, at: s.t + 0.15 }; }); S.when(tC + 0.45, (s) => { if (to && !to.down) s.setPose(to, 'drop', 1.4); }); return;
  }
  if (end.kind === 'drop') { S.when(tC - 0.3, (s) => holdPose(s, to, end.h < 0.6 ? 'scoop' : 'hands', 0.36)); S.when(tC, (s) => s.loose(dir * 1.6, (s.rand() - 0.5) * 2, 3.4)); S.when(tC + 0.2, (s) => s.setPose(to, 'drop', 1.6)); return; }
  // a miss: he goes after it the way it missed him
  const out = ['out of reach', 'overthrown'].includes(end.why) && (end.by ?? 9) < 4 && S.rand() < 0.6;   // close enough to lay out for it; if not, he reaches, pulls up and watches it land
  const pose = { 'too high': 'highpoint', 'behind him': 'scoop', underthrown: 'scoop', 'out of reach': out && 'layout', overthrown: out ? 'layout' : 'shoulder' }[end.why];
  if (end.why === 'too high') hop(to, 0.45); if (to && pose) S.when(tC - 0.24, (s) => holdPose(s, to, pose, 0.42));
  S.when(tC, (s) => s.flyOn()); if (out) S.when(tC + 0.16, (s) => s.knock(to, 1.3, { dur: 0.2 })); else S.when(tC + 0.45, (s) => { if (to && !to.down) s.setPose(to, 'drop', 1.4); });
}
