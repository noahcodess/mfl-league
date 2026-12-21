// The Live tab's History updates tiles: the season that just ended in 3 to 10 tiles. The Commissioner's Cup and both
// conference champions always; then the champion's title count, records broken that season (up to 2 single-season
// and 1 single-game player records, up to 2 team records), the best offense and the best defense.
import { histValue, catsFor } from './historyFormat.js';

const ORD = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}`;
const TEAM_REC = { pts: 'points in a game', margin: 'point win', yds: 'yards', pyds: 'passing yards in a game', ryds: 'rushing yards in a game', wins: 'wins', pf: 'points in a season', diff: 'point differential' };

// s: the season's official row (champion, cup, conf...). tc: team history (teams, latest_teams). board: League History.
export function seasonTiles(s, tc, board) {
  const tiles = [], rec = (id) => (tc?.latest_teams || []).find((x) => x.t === id), add = (t) => { if (tiles.length < 10) tiles.push(t); };
  const cup = rec(s.cup);
  add({ icon: '🥇', title: "Commissioner's Cup", team: s.cup, sub: cup ? `${cup.w}-${cup.l} · best record in the league` : 'Best record in the league' });
  Object.entries(s.conf || {}).forEach(([c, t]) => { const r = rec(t); add({ icon: '👑', title: `${c} champion`, team: t, sub: r ? `${r.w}-${r.l} · best in the ${c}` : `Best record in the ${c}` }); });
  const titles = (tc?.teams || []).find((x) => x.t === s.champion)?.titles;
  if (titles) add({ icon: '🏆', title: titles === 1 ? 'First championship' : `${ORD(titles)} championship`, team: s.champion, sub: titles === 1 ? 'The first title in team history' : `${titles} Craft Bowl titles all-time` });
  const people = board?.people || {}, cats = board?.cats || [], P = board?.players || {};
  [['season', '📜', 'New single-season record'], ['game', '⚡', 'New single-game record']].forEach(([scope, icon, title]) => {
    catsFor(cats, scope).filter((c) => c.notify && !c.bad).forEach((c) => {
      const e = P[scope]?.[c.key]?.[0];
      if (e && Number(e.s) === s.season && tiles.length < 8 && tiles.filter((x) => x.rec === scope).length < (scope === 'season' ? 2 : 1)) add({ rec: scope, icon, title, player: people[e.p]?.name || 'A player', team: e.t, sub: `${histValue(e, c)} ${c.label.toLowerCase()}` });
    });
  });
  ['game', 'season'].forEach((scope) => Object.entries(board?.teams?.[scope] || {}).forEach(([k, list]) => {
    const e = list?.[0];
    if (e && Number(e.s) === s.season && TEAM_REC[k] && tiles.length < 8 && tiles.filter((x) => x.rec === 'team').length < 2) add({ rec: 'team', icon: '🏟️', title: 'New team record', team: e.t, sub: `${Math.round(e.v)} ${TEAM_REC[k]}` });
  }));
  const lt = tc?.latest_teams || [];
  if (lt.length) {
    const off = [...lt].sort((a, b) => b.pf - a.pf)[0], def = [...lt].sort((a, b) => a.pa - b.pa)[0];
    add({ icon: '💥', title: 'Top offense', team: off.t, sub: `${off.pf} points scored` });
    add({ icon: '🛡️', title: 'Top defense', team: def.t, sub: `${def.pa} points allowed` });
  }
  return tiles;
}
