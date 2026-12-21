import React, { useState } from 'react';
import HistorySearch from '../components/HistorySearch.jsx';
import HistoryPlayers from '../components/HistoryPlayers.jsx';
import HistoryTeams from '../components/HistoryTeams.jsx';
import HistoryCoaches from '../components/HistoryCoaches.jsx';
import HistorySeasons from '../components/HistorySeasons.jsx';
import { useHistory } from '../data/history.js';
import { useTrophyCase } from '../data/trophyCase.js';
import { links } from '../lib/router.js';

// League History (League → History): every record kept on the site, like a football video game's record book. A search box
// over all of it, then four tabs: Players (every stat's all-time top 5), Teams (trophy case, team records, each team's own
// record book), Coaches, and Seasons (each season's champion and leaders). spot: where a search result points.
const TABS = [['players', '🏅', 'Players'], ['teams', '🏆', 'Teams'], ['coaches', '🧢', 'Coaches'], ['seasons', '📅', 'Seasons']];

export default function HistoryPage() {
  const board = useHistory(), tc = useTrophyCase(), [spot, setSpot] = useState({ tab: 'players', n: 0 });
  const go = (where) => setSpot((s) => ({ ...where, n: s.n + 1 }));
  return (
    <div className="hist">
      <a className="back" href={links.league}>← League</a>
      <header className="hist-hero"><span aria-hidden="true">🏆</span><h1>League History</h1></header>
      {!board && <p className="dim">Opening the record book...</p>}
      {board?.error && <div className="notice bad">Couldn't load the history: {board.error}</div>}
      {board && !board.error && (
        <HistorySearch board={board} tc={tc} onGo={go}>
          <nav className="hist-tabs" role="tablist">
            {TABS.map(([k, icon, label]) => <button key={k} role="tab" aria-selected={k === spot.tab} className={k === spot.tab ? 'on' : ''} onClick={() => go({ tab: k })}><span aria-hidden="true">{icon}</span>{label}</button>)}
          </nav>
          <div key={spot.n} className="hist-body">
            {spot.tab === 'players' && <HistoryPlayers board={board} spot={spot} />}
            {spot.tab === 'teams' && <HistoryTeams board={board} tc={tc} spot={spot} />}
            {spot.tab === 'coaches' && <HistoryCoaches tc={tc} start={spot.coach} />}
            {spot.tab === 'seasons' && <HistorySeasons board={board} tc={tc} spot={spot} />}
          </div>
        </HistorySearch>
      )}
    </div>
  );
}
