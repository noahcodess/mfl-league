import React, { useState } from 'react';
import TeamHead from './TeamHead.jsx';
import TeamTodo from './TeamTodo.jsx';
import ContractWatch from './ContractWatch.jsx';
import LockerRoom from './LockerRoom.jsx';
import PlayerModal from './PlayerModal.jsx';
import NegotiationModal from './NegotiationModal.jsx';
import { getTeam } from '../data/teams.js';
import { getPlayers } from '../data/players.js';
import { usePotentials } from '../data/potentials.js';
import { usePlayerTraits } from '../data/traits.js';
import { useNegotiations } from '../data/negotiations.js';
import { useResignWindow, useResignBoard } from '../data/resignWindow.js';

// My Team → Home: the team, what needs him right now, contracts, and the locker room. Everything else has its own tab.
export default function TeamOverview({ viewer, reload }) {
  const [open, setOpen] = useState(null), [talk, setTalk] = useState(null), [version, setVersion] = useState(0);
  const team = getTeam(viewer.team_id), key = `${viewer.user_id}-${viewer.team_id}`, potentials = usePotentials(key), traits = usePlayerTraits(key, viewer.team_id);
  const negotiations = useNegotiations(key, version), board = useResignBoard(key, version), win = useResignWindow(), windowOpen = win?.open === true, players = getPlayers(team.id);
  return (
    <>
      <TeamHead team={team} mine />
      <TeamTodo team={team} win={win} viewerKey={key} />
      <ContractWatch players={players} team={team} potentials={potentials.map} traits={traits} negotiations={negotiations} windowOpen={windowOpen} board={board} onOpen={setOpen} onNegotiate={setTalk} />
      <LockerRoom team={team} players={players} onOpen={setOpen} />
      <PlayerModal player={open} team={team} myTeamId={viewer.team_id} canSeePotential traits={open ? traits[open.id] : null} potential={open && potentials.loaded ? (potentials.map[open.id] ?? null) : undefined} onClose={() => setOpen(null)} />
      {talk && <NegotiationModal player={talk} team={team} traits={traits[talk.id]} windowOpen={windowOpen} negotiation={negotiations.find((n) => n.player_id === talk.id && ['open', 'agreed', 'walked'].includes(n.status))}
        onClose={() => setTalk(null)} onChanged={() => { setVersion((v) => v + 1); reload?.(); }} />}
    </>
  );
}
