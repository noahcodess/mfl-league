// The little thing at the end of a play: whoever has the ball gets it back to an official. After a touchdown he finishes his
// celebration, picks the ball up if he let it go, looks around for the ref and flips it to him. After a normal play the
// runner gets up and tosses it over. You don't see it every time: after a big celebration the broadcast moves on to the replay, and on
// most ordinary plays it just isn't shown. Hurrying to the line, always: that's how the ball gets set. Never before anybody who's hurt is looked at.
import { dist } from './sceneCore.js';
import { easeTo } from './sceneScore.js';
import { signal } from './sceneRefs.js';

const nearest = (S, a) => (S.refs || []).filter((r) => !r.sig).sort((m, n) => dist(m.x, m.y, a.x, a.y) - dist(n.x, n.y, a.x, a.y))[0];
const LONG = 4.55;   // a celebration longer than this goes straight on to the replay
const free = (S, a) => a && !a.code && !a.down && !a.hurt && S.ball.holder === a;

// Looks one way, then the other, finds him, and flips it over. looks: how many times he looks around first.
function flip(S, a, looks, dir, quick = false) {
  a.cel = null; a.pose = null; a.brain = () => {}; let t = S.t;
  for (let i = 0; i < looks; i++) { S.when(t, () => { a.headTurn = i % 2 ? dir : -dir; }); t += 0.3; }
  S.when(t, (s) => {
    const r = nearest(s, a); if (!r || !free(s, a)) { a.headTurn = 0; return; }
    a.headTurn = Math.sign(r.x - a.x) || 1; s.setPose(a, 'tossref', quick ? 0.4 : 0.62); signal(r, 'take', s.t); r.face = -a.headTurn;
    s.when(s.t + 0.26, (z) => { if (!free(z, a)) return; const d = dist(a.x, a.y, r.x, r.y); z.throwBall(r.x, r.y, 1, Math.max(0.3, d / 13), 0.5 + d * 0.06, (y) => { y.give(r); }, { to: r }); });
    if (!quick) s.when(s.t + 0.75, (z) => { a.headTurn = 0; if (!a.cel && !a.down) a.brain = easeTo(a.x - dir * 6, a.y * 0.8, 3.2); });
  });
}

// Call after the play, the celebration and the officials are set up.
export function handBack(S) {
  const p = S.play; if (!['run', 'pass', 'sack', 'kickoff', 'punt', 'two'].includes(p.kind) || p.onside || p.flagged || p.events.some((e) => e.type === 'injury')) return;
  const roll = ((S.gameSeed * 31 + p.n * 2654435761) >>> 0) % 100, shown = p.hurry || roll < (p.result.td ? 55 : 14);
  if (!shown) return;
  let begun = false;
  const watch = (s) => {
    const c = s.party?.who, td = !!c, dir = td ? s.party.dir : s.dir;
    if (begun || s.t > s.tEnd + 14) return;
    if (td) {   // the celebration is winding down
      if (s.partyEnd && s.t >= s.partyEnd - 0.2 && !c.down && !c.hurt) {
        begun = true; if (s.partyEnd - s.tEnd > LONG) return; const b = s.ball, far = dist(b.x, b.y, c.x, c.y);
        if (b.holder === c) { s.partyEnd += 1.9; flip(s, c, 3, dir); return; }
        if (b.holder || far > 7) return;   // it's gone: somebody else has it
        s.partyEnd += 2.3 + far / 6; c.cel = null; c.pose = null; c.brain = easeTo(b.x - 0.4 * dir, b.y, 6, (a, z) => { z.setPose(a, 'scoop', 0.3); z.when(z.t + 0.16, (y) => { if (!y.ball.holder) y.give(a); }); z.when(z.t + 0.34, (y) => flip(y, a, 2, dir)); }); return;
      }
    } else if (s.t > s.tEnd + (p.hurry ? 0.5 : 0.9) && s.t < s.tEnd + 7) {
      const a = s.ball.holder; if (p.hurry && a?.down && !a.hurt) { s.when(s.t + 0.05, watch); return; }
      if (free(s, a) && !a.cel && (p.hurry || a.pose !== 'kneel') && !(s.afterPlay && s.t < (s.partyEnd || s.tEnd + 1.6))) { begun = true; flip(s, a, p.hurry ? 0 : 1, dir, p.hurry); return; }
    }
    s.when(s.t + 0.1, watch);
  };
  S.when(S.tEnd + (p.hurry ? 0.55 : 0.6), watch);
}
