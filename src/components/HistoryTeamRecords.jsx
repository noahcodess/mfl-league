import React, { useEffect, useRef, useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { gameWhen } from '../lib/playoffRounds.js';
import { TEAM_GAME, TEAM_SEASON, teamRecordValue } from '../lib/teamRecords.js';

// Team records: the best team seasons and games (points, wins, yards, biggest win...). The holder shows; tap the title for
// #2 to #5. pick: the record a search opened.
const MEDAL = ['gold', 'silver', 'bronze'];

function sub(key, r, scope) {
  if (scope === 'game') { const o = getTeam(r.o); return `${r.pf}-${r.pa} vs ${o?.code || r.o} · S${r.s} ${gameWhen({ kind: r.k, week: r.w })}`; }
  return `Season ${r.s} · ${r.w}-${r.l}`;
}

function Card({ label, rows, scope, k, lit }) {
  const [open, setOpen] = useState(lit), box = useRef(null), list = rows || [];
  useEffect(() => { if (lit) box.current?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, [lit]);
  return (
    <article ref={box} className={`hc hft-card${open ? ' open' : ''}${lit ? ' hc-lit' : ''}`}>
      <button type="button" className="hc-title" disabled={list.length < 2} aria-expanded={open} onClick={() => setOpen(!open)}><b>{label}</b>{list.length > 1 && <i aria-hidden="true" />}</button>
      {!list.length ? <p className="hc-empty dim">No one yet</p> : (
        <ol className="hc-rest">
          {(open ? list : list.slice(0, 1)).map((r, i) => {
            const t = getTeam(r.t);
            return (
              <li key={`${r.t}-${r.s}-${r.g}`} className={i === 0 ? 'first' : ''}>
                <span className={`hrb hrb-${MEDAL[i] || 'plain'}`}>{i === 0 && <i className="hrb-crown" aria-hidden="true" />}#{i + 1}</span>
                <span className="hc-who">{t && <TeamBadge team={t} size={i === 0 ? 'md' : 'sm'} />}<span className="hc-name"><b>{t?.name || r.t}</b><small>{sub(k, r, scope)}</small></span></span>
                <span className="hc-val"><b>{teamRecordValue(k, r, scope)}</b></span>
              </li>
            );
          })}
        </ol>
      )}
    </article>
  );
}

export default function HistoryTeamRecords({ teams, pick }) {
  return (
    <div className="hg-grid">
      {TEAM_SEASON.map(([k, label]) => <Card key={`s${k}`} k={k} label={label} rows={teams?.season?.[k]} scope="season" lit={pick === `season-${k}`} />)}
      {TEAM_GAME.map(([k, label]) => <Card key={`g${k}`} k={k} label={label} rows={teams?.game?.[k]} scope="game" lit={pick === `game-${k}`} />)}
    </div>
  );
}
