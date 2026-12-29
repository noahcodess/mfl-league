import React, { useState } from 'react';
import ChampionRoll from './ChampionRoll.jsx';
import HistoryTrophies from './HistoryTrophies.jsx';
import HistoryTeamRecords from './HistoryTeamRecords.jsx';
import HistoryFranchise from './HistoryFranchise.jsx';

// League History, Teams: everything about teams in one place. The trophy case (every Craft Bowl champion, then every team's titles and all-time record),
// the team records (best games and seasons by a team), and each team's own record book. Tap a team in the trophy case to
// open its book. spot: a search result ({ view, team, scope, cat }) to open on.
const VIEWS = [['case', 'Trophy case'], ['records', 'Team records'], ['books', 'Record books']];

export default function HistoryTeams({ board, tc, spot }) {
  const [at, setAt] = useState({ view: spot?.view || 'case', team: spot?.team });
  return (
    <section>
      <div className="seg hist-scope">
        {VIEWS.map(([k, label]) => <button key={k} className={k === at.view ? 'on' : ''} onClick={() => setAt({ ...at, view: k })}>{label}</button>)}
      </div>
      {at.view === 'case' && <><ChampionRoll /><HistoryTrophies tc={tc} onTeam={(team) => setAt({ view: 'books', team })} /></>}
      {at.view === 'records' && <HistoryTeamRecords teams={board.teams} pick={spot?.view === 'records' ? spot.cat : null} />}
      {at.view === 'books' && <HistoryFranchise key={at.team} board={board} tc={tc} start={at.team} spot={spot?.view === 'books' && spot.team === at.team ? spot : null} />}
    </section>
  );
}
