import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import InterestMeter from './InterestMeter.jsx';
import { getTeam } from '../data/teams.js';
import { money, plural } from '../lib/format.js';

// Every team bidding on a free agent, the one he likes most on top (that's who gets him). mine: the coach's bid as it stands on the screen
// right now ({ team, years, per_year, interest, sent }), so his row climbs or drops as he moves the money. hot: teams that just raised.
export default function BiddingBoard({ board, mine, hot = [] }) {
  if (!board) return null;
  const rows = [...board.filter((b) => !(mine && b.mine)).map((b) => ({ ...b, id: b.team_id })), ...(mine ? [{ ...mine, id: mine.team, team_id: mine.team, mine: true }] : [])].sort((a, b) => b.interest - a.interest);
  const place = Object.fromEntries(rows.map((r, i) => [r.id, i])), steady = [...rows].sort((a, b) => a.id.localeCompare(b.id));   // rows stay put in the page and slide to their place
  if (!rows.length) return <p className="sn-dim">Nobody has bid on him yet.</p>;
  return (
    <section className="bids">
      <h3>Who he likes most</h3>
      <ol style={{ height: rows.length * 58 }}>{steady.map((b) => {
        const team = getTeam(b.team_id);
        return (
          <li key={b.id} className={`${b.mine ? 'mine' : ''}${hot.includes(b.id) ? ' hot' : ''}`} style={{ transform: `translateY(${place[b.id] * 58}px)` }} aria-posinset={place[b.id] + 1} aria-setsize={rows.length}>
            <i>{place[b.id] + 1}</i>{team && <TeamBadge team={team} size="sm" />}
            <span><b>{b.mine ? (b.sent === false ? 'You, with this bid' : 'You') : team?.name}</b><small>{hot.includes(b.id) ? 'Just raised to ' : ''}{money(b.per_year)} a year, {plural(b.years, 'year')}</small></span>
            <InterestMeter value={b.interest} mine={b.mine} />
          </li>
        );
      })}</ol>
    </section>
  );
}
