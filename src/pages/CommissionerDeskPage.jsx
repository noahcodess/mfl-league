import React from 'react';
import Tabs from '../components/Tabs.jsx';
import OffseasonPanel from '../components/OffseasonPanel.jsx';
import WeekControl from '../components/WeekControl.jsx';
import ScheduleTab from '../components/ScheduleTab.jsx';
import CommishTrades from '../components/CommishTrades.jsx';
import CoachList from '../components/CoachList.jsx';
import AccountsPanel from '../components/AccountsPanel.jsx';
import TeamEditList from '../components/TeamEditList.jsx';
import PlayerEditList from '../components/PlayerEditList.jsx';
import TestTab from '../components/TestTab.jsx';
import CraftBowlTab from '../components/CraftBowlTab.jsx';
import AwardsTab from '../components/AwardsTab.jsx';
import { currentSeason, currentPhase, phaseName } from '../data/teams.js';
import { inSandbox } from '../data/sandbox.js';

// The Commissioner's Desk: every league office tool in one place, by tab. Season (game weeks), Schedule, Offseason (steps, draft settings, league
// rules), Trades, Teams (names, logos), Players (edit anyone), Coaches, Accounts, Awards (the season's award lists), Craft Bowl (logos, colors, stadiums), Test (the only TEST mode switch).
// Opens on Season while games are going and on Offseason when they aren't.
// Season (game weeks), Schedule, Teams (names, logos), Players (edit anyone), Trades, Coaches, Accounts, Test (the only TEST mode switch), Awards (the season's award lists), Craft Bowl (logos, colors, stadiums).
export default function CommissionerDeskPage({ canControl, reload, viewerKey, accountsReadOnly, testMode, initialTab }) {
  return (
    <div className="desk">
      <div className="console-head desk-head">
        <div className="desk-seal" aria-hidden>MFL</div>
        <div><small className="desk-kicker">League office</small><h1>Commissioner's Desk</h1><div className="dim">Season {currentSeason()} · {phaseName()}. You set the pace; the league does the rest.</div></div>
      </div>
      {!canControl && <div className="notice">View only. The commissioner runs the league with his key.</div>}
      <Tabs initial={initialTab || (currentPhase() === 'offseason' ? 'offseason' : 'season')} tabs={[
        { key: 'season', label: '🏟️ Season', render: () => <WeekControl canControl={canControl} reload={reload} /> },
        { key: 'schedule', label: '📅 Schedule', render: () => <ScheduleTab canControl={canControl} /> },
        { key: 'offseason', label: '📆 Offseason', render: () => <OffseasonPanel canControl={canControl} reload={reload} viewerKey={viewerKey} /> },
        { key: 'trades', label: '🔁 Trades', render: () => <CommishTrades canControl={canControl} /> },
        { key: 'teams', label: '🛡️ Teams', render: () => <TeamEditList canControl={canControl} reload={reload} /> },
        { key: 'players', label: '🏈 Players', render: () => <PlayerEditList canControl={canControl} reload={reload} /> },
        { key: 'coaches', label: '🧢 Coaches', render: () => <CoachList canControl={canControl} /> },
        { key: 'accounts', label: '👥 Accounts', render: () => <AccountsPanel readOnly={accountsReadOnly} testMode={testMode} /> },
        { key: 'awards', label: '🏅 Awards', render: () => <AwardsTab canControl={canControl} /> },
        { key: 'craftbowl', label: '🏆 Craft Bowl', render: () => <CraftBowlTab canControl={canControl} /> },
        { key: 'test', label: inSandbox() ? '🧪 Test mode (on)' : '🧪 Test mode', render: () => <TestTab canControl={canControl} reload={reload} /> },
      ]} />
    </div>
  );
}
