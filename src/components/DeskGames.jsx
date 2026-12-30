// The Commissioner's Desk → Games: everything with a date on it. The season's games, the playoffs, preseason, the league's dates, and the Craft Bowls to come.
import React from 'react';
import Tabs from './Tabs.jsx';
import ScheduleEditor from './ScheduleEditor.jsx';
import SeasonGames from './SeasonGames.jsx';
import PreseasonGames from './PreseasonGames.jsx';
import PlayoffGames from './PlayoffGames.jsx';
import CraftBowlTab from './CraftBowlTab.jsx';
import { currentWeek } from '../data/teams.js';

export default function DeskGames({ canControl, sub }) {
  return (
    <Tabs look="line" initial={sub || (currentWeek() > 13 ? 'playoffs' : 'games')} tabs={[
      { key: 'games', label: 'Regular season', render: () => <SeasonGames canControl={canControl} /> },
      { key: 'playoffs', label: 'Playoffs', render: () => <PlayoffGames canControl={canControl} /> },
      { key: 'preseason', label: 'Preseason', render: () => <div className="ofc-panel"><div className="ofc-body mt"><PreseasonGames canControl={canControl} /></div></div> },
      { key: 'dates', label: 'Dates', render: () => <ScheduleEditor canControl={canControl} /> },
      { key: 'bowls', label: 'Craft Bowls', render: () => <div className="ofc-panel"><div className="ofc-body"><CraftBowlTab canControl={canControl} /></div></div> },
    ]} />
  );
}
