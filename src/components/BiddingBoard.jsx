import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import InterestMeter from './InterestMeter.jsx';
import { getTeam } from '../data/teams.js';
import { money, plural } from '../lib/format.js';

// Every team bidding on a free agent: logo, offer, and his interest in it. The one he likes most is on top, and that's who gets him.
export default function BiddingBoard({ board }) {
  if (!board?.length) return board ? <p className="sn-dim">Nobody else has made an offer yet.</p> : null;
  return (
    <section className="bids">
      <h3>Who he likes most</h3>
      <ol>{board.map((b) => {
        const team = getTeam(b.team_id);
        return <li key={b.team_id} className={b.mine ? 'mine' : ''}>{team && <TeamBadge team={team} size="sm" />}<span><b>{b.mine ? 'You' : team?.name}</b><small>{plural(b.years, 'year')}, {money(b.per_year)} a year, {b.role}</small></span><InterestMeter value={b.interest} mine={b.mine} /></li>;
      })}</ol>
    </section>
  );
}
