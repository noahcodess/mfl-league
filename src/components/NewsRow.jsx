// One story on the league's timeline: who it's about (his face, or the team's logo), what happened, and when.
import React from 'react';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import { NEWS_TYPES } from '../data/leagueTimeline.js';
import { getTeam } from '../data/teams.js';
import { openPlayerCard } from '../lib/playerCard.js';

const ICON = Object.fromEntries(NEWS_TYPES.map(([k, i]) => [k, i]));
export function ago(iso) {
  const m = (Date.now() - Date.parse(iso)) / 6e4;
  return m < 60 ? `${Math.max(1, Math.round(m))}m` : m < 1440 ? `${Math.round(m / 60)}h` : m < 10080 ? `${Math.round(m / 1440)}d` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function NewsRow({ s }) {
  const t = getTeam(s.team), from = getTeam(s.from), Row = s.player ? 'button' : 'div';
  return (
    <li className={`nws t-${s.type}`} style={{ '--c': t?.color || '#3a3f47' }}>
      <Row onClick={s.player ? () => openPlayerCard(s.player) : undefined}>
        <span className="nws-pic">{s.player ? <Headshot player={s.player} team={t || undefined} size={52} /> : t ? <TeamBadge team={t} size="md" /> : <i>{ICON[s.type]}</i>}</span>
        <span className="nws-say"><b>{s.player && <i>{ICON[s.type]}</i>}{s.head}</b><span>{s.text}</span></span>
        {from && t ? <span className="nws-move"><TeamBadge team={from} size="sm" /><i>→</i><TeamBadge team={t} size="sm" /></span> : s.player && t ? <span className="nws-move"><TeamBadge team={t} size="sm" /></span> : null}
        <small>{ago(s.at)}</small>
      </Row>
    </li>
  );
}
