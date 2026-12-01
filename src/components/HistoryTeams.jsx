import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import HistoryTeamRecords from './HistoryTeamRecords.jsx';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

// League History, Teams: every franchise's all-time and conference record, playoff trips, Craft Bowl titles and best
// season (tap a column to sort), the Craft Bowl champions by season, then the team records.
const pct = (w, l) => (w + l ? (w / (w + l)).toFixed(3).replace(/^0/, '') : '.000');
const COLS = [
  ['team', 'Team', null], ['rec', 'All-time', (r) => r.w - r.l * 0.001], ['pct', 'Win %', (r) => (r.w + r.l ? r.w / (r.w + r.l) : 0)],
  ['conf', 'Conference', (r) => (r.cw + r.cl ? r.cw / (r.cw + r.cl) : 0)], ['po', 'Playoffs', (r) => r.po], ['titles', 'Craft Bowls', (r) => r.titles * 100 + r.bowls],
  ['best', 'Best season', (r) => (r.best ? r.best.w - r.best.l * 0.01 : -1)],
];

export default function HistoryTeams({ board }) {
  const [sort, setSort] = useState('titles');
  const fr = board.teams?.franchise || [], by = COLS.find((c) => c[0] === sort)?.[2];
  const rows = by ? [...fr].sort((a, b) => by(b) - by(a) || b.w - a.w) : fr;
  const champs = (board.teams?.champions || []).filter((c) => c.r === 'champion');
  const runner = (s) => board.teams.champions.find((c) => c.s === s && c.r === 'craft_bowl_loss');
  return (
    <section className="hist-sec">
      <h2 className="hist-h">🏟️ Franchise records</h2>
      <div className="hft-wrap">
        <table className="hft">
          <thead><tr>{COLS.map(([k, label, f]) => <th key={k} className={k === sort ? 'on' : ''} onClick={f ? () => setSort(k) : undefined}>{label}{k === sort ? ' ▾' : ''}</th>)}</tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const t = getTeam(r.t);
              if (!t) return null;
              return (
                <tr key={r.t} style={{ '--team': t.color }}>
                  <td className="hft-team"><span className="hft-rank">{i + 1}</span><a href={links.team(t.id)}><TeamBadge team={t} size="sm" /><b>{t.name}</b></a></td>
                  <td><b>{r.w}-{r.l}</b></td><td>{pct(r.w, r.l)}</td><td>{r.cw}-{r.cl}</td><td>{r.po}</td>
                  <td className="hft-cups">{r.titles > 0 ? <span title={`Won in Season ${r.ty.join(', ')}`}>{'🏆'.repeat(Math.min(r.titles, 5))}{r.titles > 5 ? ` ×${r.titles}` : ''}</span> : <span className="dim">None</span>}<small className="dim"> · {r.bowls} trip{r.bowls === 1 ? '' : 's'}</small></td>
                  <td>{r.best ? `${r.best.w}-${r.best.l} (S${r.best.s})` : '-'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <h2 className="hist-h">🏆 Craft Bowl champions</h2>
      <ol className="hcb">
        {champs.map((c) => {
          const t = getTeam(c.t), ru = runner(c.s), rt = ru && getTeam(ru.t);
          return t && (
            <li key={c.s} style={{ '--team': t.color }}>
              <span className="hcb-s">Season {c.s}</span>
              <span className="hcb-champ"><TeamBadge team={t} size="md" /><b>{t.name}</b></span>
              {rt && <small className="dim">beat <TeamBadge team={rt} size="sm" /> {rt.name}</small>}
            </li>
          );
        })}
      </ol>
      <HistoryTeamRecords teams={board.teams} />
    </section>
  );
}
