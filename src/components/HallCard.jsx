import React from 'react';
import HallPortrait from './HallPortrait.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';

export const lastTeam = (p) => getTeam(p.hall.teams[p.hall.teams.length - 1]);

// One portrait on the Hall of Fame's wall: the frame, a brass plate with his name, his position and every team he played for. Tap it for his page.
export default function HallCard({ player: p, onOpen, i = 0 }) {
  const teams = p.hall.teams.map(getTeam).filter(Boolean);
  return (
    <button className="hall-card" style={{ '--i': i }} onClick={() => onOpen?.(p)} disabled={!onOpen}>
      <HallPortrait player={p} team={lastTeam(p)} />
      <b>{p.name}</b>
      <small>{POSITION_NAMES[p.position] || p.position}</small>
      <span className="hall-teams">{teams.map((t) => <TeamBadge key={t.id} team={t} size="sm" />)}</span>
    </button>
  );
}
