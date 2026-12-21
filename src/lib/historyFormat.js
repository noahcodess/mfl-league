// How League History numbers read: each category's value, the small line under it (season, week, attempts) and who the
// player is (the league's own copy first, then the history's copy for retired players).
import { getAllPlayers } from '../data/players.js';
import { gameWhen } from './playoffRounds.js';

const DEN = { att: 'att', car: 'carries', rec: 'catches', fga: 'tries', punts: 'punts' };

// The big number. row: one entry from the board; cat: its category.
export function histValue(row, cat) {
  const v = Number(row.v);
  if (cat.kind === 'line') return `${row.n ?? 0} in ${Number(row.d || 0).toLocaleString()}`;
  if (cat.fmt === 'pct') return `${v.toFixed(1)}%`;
  if (cat.fmt === 'dec1') return v.toFixed(1);
  if (cat.fmt === 'yds') return `${Math.round(v)} yds`;
  return Math.round(v).toLocaleString();
}

// The small line: when it happened, plus what a rate was built on.
export function histSub(row, cat, scope) {
  const bits = [];
  if (scope === 'game') bits.push(`Season ${row.s} · ${gameWhen({ kind: row.k, week: row.w })}`);
  if (scope === 'season' && row.s) bits.push(`Season ${row.s}`);
  if (scope === 'career' && row.y) bits.push(`${row.y} season${row.y > 1 ? 's' : ''}`);
  if (cat.kind === 'line') bits.push('sacks / snaps');
  else if (cat.den && row.d) bits.push(`${Number(row.d).toLocaleString()} ${DEN[cat.den[0]] || ''}`.trim());
  return bits.join(' · ');
}

// The player behind an entry, shaped like a league player (id, name, position, number, looks, teamId).
export function histPerson(id, people) {
  const p = getAllPlayers().find((x) => x.id === id);
  if (p) return { player: p, live: true };
  const h = people?.[id];
  if (!h) return { player: { id, name: 'Unknown player', position: '', number: 0, looks: {} }, live: false };
  return { player: { id, name: h.name, position: h.pos, number: h.num, looks: h.looks || {}, nationality: h.nat, teamId: h.team, status: h.status }, live: false };
}

export const SCOPES = [
  { key: 'career', label: 'Career', icon: '🏛️' },
  { key: 'season', label: 'Single season', icon: '📅' },
  { key: 'game', label: 'Single game', icon: '⚡' },
];

// Which categories a records list shows: a longest play is one record, so it only shows with single games.
export const catsFor = (cats, scope) => (cats || []).filter((c) => (scope === 'game' ? c.game_ok : (c.kind !== 'max' || scope === 'leaders') && (scope !== 'season' || c.season_ok !== false)));   // games played is no single-season record
