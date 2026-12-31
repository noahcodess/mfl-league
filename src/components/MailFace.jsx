// The little picture of whoever sent a message: a player, another coach, somebody on your staff, or the league's logo.
import React from 'react';
import Headshot from './Headshot.jsx';
import { coachLooks } from '../lib/coachLooks.js';
import { coachUrl } from '../lib/coachDraw.js';
import { leagueLogo } from '../data/logos.js';
import { getTeam } from '../data/teams.js';

export default function MailFace({ who, myTeam, size = 52 }) {
  const team = who.team || (who.player?.teamId && getTeam(who.player.teamId)) || myTeam;
  const face = who.player ? <Headshot player={who.player} team={team} size={size} /> : who.type === 'coach' || who.type === 'staff'
    ? <img className="mface-full" src={coachUrl(coachLooks(who.coach || { team_id: who.seat || who.id }, team))} alt="" style={{ width: size * 1.05 }} /> : <img className="mface-logo" src={leagueLogo.light} alt="" />;
  return <span className={`mface ${who.type}`} style={{ width: size, height: size, '--fc': who.type === 'league' ? '#17110d' : team?.color || '#3a322c' }}>{face}{who.type === 'coach' && team && <img className="mface-team" src={team.logo} alt="" />}</span>;
}
