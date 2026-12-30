// The pictures on top of a pop-up question: a game (both teams on their own colors), one team, or one player on his team's color.
import React from 'react';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';
import { nick } from '../lib/boothTips.js';

export const AskGame = ({ away, home, line }) => (
  <div className="ask-game" style={{ '--a': away.color, '--b': home.color }}>
    <span><TeamBadge team={away} size="lg" /><b>{nick(away)}</b></span><i>{line || 'at'}</i><span><TeamBadge team={home} size="lg" /><b>{nick(home)}</b></span>
  </div>
);
export const AskTeam = ({ team, line }) => (team ? <div className="ask-one" style={{ '--a': team.color }}><TeamBadge team={team} size="lg" /><span><b>{team.name}</b>{line && <small>{line}</small>}</span></div> : null);
export const AskPlayer = ({ player, team, line }) => (player ? <div className="ask-one face" style={{ '--a': team?.color || '#5b4636' }}><Headshot player={player} team={team || FA_JERSEY} size={104} /><span><b>{player.name}</b><small>{line || `${player.position}${team ? `, ${team.name}` : ''}`}</small></span></div> : null);
