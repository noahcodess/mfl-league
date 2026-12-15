// A made-up League History for demo mode (no database): two seasons of leaders and records from the demo league, so
// the History page can be seen and tested offline. Same shape as the database's history_board. With a team: that franchise's
// own record book (its players only, a little lower than the league's).
import { getAllPlayers } from './players.js';
import { getTeams } from './teams.js';

// [key, label, group, kind, fmt, position group, typical season number, den key]
const CATS = [
  ['pass_yds', 'Passing yards', 'Passing', 'sum', 'int', 'QB', 3100], ['pass_td', 'Passing touchdowns', 'Passing', 'sum', 'int', 'QB', 28],
  ['pass_pct', 'Completion percentage', 'Passing', 'ratio', 'pct', 'QB', 68, 'att'], ['pass_rating', 'Passer rating', 'Passing', 'rating', 'dec1', 'QB', 104, 'att'],
  ['pass_long', 'Longest pass', 'Passing', 'max', 'yds', 'QB', 78], ['pass_int', 'Interceptions thrown', 'Passing', 'sum', 'int', 'QB', 14],
  ['rush_yds', 'Rushing yards', 'Rushing', 'sum', 'int', 'RB', 1150], ['rush_td', 'Rushing touchdowns', 'Rushing', 'sum', 'int', 'RB', 12],
  ['rush_ypc', 'Yards per carry', 'Rushing', 'ratio', 'dec1', 'RB', 5.4, 'car'], ['rush_long', 'Longest run', 'Rushing', 'max', 'yds', 'RB', 71],
  ['rec', 'Receptions', 'Receiving', 'sum', 'int', 'WR', 84], ['rec_yds', 'Receiving yards', 'Receiving', 'sum', 'int', 'WR', 1240],
  ['rec_td', 'Receiving touchdowns', 'Receiving', 'sum', 'int', 'WR', 11], ['rec_long', 'Longest catch', 'Receiving', 'max', 'yds', 'WR', 74],
  ['def_tkl', 'Tackles', 'Defense', 'sum', 'int', 'LB', 104], ['def_sacks', 'Sacks', 'Defense', 'sum', 'int', 'DE', 13],
  ['def_int', 'Interceptions', 'Defense', 'sum', 'int', 'CB', 6], ['def_ff', 'Forced fumbles', 'Defense', 'sum', 'int', 'LB', 4],
  ['line_sack', 'Fewest sacks allowed per snap', 'Line', 'line', 'line', 'OL', 0.4, 'snaps'],
  ['kick_fgm', 'Field goals made', 'Kicking', 'sum', 'int', 'K', 24], ['kick_long', 'Longest field goal', 'Kicking', 'max', 'yds', 'K', 54],
  ['all_td', 'Touchdowns scored', 'Overall', 'sum', 'int', 'RB', 14], ['all_scrim', 'Scrimmage yards', 'Overall', 'sum', 'int', 'RB', 1500],
];
const NUM = { pass_yds: ['pyds'], pass_td: ['ptd'], pass_pct: ['cmp'], pass_rating: ['cmp'], pass_long: ['plong'], pass_int: ['int'], rush_yds: ['ryds'], rush_td: ['rtd'], rush_ypc: ['ryds'],
  rush_long: ['rlong'], rec: ['rec'], rec_yds: ['recyds'], rec_td: ['rectd'], rec_long: ['reclong'], def_tkl: ['tkl'], def_sacks: ['sacks'], def_int: ['dint'], def_ff: ['ff'],
  line_sack: ['sa'], kick_fgm: ['fgm'], kick_long: ['fglong'], all_td: ['rtd', 'rectd', 'dtd', 'krtd', 'prtd'], all_scrim: ['ryds', 'recyds'] };
const GROUP = { QB: ['QB'], RB: ['RB'], WR: ['WR', 'TE'], LB: ['LB'], DE: ['DE', 'DT', 'DL'], CB: ['CB', 'SS'], OL: ['OT', 'OG', 'C'], K: ['K'] };

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

