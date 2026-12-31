// Who wears a ring right now: everybody who matters to the play at this moment, most important first. The man with the ball and the ones closing in on him, a receiver and the man
// covering him once the ball is on its way (never before the throw, so it doesn't give anything away), a rusher about to get home, and the tackler with the man he brought down.
import { dist } from './sceneCore.js';

const MOST = 5, MANY = 3, AREA = 8,   // the most rings at once, and the most within AREA yards of each other (three in one spot is plenty, two more across the field is fine)
   BUSY = new Set(['anchor', 'driven', 'held', 'heldB', 'block', 'drive', 'seal']);   // tied up with a blocker

// The closest men to `a` from the other team, nearest first. on: who already has a ring (he keeps it a little longer, so rings don't flicker between two men).
function near(S, a, reach, n, on, side = a.side) {
  return S.actors.filter((d) => d.side !== side && !d.gone && !(d.down && !on(d)) && (!BUSY.has(d.pose) || on(d))).map((d) => [d, dist(d.x, d.y, a.x, a.y) - (on(d) ? 1.3 : 0)])
    .filter(([, g]) => g < reach).sort((x, y) => x[1] - y[1]).slice(0, n).map(([d]) => d);
}

export const crowded = (list, a) => list.filter((o) => o !== a && dist(o.x, o.y, a.x, a.y) < AREA).length >= MANY;

export function ringWho(S, on = () => false) {
  const t = S.t, b = S.ball, f = b.flight, out = [], add = (...l) => l.flat().forEach((a) => { if (a && !a.code && !a.gone && !out.includes(a) && out.length < MOST && !crowded(out, a)) out.push(a); });
  const h = b.holder && !b.holder.code ? (S.lastHolder = b.holder) : null, thr = S.tThrow != null && t >= S.tThrow ? (S.thrown ||= S.play?.film?.acts?.find((x) => x.kind === 'throw')) : null, to = thr && !thr.away ? S.by[thr.to] : null;
  if (S.follow) add(S.by[S.follow]);   // a replay is following him
  if (S.star && t >= S.star.at && !S.star.a.gone) {   // the man who made the play, and the man he made it on
    const him = to && S.lastHolder?.qb ? to : S.lastHolder; add(S.star.a); if (t < S.star.at + 2.2) add(him); return out;
  }
  if (b.holder?.code || f?.to?.code) return out;   // an official has it (or it's on its way to him)
  if (h) {
    const back = h.qb && !thr && S.play?.kind !== 'run'; add(h);   // a quarterback in the pocket: only a rusher right on top of him
    const past = S.dir ? (h.x - (S.los ?? h.x)) * S.dir : 9; add(back && past < 1 ? near(S, h, 2.7, 1, on) : near(S, h, 5.5, past > 2 || S.lines == null ? 2 : 1, on)); return out;
  }
  if (b.kick) { if (f?.to && t >= f.t1 - 0.9) add(f.to, near(S, f.to, 7, 1, on)); return out; }
  if (to && t < (S.tCatch ?? S.tThrow + 1) + 1.3) { add(to, near(S, to, 6, 1, on)); if (t < S.tThrow + 0.6) add(S.lastHolder); add(near(S, to, 2.4, 2, on)); return out; }   // the pass is up (or just hit the ground)
  if (f) add(f.to && t >= f.t1 - 0.7 ? f.to : S.lastHolder);
  else if (b.loose && !b.loose.pass && t > S.T0) add(S.actors.filter((a) => !a.down || on(a)).map((a) => [a, dist(a.x, a.y, b.x, b.y)]).filter(([, g]) => g < 4).sort((x, y) => x[1] - y[1]).slice(0, 3).map(([a]) => a));   // the scramble for it
  return out;
}
