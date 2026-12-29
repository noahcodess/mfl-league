// Run plays: picks who carries it and which side it goes to, sends the snap to the live field (livePlay), and writes down what
// happened there. The blocking, the hole and the tackle are all played out, never rolled for.
import { addEvent } from './simReport.js';
import { stat, val } from './simCore.js';
import { liveRun } from './livePlay.js';
import { tackledBy, ends } from './simPass.js';
import { diveTd, diveEnd } from './liveDive.js';
import { FORMATIONS } from './playbookFormations.js';

// sub: 'inside' | 'outside' | 'sneak'. call: the playbook call (its mods: option lets a fast QB keep it, qb: he always
// does, carrier: a receiver takes it).
export function runPlay(G, play, sub, call = {}, def = {}) {
  const m = call.mods || {}, { R, O } = G, sneak = sub === 'sneak', keep = m.qb || (m.option && R.r() < 0.3 + (val(G, O.QB, 'speed', 50) - 70) / 60);
  const who = sneak || keep ? 'QB' : m.carrier || 'RB', c = O[who], from = m.carrier && FORMATIONS[call.form]?.spots[m.carrier]?.[1], side = from ? (from > 0 ? -1 : 1) : R.chance(0.5) ? -1 : 1;   // a receiver coming across keeps going the way he's running
  addEvent(play, 'handoff', 0.5, { qb: O.QB.id, to: c.id, gap: `${sub} ${side < 0 ? 'left' : 'right'}` }); stat(play, c, 'car');
  const w = liveRun(G, play, call, def, { who, side, sneak }), o = ends(w), gain = o.td ? w.toGoal : Math.round(w.spot), way = side < 0 ? 'left' : 'right';
  stat(play, c, 'ryds', gain); stat(play, c, 'rlong', gain); if (o.td) stat(play, c, 'rtd'); if (gain < 0 && w.tackler) stat(play, w.tackler.p, 'tfl');
  play.kind = 'run'; play.carrier = c.id; play.side = side;
  play.text = o.td ? `${c.last} ${sub === 'outside' ? 'around the edge' : 'up the middle'}${diveTd(w)}... TOUCHDOWN!`
    : `${c.last} ${sneak ? 'sneaks' : sub === 'outside' ? `sweeps ${way}` : 'up the middle'} for ${gain > 0 ? `${gain} yard${gain === 1 ? '' : 's'}` : gain === 0 ? 'no gain' : `a loss of ${-gain}`}${diveEnd(w, play, gain)}${tackledBy(w)}.`;
  return { gain, ...o };
}
