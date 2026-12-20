import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';

// Team history, part two: every coach's record (counted from Season 8, when the site started saving seasons) and the
// official seasons, newest first: champion, Craft Bowl score, Commissioner's Cup and conference winners.
const Team = ({ id }) => { const t = getTeam(id); return t ? <span className="htr-tm"><TeamBadge team={t} size="sm" />{t.name}</span> : null; };

export default function HistoryCoaches({ coaches = [], seasons = [], latest }) {
  return (
    <>
      <h2 className="hist-h">🧢 Coach records</h2>
      {coaches.length === 0 ? <p className="dim">Coach records start when the first season ends on the site.</p> : (
        <div className="hft-wrap">
          <table className="hft">
            <thead><tr><th>Coach</th><th>Record</th><th>Seasons</th><th>🏆</th><th>🥇</th><th>🏅</th><th>Teams</th></tr></thead>
            <tbody>{coaches.map((c) => (
              <tr key={c.coach}><td><b>{c.coach}</b></td><td><b>{c.w}-{c.l}</b></td><td>{c.seasons}</td><td>{c.titles}</td><td>{c.cups}</td><td>{c.playoffs}</td>
                <td>{(c.teams || []).map((t) => <Team key={t} id={t} />)}</td></tr>
            ))}</tbody>
          </table>
        </div>
      )}
      <h2 className="hist-h">📅 Official seasons</h2>
      {seasons.length === 0 ? <p className="dim">A season becomes official when the commissioner ends it after the Craft Bowl.</p> : (
        <ol className="htr-seasons">{seasons.map((s) => (
          <li key={s.season} className={s.season === latest ? 'htr-hot' : ''}>
            <span className="htr-s">Season {s.season}{s.season === latest ? ' ✨' : ''}</span>
            <span>🏆 <Team id={s.champion} /> <small className="dim">{s.score}</small></span>
            <small className="dim">🥇 <Team id={s.cup} /> · 👑 {Object.values(s.conf || {}).map((t) => <Team key={t} id={t} />)}</small>
          </li>
        ))}</ol>
      )}
    </>
  );
}
