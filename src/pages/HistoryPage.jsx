import React from 'react';
import Tabs from '../components/Tabs.jsx';
import HistoryRecords from '../components/HistoryRecords.jsx';
import HistorySeasons from '../components/HistorySeasons.jsx';
import HistoryTeams from '../components/HistoryTeams.jsx';
import HistoryFranchise from '../components/HistoryFranchise.jsx';
import HistoryTrophies from '../components/HistoryTrophies.jsx';
import { useHistory } from '../data/history.js';
import { links } from '../lib/router.js';

// League History (League → History): every record kept on the site, like a football video game's record book.
// Team history (the trophy case and coach records), Records (top 5 all-time, by season, career or game), Season by season (each season's top 3), Teams, and each team's own
// record book (Team record books).
export default function HistoryPage() {
  const board = useHistory();
  return (
    <div className="hist">
      <div className="page-head hist-head">
        <a className="btn small ghost" href={links.league}>← League</a>
        <div><h1>📜 League History</h1><p className="dim">Every stat since the site started keeping score, plus every Craft Bowl champion. Records get harder to break every season.</p></div>
      </div>
      {!board && <p className="dim">Opening the record book...</p>}
      {board?.error && <div className="notice bad">Couldn't load the history: {board.error}</div>}
      {board && !board.error && (
        <Tabs tabs={[
          { key: 'trophies', label: '🏆 Team history', render: () => <HistoryTrophies /> },
          { key: 'records', label: '🏅 Records', render: () => <HistoryRecords board={board} /> },
          { key: 'seasons', label: '📅 Season by season', render: () => <HistorySeasons board={board} /> },
          { key: 'teams', label: '🏟️ Teams', render: () => <HistoryTeams board={board} /> },
          { key: 'books', label: '📕 Team record books', render: () => <HistoryFranchise board={board} /> },
        ]} />
      )}
    </div>
  );
}
