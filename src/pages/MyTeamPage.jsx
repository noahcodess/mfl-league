import React, { useState } from 'react';
import Tabs from '../components/Tabs.jsx';
import TeamHead from '../components/TeamHead.jsx';
import TeamOverview from '../components/TeamOverview.jsx';
import Roster from '../components/Roster.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import DraftTab from '../components/DraftTab.jsx';
import TeamSchedule from '../components/TeamSchedule.jsx';
import FreeAgentsPage from './FreeAgentsPage.jsx';
import TradesPage from './TradesPage.jsx';
import { getTeam, isTestMode } from '../data/teams.js';
import { getPlayers, getVacancies } from '../data/players.js';
import { usePotentials } from '../data/potentials.js';
import { usePlayerTraits } from '../data/traits.js';
import { useTrades } from '../data/trades.js';

// My Team → Roster: the lineup on the field, the depth chart, and picking the returner.
function RosterTab({ team, viewer }) {
  const [open, setOpen] = useState(null), key = `${viewer.user_id}-${viewer.team_id}`, potentials = usePotentials(key), traits = usePlayerTraits(key, team.id);
  return (
    <>
      <Roster players={getPlayers(team.id)} vacancies={getVacancies(team.id)} team={team} onOpen={setOpen} insider={potentials.map} canPick />
      <PlayerModal player={open} team={team} myTeamId={team.id} canSeePotential traits={open ? traits[open.id] : null} potential={open && potentials.loaded ? (potentials.map[open.id] ?? null) : undefined} onClose={() => setOpen(null)} />
    </>
  );
}

// My Team: everything about your own team, one job per tab. Home has the team and what needs you right now; the rest are where you do it.
export default function MyTeamPage({ viewer, reload, initialTab }) {
  const team = getTeam(viewer.team_id), offers = (useTrades(viewer.user_id) || []).filter((t) => t.to === viewer.team_id && t.status === 'pending').length;
  if (!team) return <div className="notice">You don't have a team yet. The commissioner will assign you one.</div>;
  const tab = (key, label, render, count) => ({ key, label, count, render: () => <>{key !== 'overview' && <TeamHead team={team} slim />}{render()}</> });
  return (
    <div className="mt" style={{ '--tc': team.color, '--ta': team.accent, '--team': team.color, '--team-accent': team.accent }}>
      {isTestMode() && <p className="mt-test"><b>Test mode is on.</b> You and a bot both run this team. It only handles what you leave undone, and nothing you do here is real.</p>}
      <Tabs look="line" initial={initialTab} tabs={[
        tab('overview', 'Home', () => <TeamOverview viewer={viewer} reload={reload} />),
        tab('roster', 'Roster', () => <RosterTab team={team} viewer={viewer} />),
        tab('fa', 'Free agents', () => <FreeAgentsPage viewer={viewer} />),
        tab('trades', 'Trades', () => <TradesPage viewer={viewer} />, offers),
        tab('schedule', 'Schedule', () => <TeamSchedule teamId={team.id} canPick />),
        tab('picks', 'Draft', () => <DraftTab viewer={viewer} />),
      ]} />
    </div>
  );
}
