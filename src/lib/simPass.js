// Pass plays: sends the snap to the live field (livePlay), then writes down what happened there: the stats, the text and the
// result the game runs on. Nothing about how the play turns out is decided here.
import { addEvent } from './simReport.js';
import { stat } from './simCore.js';
import { livePass } from './livePlay.js';
import { blockerOf, rushMove } from './liveTrench.js';
import { batText } from './liveBat.js';
import { diveTd, diveEnd } from './liveDive.js';

const SCORES = ['TOUCHDOWN!'];
const by = (w) => (w.sat ? '. He could have walked in, but he goes down at the 1: the clock can run out' : w.tackler ? `. Tackle by ${w.tackler.p.last}` : w.out.why === 'oob' ? ', out of bounds' : '');
const ends = (w, o) => ({ td: w.out.why === 'td' && w.dir > 0, oob: w.out.why === 'oob', forced: !!w.out.forced, time: w.t + 1.5, fumble: w.fum || null, reach: w.reach || null, ...o });

function pressure(w, play) {   // who got to him, and who was supposed to stop it
  const d = w.pressed; if (!d) return; stat(play, d.p, 'pres'); const o = blockerOf(w, d); if (o) stat(play, o.p, 'pa');
}

export function passPlay(G, play, sub, def, call) {
  const w = livePass(G, play, call, def); if (w.foul) play.foul = { ...w.foul, by: w.foul.by.id, on: w.foul.on.id, t: Math.round(w.foul.t * 100) / 100, x: Math.round(w.foul.x) }; const qb = G.O.QB, r = w.ball.fly?.to || w.caught, { why } = w.out; pressure(w, play);
  if (why === 'sack' || (why === 'oob' && w.phase === 'pocket')) return sacked(G, play, w, qb);
  if (w.scramble === 'run' && w.phase === 'run' && !w.caught && !w.int) return scramble(play, w, qb);
  play.kind = 'pass'; stat(play, qb, 'att'); const thr = play.events.find((e) => e.type === 'throw'), deep = (thr?.air ?? 0) > 20;
  if (why === 'away') { play.text = `${qb.last} ${thr.pressured ? 'gets rid of it as the rush gets there' : 'can\'t find anybody and throws it away'}. Incomplete.`; return { gain: 0, incomplete: true, time: w.t + 1 }; }
  const tgt = play.events.find((e) => e.type === 'throw'), T = w.list.find((b) => b.id === tgt.target), c = w.cover?.p; play.target = T.id; play.targetSlot = T.key; stat(play, T.p, 'tgt'); if (c && !w.bat) stat(play, c, 'tgtd');
  if (w.int) {
    const d = w.int.p; stat(play, qb, 'int'); stat(play, d, 'dint'); play.headline = 'INTERCEPTION';
    play.text = `${qb.last} throws for ${T.p.last}... ${w.bat ? `TIPPED at the line by ${w.bat.d.p.last}, and ` : ''}INTERCEPTED by ${d.last}!`;
    return { gain: Math.round(w.intAt), time: w.t + 1.5, turnover: 'int', by: d, retEnd: w.spot ?? w.intAt, retTd: why === 'td', oob: false };
  }
  if (!w.caught) {
    const contact = play.foul?.kind === 'dpi' && !play.foul.seen ? ' There was contact, but no flag.' : '';
    const m0 = play.events.find((e) => e.type === 'catch'), go = `${qb.last} ${deep ? 'goes deep' : 'throws'} for ${T.p.last}...`;
    if (why === 'breakup') { stat(play, c, 'pd'); play.text = w.bat ? batText(go, c, w.bat.how) : `${go} ${m0?.dove ? `${c.last} dives in and knocks it away` : `broken up by ${c.last}`}.`; if (w.bat) play.headline = w.bat.how === 'up' || w.bat.how === 'glance' ? 'TIPPED AT THE LINE' : 'BATTED DOWN'; } else if (why === 'drop') { stat(play, T.p, 'drops'); play.text = `${qb.last} finds ${T.p.last}... DROPPED.`; }
    else { const m = play.events.find((e) => e.type === 'catch') || {}, far = deep && m.by > 1 && /thrown$/.test(m.why); if (far) play.headline = m.why.toUpperCase();   // a deep miss says how badly he missed him
      play.text = w.out.why && play.crowdHit ? `${go} nobody there! Miscommunication in the noise.` : `${go} ${m.dove ? `he dives... ${m.why}` : m.why || 'incomplete'}${far ? ` by ${m.by} yards` : ''}.`; }
    play.text += contact; return { gain: 0, incomplete: true, time: w.t + 1 };
  }
  const o = ends(w), gain = o.td ? w.toGoal : Math.round(w.spot), type = w.catchType;
  stat(play, qb, 'cmp'); stat(play, qb, 'pyds', gain); stat(play, qb, 'plong', gain); stat(play, T.p, 'rec'); stat(play, T.p, 'recyds', gain); stat(play, T.p, 'reclong', gain); stat(play, T.p, 'yac', gain - Math.min(w.air, gain)); if (c) stat(play, c, 'cmpd');
  if (o.td) { stat(play, qb, 'ptd'); stat(play, T.p, 'rectd'); }
  play.carrier = T.id; play.catchType = type;
  play.text = o.td ? `${qb.last} ${deep ? 'deep ' : ''}to ${T.p.last}${type === 'diving' ? ', diving' : diveTd(w)}... ${SCORES[0]}` : `${qb.last} ${deep ? 'deep to' : 'to'} ${T.p.last}${type === 'one-handed' ? ' with one hand' : type === 'diving' ? ' on a diving catch' : ''} for ${gain}${diveEnd(w, play, gain)}${by(w)}.`;
  return { gain, ...o };
}

