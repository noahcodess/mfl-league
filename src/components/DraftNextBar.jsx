import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';

// Who picks next, as one joined bar. The coach's own team is lit. The commissioner also sees which coaches are online (presence).
export default function DraftNextBar({ slots, presence, myTeamId }) {
  if (!slots?.length) return null;
  return (
    <ol className="dnext" aria-label="Up next">
      {slots.map((s, i) => {
        const team = getTeam(s.team_id) || { name: s.team_id, code: s.team_id }, coach = presence?.[s.team_id];
        return (
          <li key={s.pick_no} className={s.team_id === myTeamId ? 'mine' : ''} style={{ '--i': i }} title={team.name}>
            <b>{s.pick_no}</b><TeamBadge team={team} size="sm" />
            <span>{s.team_id === myTeamId ? 'You' : team.code}{coach && <small className={coach.online ? 'on' : ''}>{coach.online ? 'online' : 'offline'}</small>}</span>
          </li>
        );
      })}
    </ol>
  );
}
