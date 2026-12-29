// What a farewell tribute says about a player: his biggest career numbers (up to 4 tiles), his best season, what he did a
// game, and where he ranks in his retirement class. Works from the season totals farewell_stats returns.
import { groupOf, statLine } from './awardMath.js';

const n = (s, k) => s[k] || 0, sum = (...ks) => (s) => ks.reduce((t, k) => t + n(s, k), 0), per = (a, b) => (s) => (b(s) ? a(s) / b(s) : 0);
const T = (label, get, dp = 0, end = '') => ({ label, get, dp, end });
const RB_TD = sum('rtd', 'rectd'), TILES = {
  QB: [T('Passing yards', sum('pyds')), T('Passing touchdowns', sum('ptd')), T('Completions', (s) => (s.att ? (n(s, 'cmp') / s.att) * 100 : 0), 1, '%'), T('Rushing yards', sum('ryds'))],
  RB: [T('Rushing yards', sum('ryds')), T('Touchdowns', RB_TD), T('Yards a carry', per(sum('ryds'), sum('car')), 1), T('Broken tackles', sum('brk'))],
  WR: [T('Catches', sum('rec')), T('Receiving yards', sum('recyds')), T('Touchdowns', sum('rectd')), T('Yards a catch', per(sum('recyds'), sum('rec')), 1)],
  OL: [T('Sacks allowed', sum('sa')), T('Pressures allowed', sum('pa'))],
  DL: [T('Tackles', sum('tkl')), T('Sacks', sum('sacks')), T('Tackles for loss', sum('tfl')), T('Pressures', sum('pres'))],
  LB: [T('Tackles', sum('tkl')), T('Sacks', sum('sacks')), T('Interceptions', sum('dint')), T('Tackles for loss', sum('tfl'))],
  DB: [T('Interceptions', sum('dint')), T('Passes broken up', sum('pd')), T('Tackles', sum('tkl')), T('Forced fumbles', sum('ff'))],
  ST: [T('Field goals', sum('fgm')), T('Longest field goal', sum('fglong')), T('Extra points', sum('xpm'))],
};
TILES.TE = TILES.WR;
// What the class is ranked on: [what it's called, how to count it].
const RANKS = [['passing yards', sum('pyds')], ['passing touchdowns', sum('ptd')], ['rushing yards', sum('ryds')], ['catches', sum('rec')], ['receiving yards', sum('recyds')], ['receiving touchdowns', sum('rectd')], ['rushing touchdowns', sum('rtd')],
  ['sacks', sum('sacks')], ['interceptions', sum('dint')], ['passes broken up', sum('pd')], ['tackles', sum('tkl')], ['tackles for loss', sum('tfl')], ['pressures', sum('pres')], ['forced fumbles', sum('ff')]];
const PLACE = ['Most', '2nd most', '3rd most'];

// "0 sacks" isn't a tribute, but 0 sacks allowed is. Big numbers get commas.
export const tidyLine = (s, pos) => statLine(s, pos).split(' · ').filter((x) => !/^0 /.test(x) || ['QB', 'OL'].includes(groupOf(pos))).join(' · ').replace(/\d{4,}/g, (v) => Number(v).toLocaleString('en-US'));

// His biggest career numbers, up to 4: { label, value, dp, end }. showTile: one as text.
export function careerTiles(s, pos, games) {
  const g = groupOf(pos), tiles = (TILES[g] || []).map((t) => ({ label: t.label, value: t.get(s), dp: t.dp, end: t.end })).filter((t) => t.value > 0 || g === 'OL');
  if (tiles.length < 4) tiles.push({ label: 'Games', value: games, dp: 0, end: '' });
  return tiles.slice(0, 4);
}
export const showTile = (t) => `${t.value.toLocaleString('en-US', { minimumFractionDigits: t.dp, maximumFractionDigits: t.dp })}${t.end}`;

// careers: { id: { s (career totals), pos, games, seasons: [{ season, games, s, value }] } } for the whole class. Returns the same ids: { tiles, best, ranks, avg }.
export function farewellStories(careers) {
  const ids = Object.keys(careers), board = RANKS.map(([label, get]) => [label, ids.map((id) => [id, get(careers[id].s)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1])]);
  return Object.fromEntries(ids.map((id) => {
    const c = careers[id];
    const top = [...c.seasons].sort((a, b) => b.value - a.value || b.season - a.season)[0];
    const ranks = board.map(([label, list]) => [list.findIndex(([x]) => x === id), label]).filter(([k]) => k >= 0 && k < 3).sort((a, b) => a[0] - b[0]).slice(0, 2).map(([k, label]) => `${PLACE[k]} ${label} in the class`);
    return [id, { tiles: careerTiles(c.s, c.pos, c.games), ranks, best: c.seasons.length > 1 && top ? { season: top.season, line: tidyLine(top.s, c.pos) } : null }];
  }));
}
