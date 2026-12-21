import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { freshSeason } from '../data/trophyCase.js';
import { getTeam } from '../data/teams.js';

// The trophy case: every team's Craft Bowl titles, Commissioner's Cups (best record in the whole league), conference titles,
// Craft Bowl and playoff trips and all-time record (tap a column to sort, a team for its record book). It moves live as
// games are saved. What the season that just ended added shows as +1 until free agency opens.
const pct = (w, l) => (w + l ? (w / (w + l)).toFixed(3).replace(/^0/, '') : '.000');
const COLS = [
  ['titles', '🏆', 'Champions', (r) => r.titles * 1000 + r.bowls], ['cups', '🥇', "Commish's Cup", (r) => r.cups], ['conf', '👑', 'Conference', (r) => r.conf],
  ['bowls', '🎖️', 'Craft Bowls', (r) => r.bowls], ['playoffs', '🏅', 'Playoffs', (r) => r.playoffs], ['rec', '📊', 'All-time', (r) => (r.w + r.l ? r.w / (r.w + r.l) : 0)],
];
const TIP = { titles: 'Craft Bowls won', cups: 'Best record in the whole league', conf: 'Best record in the conference', bowls: 'Trips to the Craft Bowl', playoffs: 'Trips to the playoffs', rec: 'Every regular season and playoff game' };

export default function HistoryTrophies({ tc, onTeam }) {
  const [sort, setSort] = useState('titles');
  if (!tc) return <p className="dim">Opening the trophy case...</p>;
  if (tc.error) return <div className="notice bad">Couldn't load team history: {tc.error}</div>;
  const glow = freshSeason(tc), by = COLS.find((c) => c[0] === sort)[3];
  const rows = [...tc.teams].sort((a, b) => by(b) - by(a) || b.w - b.l - (a.w - a.l));
  const cell = (r, k) => <td key={k} className={k === sort ? 'on' : ''}><b className={r[k] ? '' : 'zero'}>{r[k] || '–'}</b>{glow && r.new?.[k] > 0 && <em className="htr-new">+{r.new[k]}</em>}</td>;
  return (
    <div className="hft-wrap">
      <table className="hft htr">
        <thead><tr><th>Team</th>{COLS.map(([k, icon, label]) => (
          <th key={k} className={k === sort ? 'on' : ''} title={TIP[k]} onClick={() => setSort(k)}><span aria-hidden="true">{icon}</span>{label}</th>
        ))}</tr></thead>
        <tbody>
          {rows.map((r, i) => {
            const t = getTeam(r.t);
            return t && (
              <tr key={r.t} style={{ '--team': t.color }}>
                <td className="hft-team"><button type="button" onClick={() => onTeam(t.id)}><span className="hft-rank">{i + 1}</span><TeamBadge team={t} size="sm" /><b>{t.name}</b></button></td>
                {['titles', 'cups', 'conf', 'bowls', 'playoffs'].map((k) => cell(r, k))}
                <td className={sort === 'rec' ? 'on' : ''}><b>{r.w}-{r.l}</b> <small className="dim">{pct(r.w, r.l)}</small>{glow && r.new?.w > 0 && <em className="htr-new soft">+{r.new.w}</em>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
