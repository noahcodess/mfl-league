// Tips about the players: hot streaks, how fast the ball's coming out, speed, separation, broken tackles, who's being picked on, and who's close to 100 yards.
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], w = (n) => WORD[n] || n, times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${w(n)} times`), avg = (l) => l.reduce((a, b) => a + b, 0) / (l.length || 1);

export function playerTips({ F, add, people, sideOf, T, other }) {
  const best = (test, val) => Object.entries(F.men).filter(([id, m]) => people[id] && test(m)).sort((a, b) => val(b[1]) - val(a[1]))[0];
  for (const [id, s] of Object.entries(F.players)) {
    const p = people[id], side = sideOf[id], m = F.men[id] || { thr: [], sep: [], gains: [], press: 0, air: 0, dives: 0, long3: 0 }; if (!p) continue; const N = p.name, L = p.last || N, tip = (k, wt, text) => add(`${k}:${id}`, wt, text, side);
    if (s.att >= 5) {
      const h = F.hot[id], cmp = s.cmp || 0, y = s.pyds || 0; if (h?.n >= 5) tip('streak', 58 + h.n * 4, `${N} has completed ${h.n} passes in a row.`); if (h?.miss >= 4) tip('cold', 52, `${N} has missed on his last ${w(h.miss)} throws.`);
      if (s.att >= 8) tip('line', 38 + (y >= 200 ? 12 : 0), `${N} is ${cmp} of ${s.att} for ${y} yards${s.ptd ? ` and ${w(s.ptd)} touchdown${s.ptd > 1 ? 's' : ''}` : ''}${s.int ? `, with ${w(s.int)} interception${s.int > 1 ? 's' : ''}` : ''}.`); if (s.att >= 12 && cmp / s.att >= 0.75) tip('sharp', 52, `${N} is hitting ${Math.round((100 * cmp) / s.att)}% of his passes.`);
      if (m.thr.length >= 8) { const t = avg(m.thr); tip('release', t < 2.1 || t > 2.75 ? 46 : 34, `${N} is getting the ball out in ${t.toFixed(1)} seconds on average.`); } if (m.air >= 32) tip('air', 48, `${N}'s longest completion traveled ${m.air} yards in the air.`); if (s.sk >= 3) tip('sacked', 52, `${N} has been sacked ${times(s.sk)}.`);
      if (s.att >= 15 && !s.int) tip('safe', 36, `${N} has thrown ${s.att} passes without an interception.`);
    }
    if (s.car >= 4 && p.pos !== 'QB') {
      const y = s.ryds || 0, a = y / s.car; if (a >= 6) tip('ypc', 48 + a, `${N} is averaging ${a.toFixed(1)} yards every time he touches it on the ground.`); if (s.brk >= 4) tip('brk', 44 + s.brk * 2, `${N} has broken ${w(s.brk)} tackles.`); if (y >= 78 && y < 100) tip('hundred', 62, `${N} is ${100 - y} yards away from 100 on the ground.`); else if (y >= 100) tip('over', 58, `${N} is over 100 yards: ${y} on ${s.car} carries.`);
      if (s.car >= 10) tip('work', 38, `${N} has carried it ${s.car} times for ${y} yards.`); const g = m.gains.slice(-3); if (g.length === 3 && g.every((x) => x <= 1)) tip('stuffed', 48, `${L}'s last three carries: ${g.join(', ')} yards. That line isn't giving him anything.`);
    } else if (p.pos === 'QB' && (s.ryds || 0) >= 25) tip('legs', 50, `${N} is hurting them with his legs too: ${s.ryds} yards on the ground.`);
    if (s.tgt >= 3 && p.pos !== 'QB') {
      const y = s.recyds || 0, r = s.rec || 0; if (r === s.tgt && r >= 4) tip('perfect', 54 + r, `${N} has caught every pass thrown his way: ${r} for ${r}, ${y} yards.`); else if (r >= 4) tip('rec', 40, `${N} has ${w(r)} catches for ${y} yards.`); else if (s.tgt >= 5 && r <= 1) tip('quiet', 46, `${N} has been thrown at ${times(s.tgt)} and has ${r ? 'just one catch' : 'nothing to show for it'}.`);
      if (y >= 78 && y < 100) tip('hundred', 60, `${N} is ${100 - y} yards away from 100.`); else if (y >= 100) tip('over', 58, `${N} is over 100 yards: ${r} catches, ${y} yards.`); if (m.sep.length >= 4) { const v = avg(m.sep); if (v >= 2.9 || v <= 1.2) tip('sep', 46, v > 2 ? `${N} is getting open: ${v.toFixed(1)} yards of separation on average.` : `They're all over ${N}: just ${v.toFixed(1)} yards of separation on average.`); }
      if (r >= 3 && (s.yac || 0) / Math.max(1, y) >= 0.6 && y >= 30) tip('yac', 46, `${s.yac} of ${N}'s ${y} yards came after the catch.`); if (m.long3 >= 2) tip('clutch', 50, `When it's third down, look for ${N}. He's moved the chains ${times(m.long3)}.`); if (m.dives >= 2) tip('dives', 50, `${N} has ${w(m.dives)} diving catches today.`);
    }
    const td = (s.rtd || 0) + (s.rectd || 0) + (s.dtd || 0); if (td >= 2) tip('tds', 60 + td * 8, `${N} has ${w(td)} touchdowns.`);
    if (s.sacks >= 1) tip('sack', 42 + s.sacks * 10, s.sacks > 1 ? `${N} has ${w(s.sacks)} sacks.` : `${N} already has a sack${m.press >= 3 ? ` and ${w(m.press)} pressures` : ''}.`); else if (m.press >= 3) tip('press', 48, `${N} hasn't gotten home yet, but he's pressured the quarterback ${times(m.press)}.`);
    if (s.tkl >= 5) tip('tackles', 38 + s.tkl, `${N} is everywhere: ${w(s.tkl)} tackles.`); if (s.pd >= 2) tip('pd', 48, `${N} has broken up ${w(s.pd)} passes.`); if (s.dint >= 1) tip('int', 50 + s.dint * 8, s.dint > 1 ? `${N} has ${w(s.dint)} interceptions.` : `${N} already has an interception today.`); if (s.tfl >= 2) tip('tfl', 46, `${N} has ${w(s.tfl)} tackles behind the line.`);
    if (s.tgtd >= 4) { const c = s.cmpd || 0; if (c / s.tgtd <= 0.35) tip('lock', 50, `They've thrown at ${N} ${times(s.tgtd)} and completed ${c ? w(c) : 'none of them'}.`); else if (c / s.tgtd >= 0.8 && s.tgtd >= 5) tip('picked', 48, `The ${T(other(side))} are picking on ${N}: ${c} completions on ${s.tgtd} throws at him.`); }
    if (s.fgm >= 2) tip('kicker', 46, `${N} has made ${w(s.fgm)} field goals${s.fglong >= 45 ? `, one from ${s.fglong}` : ''}.`); if (s.punts >= 2) { const a = s.puntyds / s.punts; if (a >= 48 || s.in20 >= 2) tip('punter', 38, s.in20 >= 2 ? `${N} has pinned them inside the 20 ${times(s.in20)}.` : `${N} is averaging ${Math.round(a)} yards a punt.`); } if (s.miss >= 3) tip('miss', 40, `${N} has missed ${w(s.miss)} tackles.`);
  }
  const fast = best((m) => m.mph >= 18.5, (m) => m.mph); if (fast) add(`speed:${fast[0]}`, 40 + (fast[1].mph - 18) * 5, `Fastest man on the field so far: ${people[fast[0]].name} at ${fast[1].mph} miles an hour.`, sideOf[fast[0]]);
}
