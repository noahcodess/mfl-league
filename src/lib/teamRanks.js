// Team rankings and stat leaders from a season's finished games: best offenses (points and yards per game), best defenses (fewest
// points and yards allowed, sacks, takeaways), and the leaders in every stat. Used by the League tab.

export function teamStats(weeks) {
  const s = {};
  const get = (id) => (s[id] ||= { id, gp: 0, pf: 0, pa: 0, yds: 0, ydsA: 0, sacks: 0, take: 0 });
  weeks.forEach(({ games }) => games.filter((g) => g.status === 'final').forEach((g) => {
    const yd = { [g.home]: 0, [g.away]: 0 }, sk = { [g.home]: 0, [g.away]: 0 }, tk = { [g.home]: 0, [g.away]: 0 };
    (g.lines || []).forEach((l) => { yd[l.team] += (l.passYds || 0) + (l.rushYds || 0); sk[l.team] += l.sacks || 0; tk[l.team] += (l.defInt || 0) + (l.fumRec || 0); });
    [[g.home, g.away, g.homeScore, g.awayScore], [g.away, g.home, g.awayScore, g.homeScore]].forEach(([me, op, f, a]) => {
      const t = get(me); t.gp += 1; t.pf += f; t.pa += a; t.yds += yd[me]; t.ydsA += yd[op]; t.sacks += sk[me]; t.take += tk[me];
    });
  }));
  return Object.values(s).map((t) => ({ ...t, ppg: t.pf / t.gp, papg: t.pa / t.gp, ypg: t.yds / t.gp, yapg: t.ydsA / t.gp }));
}

export const topOffenses = (stats, n = 5) => [...stats].sort((a, b) => b.ppg - a.ppg || b.ypg - a.ypg).slice(0, n);
export const topDefenses = (stats, n = 5) => [...stats].sort((a, b) => a.papg - b.papg || a.yapg - b.yapg).slice(0, n);

const n = (v, word, many = `${word}s`) => `${v || 0} ${v === 1 ? word : many}`, rec = (l) => `${n(l.rec, 'catch', 'catches')}, ${l.recTD || 0} TD`;
// Every stat with a leaderboard: [key, name, the short word next to the number, side of the ball, the rest of his line].
export const STAT_BOARDS = [
  ['passYds', 'Passing yards', 'yds', 'Offense', (l) => `${l.passTD || 0} TD, ${l.int || 0} INT`], ['passTD', 'Passing touchdowns', 'TD', 'Offense', (l) => `${(l.passYds || 0).toLocaleString()} yds`],
  ['rushYds', 'Rushing yards', 'yds', 'Offense', (l) => `${l.rushTD || 0} TD`], ['rushTD', 'Rushing touchdowns', 'TD', 'Offense', (l) => `${(l.rushYds || 0).toLocaleString()} yds`],
  ['recYds', 'Receiving yards', 'yds', 'Offense', rec], ['recTD', 'Receiving touchdowns', 'TD', 'Offense', (l) => `${n(l.rec, 'catch', 'catches')}, ${(l.recYds || 0).toLocaleString()} yds`],
  ['sacks', 'Sacks', 'sacks', 'Defense', (l) => (l.tkl ? n(l.tkl, 'tackle') : n(l.gp, 'game'))], ['defInt', 'Interceptions', 'INT', 'Defense', (l) => (l.pd ? `${l.pd} broken up` : n(l.gp, 'game'))],
  ['tkl', 'Tackles', 'tackles', 'Defense', (l) => n(l.sacks, 'sack')], ['fgm', 'Field goals', 'made', 'Offense', (l) => n(l.gp, 'game')],
];

// The top k in one stat. totals: from seasonTotals. playerOf(id) → the player.
export function statLeaders(totals, key, playerOf, k = 5) {
  return Object.values(totals).filter((t) => t[key] > 0).sort((a, b) => b[key] - a[key] || a.gp - b.gp).slice(0, k).map((t) => ({ ...t, player: playerOf(t.id) })).filter((t) => t.player);
}
