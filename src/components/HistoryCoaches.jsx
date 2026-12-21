import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';

// League History, Coaches: every coach's record, seasons, titles, Commissioner's Cups and playoff trips, counted from
// Season 8 and saved in History week.
const COLS = [['w', '📊', 'Record'], ['seasons', '📅', 'Seasons'], ['titles', '🏆', 'Champions'], ['cups', '🥇', "Commish's Cup"], ['playoffs', '🏅', 'Playoffs']];

export default function HistoryCoaches({ tc }) {
  if (!tc) return <p className="dim">Opening the coaches' records...</p>;
  if (!tc.coaches?.length) return <p className="dim">Coach records start when the first season ends on the site.</p>;
  return (
    <div className="hft-wrap">
      <table className="hft htr">
        <thead><tr><th>Coach</th>{COLS.map(([k, icon, label]) => <th key={k} className="plain"><span aria-hidden="true">{icon}</span>{label}</th>)}</tr></thead>
        <tbody>{tc.coaches.map((c, i) => {
          const teams = (c.teams || []).map(getTeam).filter(Boolean);
          return (
            <tr key={c.coach} style={{ '--team': teams[0]?.color }}>
              <td className="hft-team"><span className="hft-coach"><span className="hft-rank">{i + 1}</span>{teams.map((t) => <TeamBadge key={t.id} team={t} size="sm" />)}<b>{c.coach}</b></span></td>
              {COLS.map(([k]) => <td key={k}>{k === 'w' ? <b>{c.w}-{c.l}</b> : <b className={c[k] ? '' : 'zero'}>{c[k] || '–'}</b>}</td>)}
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}
