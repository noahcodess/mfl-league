import React, { useEffect, useState } from 'react';
import TeamPicker, { lastTeam, seeTeam } from '../components/TeamPicker.jsx';
import TeamHead from '../components/TeamHead.jsx';
import Roster from '../components/Roster.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import PickList from '../components/PickList.jsx';
import { getTeam, currentSeason } from '../data/teams.js';
import { getPlayers, getVacancies } from '../data/players.js';
import { getPicks } from '../data/picks.js';
import { links } from '../lib/router.js';
import { usePotentials } from '../data/potentials.js';
import { usePlayerTraits } from '../data/traits.js';

// League → Teams: the team bar on top, then that team: who they are (rankings, fans, cap, coach), the roster (tap a player for his card) and their draft picks.
// The Teams button has no team in it, so it opens the one you looked at last. rosterOnly: just the team (the booth opens it that way).
export default function TeamPage({ teamId: asked, viewer, rosterOnly }) {
  const teamId = asked || lastTeam();
  const [open, setOpen] = useState(null), team = getTeam(teamId);
  const potentials = usePotentials(viewer ? `${viewer.user_id}-${viewer.team_id}-${viewer.role}` : null), traits = usePlayerTraits(viewer ? `${viewer.user_id}-${viewer.role}` : null, teamId);
  useEffect(() => { if (team && !rosterOnly) seeTeam(team.id); }, [team?.id, rosterOnly]);
  if (!team) return <p>Team not found. <a href={links.team(lastTeam())}>Back to Teams</a></p>;
  const isMine = viewer?.team_id === team.id, sees = isMine || viewer?.role === 'commissioner' || !!viewer?.site_owner;
  return (
    <div className="mt" style={{ '--tc': team.color, '--ta': team.accent, '--team': team.color, '--team-accent': team.accent }}>
      {!rosterOnly && <TeamPicker teamId={team.id} />}
      <TeamHead team={team} mine={isMine && viewer?.role === 'coach'} />
      <Roster players={getPlayers(team.id)} vacancies={getVacancies(team.id)} team={team} onOpen={setOpen} insider={sees ? potentials.map : null} />
      <section className="mt-sec"><header><h2>Draft picks</h2></header><PickList picks={getPicks(team.id)} currentSeason={currentSeason()} /></section>
      <PlayerModal player={open} team={team} myTeamId={viewer?.role === 'coach' ? viewer.team_id : null} canSeePotential={sees} potential={open && potentials.loaded ? (potentials.map[open.id] ?? null) : undefined} traits={open ? traits[open.id] : null} onClose={() => setOpen(null)} />
    </div>
  );
}
