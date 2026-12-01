import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { gameWhen } from '../lib/playoffRounds.js';

// League History, team records: the top 5 team games (points, biggest win, yards) and team seasons (wins, points,
// fewest allowed, differential, yards, and the fewest sacks allowed per play, where more plays with fewer sacks wins).
const GAME = [['pts', 'Most points in a game'], ['margin', 'Biggest win'], ['yds', 'Most total yards'], ['pyds', 'Most passing yards'], ['ryds', 'Most rushing yards']];
const SEASON = [['wins', 'Most wins in a season'], ['pf', 'Most points in a season'], ['pa', 'Fewest points allowed (full season)'], ['diff', 'Best point differential'],
  ['yds', 'Most total yards in a season'], ['sackrate', 'Fewest sacks allowed per play']];
const MEDAL = ['gold', 'silver', 'bronze'];

function value(key, r, scope) {
  if (key === 'sackrate') return `${Number(r.v).toFixed(2)}%`;
  if (key === 'margin') return `+${r.v}`;
  if (key === 'diff') return `${r.v > 0 ? '+' : ''}${r.v}`;
  return Number(r.v).toLocaleString() + (scope === 'game' && key !== 'pts' ? ' yds' : '');
}

function sub(key, r, scope) {
  if (scope === 'game') { const o = getTeam(r.o); return `${r.pf}-${r.pa} vs ${o?.code || r.o} · S${r.s} ${gameWhen({ kind: r.k, week: r.w })}`; }
  return `Season ${r.s} · ${r.w}-${r.l}${key === 'sackrate' ? ' · adjusted' : ''}`;
}

function Card({ label, rows, scope, k }) {
  return (
    <article className="hc hft-card">
      <header><b>{label}</b><small>{scope === 'game' ? 'Team · single game' : 'Team · single season'}</small></header>
      {!rows?.length ? <p className="hc-empty dim">No one yet.</p> : (
        <ol className="hc-rest">
          {rows.map((r, i) => {
            const t = getTeam(r.t);
            return (
              <li key={`${r.t}-${r.s}-${r.g}`} className={i === 0 ? 'first' : ''}>
                <span className={`hrb hrb-${MEDAL[i] || 'plain'}`}>{i === 0 && <i className="hrb-crown" aria-hidden="true" />}#{i + 1}</span>
                <span className="hc-who">{t && <TeamBadge team={t} size={i === 0 ? 'md' : 'sm'} />}<span className="hc-name"><b>{t?.name || r.t}</b><small>{sub(k, r, scope)}</small></span></span>
                <span className="hc-val"><b>{value(k, r, scope)}</b></span>
              </li>
            );
          })}
        </ol>
      )}
    </article>
  );
}

export default function HistoryTeamRecords({ teams }) {
  return (
    <>
      <h2 className="hist-h">📈 Team records</h2>
      <div className="hg-grid">
        {SEASON.map(([k, label]) => <Card key={k} k={k} label={label} rows={teams?.season?.[k]} scope="season" />)}
        {GAME.map(([k, label]) => <Card key={k} k={k} label={label} rows={teams?.game?.[k]} scope="game" />)}
      </div>
    </>
  );
}