export function demoHistory(team = null) {
  const r = rng(team ? 8128 + [...team].reduce((a, ch) => a + ch.charCodeAt(0), 0) : 8128), teams = getTeams();
  const players = getAllPlayers().filter((p) => p.teamId && (!team || p.teamId === team)), scale = team ? 0.8 : 1;
  const pick = (g, n) => [...players.filter((p) => GROUP[g].includes(p.position))].sort(() => r() - 0.5).slice(0, n);
  const val = (kind, base, k) => (kind === 'line' ? +(base + k * 0.05).toFixed(2) : kind === 'sum' || kind === 'max' ? Math.round(scale * base * (1 - k * 0.08) * (0.9 + r() * 0.2)) : +(base * (1 - k * 0.04)).toFixed(1));
  const row = (p, kind, base, k, extra) => ({ p: p.id, t: p.teamId, v: val(kind, base, k), d: kind === 'line' ? 420 - k * 30 : kind === 'sum' || kind === 'max' ? null : 300 - k * 20, n: kind === 'line' ? k : null, ...extra });
  const board = { game: {}, season: {}, career: {}, leaders: { 7: {}, 8: {} } };
  const ranked = (list, kind) => list.sort((a, b) => (kind === 'line' ? a.v - b.v : b.v - a.v));
  CATS.forEach(([key, , , kind, , g, base]) => {
    const five = pick(g, 5);
    board.season[key] = ranked(five.map((p, k) => row(p, kind, base, k, { s: k % 2 ? 7 : 8 })), kind);
    board.career[key] = ranked(five.map((p, k) => row(p, kind, kind === 'sum' ? base * 1.8 : base, k, { y: 2 })), kind);
    if (kind !== 'line') board.game[key] = ranked(five.map((p, k) => row(p, kind, kind === 'sum' ? base / 6 : base, k, { s: 8, w: 1 + k * 2, k: 'regular', g: 9000 + k })), kind);
    [7, 8].forEach((s) => { board.leaders[s][key] = ranked(pick(g, 5).map((p, k) => row(p, kind, base * (s === 7 ? 0.95 : 1), k, {})), kind); });
  });
  const fr = teams.map((t, i) => ({ t: t.id, w: 20 - i, l: 4 + i, cw: 12 - (i >> 1), cl: 3 + (i >> 1), yrs: 2, po: i < 8 ? 2 : i < 12 ? 1 : 0, titles: i < 2 ? 2 - i : 0, bowls: i < 4 ? 1 + (i < 2) : 0, ty: i === 0 ? [1, 5] : i === 1 ? [7] : [], best: { s: 8, w: 10 - (i >> 2), l: 2 + (i >> 2) } }));
  const tg = (v) => teams.slice(0, 5).map((t, k) => ({ t: t.id, o: teams[k + 5]?.id, s: 8, w: 2 + k, k: 'regular', g: 9100 + k, v: Math.round(v * (1 - k * 0.06)), pf: 50 - k * 3, pa: 10 + k }));
  const ts = (v, lower) => teams.slice(0, 5).map((t, k) => ({ t: t.id, s: 8 - (k % 2), v: lower ? +(v * (1 + k * 0.06)).toFixed(2) : Math.round(v * (1 - k * 0.05)), w: 11 - k, l: 1 + k }));
  return {
    players: board, people: {},
    cats: CATS.map(([key, label, grp, kind, fmt, , , den], i) => ({ key, label, grp, kind, fmt, num: NUM[key], den: den ? [den] : null, sort: i, lower: kind === 'line', game_ok: kind !== 'line', bad: key === 'pass_int' })),
    teams: { franchise: fr, champions: [{ s: 7, t: teams[1].id, r: 'champion' }, { s: 7, t: teams[3].id, r: 'craft_bowl_loss' }, { s: 5, t: teams[0].id, r: 'champion' }],
      game: { pts: tg(56), margin: tg(45), yds: tg(610), pyds: tg(430), ryds: tg(310) },
      season: { wins: ts(11), pf: ts(390), pa: ts(160, true), diff: ts(190), yds: ts(4400), sackrate: ts(3.1, true) } },
  };
}
