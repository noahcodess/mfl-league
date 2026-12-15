// League History → Team Record Books: pick a team and see its own record book, the top 5 in every category counting only
// what players did for that team ("most touchdowns ever by a Creeper"), as a single season, a career or a single game.
import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import TeamBadge from './TeamBadge.jsx';
import { SCOPES, catsFor } from '../lib/historyFormat.js';
import { useTeamHistory } from '../data/history.js';
import { getTeams, getTeam } from '../data/teams.js';

export default function HistoryFranchise({ board, start }) {
  const teams = getTeams(), [team, setTeam] = useState(start || teams[0]?.id), [scope, setScope] = useState('career');
  const book = useTeamHistory(team), t = getTeam(team), lists = book?.records?.[scope] || {};
  const people = { ...(board.people || {}), ...(book?.people || {}) };
  return (
    <section className="hist-sec" style={{ '--team': t?.color }}>
      <div className="hfr-teams" role="tablist">
        {teams.map((x) => <button key={x.id} className={`hfr-team${x.id === team ? ' on' : ''}`} style={{ '--tc': x.color }} title={x.name} onClick={() => setTeam(x.id)}><TeamBadge team={x} size="sm" /></button>)}
      </div>
      <h2 className="hist-h hfr-title">{t && <TeamBadge team={t} size="md" />} {t?.name} record book</h2>
      <div className="seg hist-scope">
        {SCOPES.map((s) => <button key={s.key} className={s.key === scope ? 'on' : ''} onClick={() => setScope(s.key)}>{s.icon} {s.label}</button>)}
      </div>
      <p className="dim hist-note">Only what players did for the {t?.name}. {scope === 'game' ? 'Every game counts, playoffs included.' : 'Regular season games only.'}</p>
      {!book && <p className="dim">Opening the {t?.name} record book...</p>}
      {book?.error && <div className="notice bad">Couldn't load it: {book.error}</div>}
      {book?.records && <HistoryGrid key={`${team}${scope}`} cats={catsFor(board.cats, scope)} rowsOf={(c) => lists[c.key]?.map((r) => ({ ...r, t: team }))} scope={scope} people={people} limit={5} />}
    </section>
  );
}
