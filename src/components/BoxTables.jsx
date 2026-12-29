// One team's half of a box score: passing, rushing, receiving, defense, kicking and returns. Tap a column to sort by it, tap a player for his card.
import React, { useState } from 'react';
import { getAllPlayers } from '../data/players.js';
import { openPlayerCard } from '../lib/playerCard.js';

const pct = (a, b) => (b ? `${Math.round((100 * a) / b)}%` : '-'), avg = (a, b) => (b ? (a / b).toFixed(1) : '-');
// Each table: [title, which players show, columns as [label, value(stats), sort number(stats), what it means]].
const TABLES = [
  ['Passing', (s) => s.att, [['C/ATT', (s) => `${s.cmp || 0}/${s.att}`, (s) => s.cmp || 0], ['PCT', (s) => pct(s.cmp || 0, s.att), (s) => (s.cmp || 0) / s.att], ['YDS', (s) => s.pyds || 0], ['Y/A', (s) => avg(s.pyds || 0, s.att), (s) => (s.pyds || 0) / s.att], ['TD', (s) => s.ptd || 0], ['INT', (s) => s.int || 0], ['SCK', (s) => s.sk || 0], ['LNG', (s) => s.plong || 0]]],
  ['Rushing', (s) => s.car, [['CAR', (s) => s.car], ['YDS', (s) => s.ryds || 0], ['AVG', (s) => avg(s.ryds || 0, s.car), (s) => (s.ryds || 0) / s.car], ['TD', (s) => s.rtd || 0], ['LNG', (s) => s.rlong || 0], ['BRK', (s) => s.brk || 0, null, 'Broken tackles'], ['FUM', (s) => s.fum || 0]]],
  ['Receiving', (s) => s.tgt, [['REC', (s) => s.rec || 0], ['TGT', (s) => s.tgt], ['YDS', (s) => s.recyds || 0], ['AVG', (s) => avg(s.recyds || 0, s.rec), (s) => (s.recyds || 0) / (s.rec || 1)], ['TD', (s) => s.rectd || 0], ['YAC', (s) => s.yac || 0, null, 'Yards after the catch'], ['LNG', (s) => s.reclong || 0], ['DRP', (s) => s.drops || 0]]],
  ['Defense', (s) => s.tkl || s.sacks || s.dint || s.pd || s.pres, [['TKL', (s) => s.tkl || 0], ['TFL', (s) => s.tfl || 0, null, 'Tackles for a loss'], ['SCK', (s) => s.sacks || 0], ['PRS', (s) => s.pres || 0, null, 'Pressures'], ['INT', (s) => s.dint || 0], ['PD', (s) => s.pd || 0, null, 'Passes broken up'], ['FF', (s) => s.ff || 0, null, 'Forced fumbles'], ['FR', (s) => s.fr || 0, null, 'Fumble recoveries'], ['MISS', (s) => s.miss || 0, null, 'Missed tackles']]],
  ['Kicking and returns', (s) => s.fga || s.xpa || s.punts || s.kr || s.pr, [['FG', (s) => `${s.fgm || 0}/${s.fga || 0}`, (s) => s.fgm || 0], ['LNG', (s) => s.fglong || 0], ['XP', (s) => `${s.xpm || 0}/${s.xpa || 0}`, (s) => s.xpm || 0], ['PUNT', (s) => s.punts || 0], ['AVG', (s) => avg(s.puntyds || 0, s.punts), (s) => (s.puntyds || 0) / (s.punts || 1), 'Yards a punt'], ['KR', (s) => s.kryds || 0, null, 'Kickoff return yards'], ['PR', (s) => s.pryds || 0, null, 'Punt return yards']]],
];

function Table({ title, rows, cols }) {
  const key = cols.findIndex((c) => ['YDS', 'TKL', 'FG'].includes(c[0])), [sort, setSort] = useState(key < 0 ? 0 : key);
  if (!rows.length) return null;
  const num = (c, s) => Number((c[2] || c[1])(s)) || 0, list = [...rows].sort((a, b) => num(cols[sort], b.s) - num(cols[sort], a.s));
  const card = (id) => { const p = getAllPlayers().find((x) => x.id === id); if (p) openPlayerCard(p); };
  return (
    <div className="bx-wrap">
      <table className="bx-table">
        <thead><tr><th>{title}</th>{cols.map((c, i) => <th key={c[0]} className={sort === i ? 'on' : ''}><button title={c[3] ? `${c[3]}. Tap to sort` : 'Tap to sort'} onClick={() => setSort(i)}>{c[0]}</button></th>)}</tr></thead>
        <tbody>{list.map(({ p, s }) => <tr key={p.id}><td><button onClick={() => card(p.id)}>{p.name}<small>{p.pos}</small></button></td>{cols.map((c, i) => { const v = c[1](s); return <td key={c[0]} className={`${sort === i ? 'on' : ''}${v === 0 || v === '0/0' ? ' zero' : ''}`}>{v}</td>; })}</tr>)}</tbody>
      </table>
    </div>
  );
}

// players: { id: stats }. names: { id: { id, name, pos, side } }.
export default function BoxTables({ players, names, side }) {
  const rows = Object.entries(players).map(([id, s]) => ({ p: names[id], s })).filter((r) => r.p && r.p.side === side);
  return <div className="bx">{TABLES.map(([title, show, cols]) => <Table key={title + side} title={title} rows={rows.filter((r) => show(r.s))} cols={cols} />)}</div>;
}
