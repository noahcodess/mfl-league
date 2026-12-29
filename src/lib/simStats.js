// Adds a game's play reports up into box-score numbers: one line of stats per player and one per team (counted the NFL's way: sacks come
// off passing yards, kneel-downs count as runs, and a play called back by a flag never happened).
export const LONGS = new Set(['rlong', 'plong', 'reclong', 'fglong']);

// plays: the game's reports. Returns { players: { id: { att, cmp, ... } }, teams: { home: {...}, away: {...} } }.
export function tally(plays) {
  const players = {}, blank = () => ({ plays: 0, yds: 0, pyds: 0, ryds: 0, fd: 0, third: [0, 0], fourth: [0, 0], tov: 0, sacked: 0, top: 0, big: 0, drives: 0 }), teams = { home: blank(), away: blank() };
  plays.forEach((p, i) => {
    (p.stats || []).forEach(([id, key, n]) => { const row = (players[id] ||= {}); row[key] = LONGS.has(key) ? Math.max(row[key] || 0, n) : (row[key] || 0) + n; });
    const t = teams[p.off], flagged = p.flagged || p.noStats, sum = (key) => (p.stats || []).reduce((n, x) => n + (x[1] === key ? x[2] : 0), 0);
    if (p.before.quarter < 5) {   // time with the ball: the play, plus whatever ran off after it (to the next snap, or the end of the quarter). A kick is the returner's.
      const next = plays[i + 1], after = p.before.clock - (p.clock.seconds || 0), end = next?.before.quarter === p.before.quarter ? next.before.clock : next ? 0 : after, has = ['kickoff', 'punt'].includes(p.kind) ? teams[p.off === 'home' ? 'away' : 'home'] : t;
      has.top += Math.max(0, p.before.clock - Math.max(0, end));
    }
    if (!['run', 'pass', 'sack', 'kneel', 'spike', 'penalty'].includes(p.kind)) return;
    if (p.result.firstDown) t.fd += 1;   // a flag that moves the chains counts as a first down, and nothing else on that play does
    if (flagged || p.kind === 'penalty') return;
    const rush = sum('ryds'), pass = sum('pyds') - sum('skyds');   // the team's yards are its players' yards, so the two always match
    t.plays += 1; t.yds += rush + pass; t.ryds += rush; t.pyds += pass;
    if (p.result.turnover === 'int' || p.result.turnover === 'fumble') t.tov += 1;
    if (p.kind === 'sack') t.sacked += 1; if (rush + pass >= 20) t.big += 1;
    if (p.before.down === 3) { t.third[1] += 1; if (p.result.firstDown || p.result.td) t.third[0] += 1; }
    if (p.before.down === 4) { t.fourth[1] += 1; if (p.result.firstDown || p.result.td) t.fourth[0] += 1; }
  });
  return { players, teams };
}