function sacked(G, play, w, qb) {
  const d = (w.tackler || w.out.by || w.pressed), loss = Math.max(1, -Math.round(w.spot)); if (!w.pressed && d) { w.pressed = d; pressure(w, play); }
  addEvent(play, 'pressure', w.t, { by: d?.id, kind: 'sack', move: d ? w.duels?.find((x) => x.d === d)?.move || rushMove(d.p) : 'speed rush' }); stat(play, qb, 'sk'); stat(play, qb, 'skyds', loss);
  if (d) { stat(play, d.p, 'sacks'); stat(play, d.p, 'tkl'); const o = blockerOf(w, d); if (o) stat(play, o.p, 'sa'); }
  play.kind = 'sack'; play.headline = 'SACK'; play.text = `${qb.last} is SACKED${d ? ` by ${d.p.last}` : ''} for a loss of ${loss}.`;
  return { gain: -loss, time: w.t + 1.5, fumble: w.fum || null };
}

function scramble(play, w, qb) {
  const o = ends(w), gain = o.td ? w.toGoal : Math.round(w.spot); stat(play, qb, 'car'); stat(play, qb, 'ryds', gain); stat(play, qb, 'rlong', gain); if (o.td) stat(play, qb, 'rtd');
  play.kind = 'run'; play.scramble = true; play.carrier = qb.id; play.text = o.td ? `${qb.last} ${w.dove ? `takes off${diveTd(w)}` : w.brave?.mark === 'goal' ? 'lowers his shoulder and runs it in' : 'escapes and runs it in'}... ${SCORES[0]}`
    : w.dove ? `${qb.last} scrambles for ${gain}${diveEnd(w, play, gain)}${by(w)}.` : w.slid && !w.sat ? `${qb.last} scrambles for ${gain} and slides down.` : w.brave && w.brave.mark === 'first' ? `${qb.last} scrambles and ${gain >= w.brave.at ? `takes the hit to get the first down. Gain of ${gain}` : `goes for the first down, but he's short. Gain of ${gain}`}${by(w)}.`
      : `${qb.last} scrambles for ${gain}${by(w)}.`;
  return { gain, ...o };
}
export { by as tackledBy, ends };
