import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { plural } from '../lib/format.js';

// Who's bidding on a player: their logos, the team he likes most first, and how many more there are.
export default function BidTeams({ bids, max = 4 }) {
  if (!bids?.length) return <span className="bteams none">No bids yet</span>;
  const more = bids.length - max;
  return (
    <span className="bteams" title={`${plural(bids.length, 'team')} bidding. ${getTeam(bids[0].team)?.name} lead.`}>
      {bids.slice(0, max).map((b) => { const t = getTeam(b.team); return t ? <TeamBadge key={b.team} team={t} size="sm" /> : null; })}
      {more > 0 && <small>+{more}</small>}
    </span>
  );
}
