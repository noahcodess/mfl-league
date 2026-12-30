// The Commissioner's Desk → Games: everything with a date on it. The season's games, the playoffs, preseason, the league's dates, and the Craft Bowls to come. It opens on
// what matters at this time of year (deskSeason.js).
import React from 'react';
import Tabs from './Tabs.jsx';
import ScheduleEditor from './ScheduleEditor.jsx';
import SeasonGames from './SeasonGames.jsx';
import PreseasonGames from './PreseasonGames.jsx';
import PlayoffGames from './PlayoffGames.jsx';
import CraftBowlTab from './CraftBowlTab.jsx';
import { deskSeason } from '../lib/deskSeason.js';

export default function DeskGames({ canControl, desk, sub }) {
  const { opens } = deskSeason();
  if (!sub && opens === 'preseason' && !desk.games) return <p className="ofc-none">Loading the games...</p>;
  const made = desk.games?.some((g) => g.kind === 'regular'), first = opens === 'preseason' && !made ? 'games' : opens;   // no schedule yet: making it comes first
  return (
    <Tabs look="line" initial={sub || first} tabs={[
      { key: 'games', label: 'Regular season', render: () => <SeasonGames canControl={canControl} /> },
      { key: 'playoffs', label: 'Playoffs', render: () => <PlayoffGames canControl={canControl} /> },
      { key: 'preseason', label: 'Preseason', render: () => <div className="ofc-panel"><div className="ofc-body mt"><PreseasonGames canControl={canControl} /></div></div> },
      { key: 'dates', label: 'Dates', render: () => <ScheduleEditor canControl={canControl} /> },
      { key: 'bowls', label: 'Craft Bowls', render: () => <div className="ofc-panel"><div className="ofc-body"><CraftBowlTab canControl={canControl} /></div></div> },
    ]} />
  );
}
