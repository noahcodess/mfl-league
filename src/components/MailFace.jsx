// The little picture of whoever sent a message: a player, another coach, or a logo on pixel art in its own colors (the league's, or your organization's).
import React from 'react';
import Headshot from './Headshot.jsx';
import PixelArt from './PixelArt.jsx';
import { crest, CREST } from '../lib/pixelCrest.js';
import { coachLooks } from '../lib/coachLooks.js';
import { coachUrl } from '../lib/coachDraw.js';
import { leagueLogo } from '../data/logos.js';
import { getTeam } from '../data/teams.js';

export default function MailFace({ who, myTeam, size = 52 }) {
  const team = who.team || (who.player?.teamId && getTeam(who.player.teamId)) || myTeam;
  const face = who.player ? <Headshot player={who.player} team={team} size={size} /> : who.type === 'coach'
    ? <img className="mface-full" src={coachUrl(coachLooks(who.coach || { team_id: who.id }, team))} alt="" style={{ width: size * 1.05 }} /> : <><PixelArt art={crest(who.type === 'org' ? team?.color : null, who.type === 'org' ? team?.id : '')} size={size / CREST} /><img className="mface-logo" src={who.type === 'org' ? team?.logo : leagueLogo.light} alt="" /></>;
  return <span className={`mface ${who.type}`} style={{ width: size, height: size, '--fc': who.type === 'league' ? '#17110d' : team?.color || '#3a322c' }}>{face}{who.type === 'coach' && team && <img className="mface-team" src={team.logo} alt="" />}</span>;
}
