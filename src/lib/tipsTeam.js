// Tips about the teams: streaks, drives, third downs, the ground game, turnovers, flags, field position, and what the score means late.
import { streak, scored } from './gameFacts.js';

const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`, avg = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1), WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], w = (n) => WORD[n] || n, times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${w(n)} times`);
const yard = (b) => (b === 50 ? 'midfield' : b > 50 ? `the other side's ${100 - b}` : `their own ${b}`), pct = (a, b) => Math.round((100 * a) / b);

export function teamTips({ F, add, T, other, before }) {
  const R = F.run, mo = Math.abs(F.mom) >= 0.3 ? (F.mom > 0 ? 'home' : 'away') : null, S = F.score, q = before?.quarter || 1;
  if (R.pts >= 10) add('run', 78 + R.pts, `The ${T(R.side)} are on a ${R.pts}-0 run${mo === R.side ? ', and they have all the momentum' : ''}.`, R.side);
  if (F.swings >= 2) add('swings', 46 + F.swings * 5, `The lead has changed hands ${times(F.swings)}.`); if (F.ties >= 3) add('ties', 48, `The score has been tied ${times(F.ties)} today.`);
  for (const s of ['home', 'away']) {
    const o = other(s), A = F[s], B = F[o], t = F.teams[s], u = F.teams[o], me = `The ${T(s)}`, dr = A.drives, od = B.drives, tip = (k, wt, text) => add(`${k}:${s}`, wt, text, s);
    const punts = streak(od, (x) => x.end === 'punt'), dry = streak(dr, (x) => !scored(x)), hot = streak(dr, scored), quick = od.filter((x) => x.end === 'punt' && x.plays <= 3).length, stops = streak(od, (x) => !scored(x));
    if (punts >= 2) tip('punts', 50 + punts * 9, `${me} defense has forced ${w(punts)} straight punts.`); if (quick >= 2) tip('threes', 46 + quick * 5, `${me} defense has ${w(quick)} three and outs today.`);
    if (stops >= 4 && punts < 3) tip('stops', 52 + stops * 4, `Nobody's scored on the ${T(s)} in ${w(stops)} straight drives.`); if (dry >= 3) tip('dry', 48 + dry * 5, `${me} have come up empty on ${w(dry)} drives in a row.`);
    if (hot >= 2) tip('hot', 52 + hot * 10, `${me} have scored on ${w(hot)} straight drives.`); 
    if (t.third[1] >= 4) { const p = pct(...t.third); if (p >= 55 || p <= 25) tip('third', 50 + Math.abs(p - 40) / 3, `${me} are ${t.third[0]} for ${t.third[1]} on third down.`); }
    if (A.long3[1] >= 3 && (A.long3[0] === 0 || A.long3[0] / A.long3[1] >= 0.6)) tip('long3', 50, A.long3[0] ? `${me} have picked up ${A.long3[0]} of ${A.long3[1]} on third and 7 or longer.` : `${me} haven't picked up a single third and 7 or longer. They're 0 for ${A.long3[1]}.`);
    if (A.short3[1] >= 3) tip('short3', 40, `On third and short, the ${T(s)} are ${A.short3[0]} for ${A.short3[1]}.`); 
    if (t.plays >= 12) {
      const rushes = Math.max(1, t.plays - A.dropbacks), ypc = t.ryds / rushes, ypp = t.yds / t.plays; if (rushes >= 7 && (ypc >= 5.2 || ypc <= 2.8)) tip('ground', 46, ypc > 4 ? `${me} are running for ${ypc.toFixed(1)} yards a carry.` : `${me} can't get the run going: just ${ypc.toFixed(1)} yards a carry.`);
      if (u.plays >= 12 && ypp - u.yds / u.plays >= 1.6) tip('ypp', 44, `${me} are averaging ${ypp.toFixed(1)} yards a play. The ${T(o)}: ${(u.yds / u.plays).toFixed(1)}.`); if (t.yds - u.yds >= 90) tip('yards', 44, `${me} have outgained the ${T(o)} by ${t.yds - u.yds} yards.`);
      if (t.top - u.top >= 150) tip('top', 42, `${me} have had the ball for ${mmss(t.top)}. The ${T(o)}: ${mmss(u.top)}.`);
    }
    if (A.first.n >= 6 && (A.first.run / A.first.n >= 0.68 || A.first.run / A.first.n <= 0.32)) tip('first', 38, A.first.run / A.first.n > 0.5 ? `Watch the run here: the ${T(s)} have kept it on the ground on ${A.first.run} of ${A.first.n} first downs.` : `${me} like to throw early: only ${A.first.run} run${A.first.run === 1 ? '' : 's'} on ${A.first.n} first downs.`);
    if (A.deep[1] >= 3) tip('deep', 42, `${me} have taken ${w(A.deep[1])} deep shots and hit ${A.deep[0] ? w(A.deep[0]) : 'none'} of them.`); if (A.explosive >= 2) tip('big', 44 + A.explosive * 3, `${me} have ${w(A.explosive)} plays of 20 yards or more.`);
    if (A.sacks >= 3) tip('sacks', 46 + A.sacks * 4, `${me} have ${w(A.sacks)} sacks today.`); if (B.dropbacks >= 10 && B.hurried / B.dropbacks >= 0.5) tip('heat', 44, `${me} have gotten pressure on ${pct(B.hurried, B.dropbacks)}% of the ${T(o)}'${/s$/.test(T(o)) ? '' : 's'} dropbacks.`);
    if (A.takeaways >= 1) tip('take', 40 + A.takeaways * 9, `${me} defense has ${w(A.takeaways)} takeaway${A.takeaways > 1 ? 's' : ''}${B.takeaways ? '' : ', and they haven\'t turned it over themselves'}.`); if (A.pens >= 3) tip('flags', 40 + A.pens * 3, `${me} have been flagged ${times(A.pens)} for ${A.penyds} yards.`); else if (!A.pens && F.n >= 45) tip('clean', 36, `${me} haven't been called for a single penalty.`);
    if (A.red[1] >= 2) tip('red', 46, `${me} have been inside the 20 ${times(A.red[1])} and ${A.red[0] ? `scored ${A.red[0] === A.red[1] ? 'a touchdown every time' : `${w(A.red[0])} touchdown${A.red[0] > 1 ? 's' : ''}`}` : "don't have a touchdown to show for it"}.`); if (A.drops >= 2) tip('drops', 44, `${me} have dropped ${w(A.drops)} passes.`);
    const from = dr.filter((x) => x.from).map((x) => x.from); if (from.length >= 3) { const f = Math.round(avg(from)); if (f >= 38 || f <= 22) tip('field', 38, f >= 38 ? `Great field position all day: the ${T(s)} have started their drives around ${yard(f)} on average.` : `The ${T(s)} keep getting pinned deep. Their average drive starts at ${yard(f)}.`); }
    const long = Math.max(0, ...dr.map((x) => (scored(x) ? x.plays : 0))), lx = dr.find((x) => x.plays === long); if (long >= 9) tip('longdrive', 40, `${me} put together a ${long}-play, ${lx.yds}-yard drive that took ${mmss(lx.secs)}.`);
    if (A.crowd >= 2 && s === 'away') tip('noise', 50, `This crowd has caused ${w(A.crowd)} penalties on the ${T(s)}.`);
    const second = A.q[2] + A.q[3] - B.q[2] - B.q[3]; if (q >= 3 && second >= 10) tip('second', 50, `Since halftime it's ${A.q[2] + A.q[3]} to ${B.q[2] + B.q[3]}, ${T(s)}.`);
  }
  const D = F.drive; if (D && before && D.plays >= 7 && D.side === F.last.off) add(`drive:${D.side}`, 50 + D.plays * 3, `This drive: ${D.plays} plays, ${D.yds} yards, ${mmss(D.secs)} off the clock for the ${T(D.side)}${D.thirds >= 2 ? `, with ${w(D.thirds)} third downs picked up` : ''}.`, D.side);
}
