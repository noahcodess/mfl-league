import React, { useState } from 'react';
import StarRating from './StarRating.jsx';
import PosFilter from './PosFilter.jsx';
import { OfficeChoice } from './OfficeKit.jsx';
import { getTeam } from '../data/teams.js';

const Codes = ({ ids }) => (ids || []).map((id) => <i key={id}>{getTeam(id)?.code || id}</i>);

// The commissioner's secret board: every prospect left with his true potential, who scouted him and who's watching him. canPick: a Pick button on every row, for the
// team on the clock (it asks to confirm first).
export default function CommishBoard({ prospects, potentials, intel, onPickFor, canPick }) {
  const [q, setQ] = useState(''), [sort, setSort] = useState('pot'), [pos, setPos] = useState('ALL'), pot = (p) => potentials[p.id] ?? 0;
  const rows = prospects.filter((p) => (pos === 'ALL' || p.position === pos) && (!q || `${p.name} ${p.position} ${p.college}`.toLowerCase().includes(q.toLowerCase())))
    .sort(sort === 'pot' ? (a, b) => pot(b) - pot(a) || b.stars - a.stars : sort === 'now' ? (a, b) => b.stars - a.stars || pot(b) - pot(a) : (a, b) => (a.boardRank ?? 999) - (b.boardRank ?? 999));
  return (
    <div className="cboard">
      <div className="cboard-top">
        <input className="ofc-search" placeholder="Search name, position or college" value={q} onChange={(e) => setQ(e.target.value)} />
        <OfficeChoice label="Sort by" value={sort} onChange={setSort} options={[['pot', 'Potential'], ['now', 'Rating'], ['board', 'Board']]} />
      </div>
      <PosFilter players={prospects} value={pos} onChange={setPos} />
      <table>
        <thead><tr><th>#</th><th>Player</th><th>Pos</th><th>Rating</th><th>Potential</th><th>Scouted</th><th>Watching</th>{canPick && <th aria-label="Pick" />}</tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id}>
              <td>{p.boardRank}</td><td><b>{p.name}</b><small>{p.college}, {p.age}</small></td><td>{p.position}</td>
              <td><StarRating value={p.stars} /></td><td>{potentials[p.id] != null ? <StarRating value={potentials[p.id]} elite={potentials[p.id] === 5} /> : ''}</td>
              <td><Codes ids={intel.scouted[p.id]} /></td><td><Codes ids={intel.flagged[p.id]} /></td>
              {canPick && <td><button type="button" className="ofc-mini" onClick={() => onPickFor(p)}>Pick</button></td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="ofc-none">Nobody matches.</p>}
    </div>
  );
}
