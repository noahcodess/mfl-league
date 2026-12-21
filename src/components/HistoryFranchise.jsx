// League History → Teams → Record books: pick a team and see its trophies and all-time record, then its own record book:
// the top 5 in every category counting only what players did for that team ("most touchdowns ever by a Creeper").
// start: the team to open on. spot: a search result ({ scope, cat }).
import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import TeamBadge from './TeamBadge.jsx';
import { SCOPES, catsFor } from '../lib/historyFormat.js';
import { useTeamHistory } from '../data/history.js';
import { getTeams, getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

function Facts({ r, f }) {
  const list = [['🏆', r?.titles, 'Craft Bowl titles'], ['🥇', r?.cups, "Commissioner's Cups"], ['👑', r?.conf, 'Conference titles'], ['🎖️', r?.bowls, 'Craft Bowl trips'], ['🏅', r?.playoffs, 'Playoff trips'],
    ['📊', r && `${r.w}-${r.l}`, 'All-time'], ['⚔️', f && f.cw + f.cl > 0 && `${f.cw}-${f.cl}`, 'In conference'], ['📈', f?.best && `${f.best.w}-${f.best.l}`, f?.best && `Best season (S${f.best.s})`]];
  return <div className="hfr-facts">{list.filter(([, v]) => v || v === 0).map(([icon, v, label]) => <span key={label} className={v === 0 ? 'zero' : ''}><i aria-hidden="true">{icon}</i><b>{v}</b><small>{label}</small></span>)}</div>;
}

export default function HistoryFranchise({ board, tc, start, spot }) {
  const teams = getTeams(), [team, setTeam] = useState(start || teams[0]?.id), [scope, setScope] = useState(spot?.scope || 'career');
  const book = useTeamHistory(team), t = getTeam(team), lists = book?.records?.[scope] || {};
  const people = { ...(board.people || {}), ...(book?.people || {}) };
  return (
    <div style={{ '--team': t?.color }}>
      <div className="hfr-teams" role="tablist">
        {teams.map((x) => <button key={x.id} className={`hfr-team${x.id === team ? ' on' : ''}`} style={{ '--tc': x.color }} title={x.name} onClick={() => setTeam(x.id)}><TeamBadge team={x} size="sm" /></button>)}
      </div>
      <section className="hfr-head">
        {t && <a href={links.team(t.id)} title="Open the team page"><TeamBadge team={t} size="lg" /></a>}
        <div><h2>{t?.name}</h2><Facts r={tc?.teams?.find((x) => x.t === team)} f={board.teams?.franchise?.find((x) => x.t === team)} /></div>
      </section>
      <div className="seg hist-scope">
        {SCOPES.map((s) => <button key={s.key} className={s.key === scope ? 'on' : ''} onClick={() => setScope(s.key)}>{s.label}</button>)}
      </div>
      {!book && <p className="dim">Opening the {t?.name} record book...</p>}
      {book?.error && <div className="notice bad">Couldn't load it: {book.error}</div>}
      {book?.records && <HistoryGrid key={`${team}${scope}`} cats={catsFor(board.cats, scope)} rowsOf={(c) => lists[c.key]?.map((r) => ({ ...r, t: team }))} scope={scope} people={people} limit={5} pick={spot?.scope === scope && team === start ? spot.cat : null} />}
    </div>
  );
}
