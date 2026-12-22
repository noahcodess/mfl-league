import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeamByCode } from '../data/teams.js';
import { ordinal } from '../lib/format.js';

// Draft picks a team owns, one line a season: the round, with the logo of the team the pick came from.
export default function PickList({ picks, currentSeason }) {
  const seasons = [...new Set(picks.map((p) => p.season))].sort((a, b) => a - b);
  if (!picks.length) return <p className="mt-none">No draft picks.</p>;
  return (
    <ul className="pklist">{seasons.map((s) => (
      <li key={s} className={s === currentSeason ? 'now' : ''}><b>Season {s}</b><span>{picks.filter((p) => p.season === s).sort((a, b) => a.round - b.round).map((p, i) => {
        const from = getTeamByCode(p.originalCode);
        return <span key={i} title={`${from?.name || p.originalCode}'s pick`}>{from ? <TeamBadge team={from} size="xs" /> : p.originalCode}{ordinal(p.round)}</span>;
      })}</span></li>
    ))}</ul>
  );
}
