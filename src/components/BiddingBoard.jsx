import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import InterestMeter from './InterestMeter.jsx';
import { getTeam } from '../data/teams.js';
import { money, plural } from '../lib/format.js';

// Every team bidding on a free agent, the one he likes most on top (that's who gets him). mine: the coach's bid as it stands on the screen
// right now ({ team, years, per_year, interest, sent }), so his row climbs or drops as he moves the money. hot: teams that just raised.
// Starts with the top 3 and the coach's own row; the rest are one tap away.
export default function BiddingBoard({ board, mine, hot = [] }) {
  const [full, setFull] = useState(false); if (!board) return null;
  const rows = [...board.filter((b) => !(mine && b.mine)).map((b) => ({ ...b, id: b.team_id })), ...(mine ? [{ ...mine, id: mine.team, team_id: mine.team, mine: true }] : [])].sort((a, b) => b.interest - a.interest);
  const rank = Object.fromEntries(rows.map((r, i) => [r.id, i + 1])), seen = full || rows.length <= 4 ? rows : rows.filter((r, i) => i < 3 || r.mine), place = Object.fromEntries(seen.map((r, i) => [r.id, i])), steady = [...seen].sort((a, b) => a.id.localeCompare(b.id));   // rows stay put in the page and slide to their place
  if (!rows.length) return <p className="sn-dim">Nobody has bid on him yet.</p>;
  return (
    <section className="bids">
      <h3>His favorites</h3>
      <ol style={{ height: seen.length * 58 }}>{steady.map((b) => {
        const team = getTeam(b.team_id);
        return (
          <li key={b.id} className={`${b.mine ? 'mine' : ''}${hot.includes(b.id) ? ' hot' : ''}`} style={{ transform: `translateY(${place[b.id] * 58}px)` }} aria-posinset={rank[b.id]} aria-setsize={rows.length}>
            <i>{rank[b.id]}</i>{team && <TeamBadge team={team} size="sm" />}
            <span><b>{b.mine ? (b.sent === false ? 'You, if you bid this' : 'You') : team?.name}</b><small>{hot.includes(b.id) ? 'Just raised to ' : ''}{money(b.per_year)} a year, {plural(b.years, 'year')}</small></span>
            <InterestMeter value={b.interest} mine={b.mine} />
          </li>
        );
      })}</ol>
      {rows.length > seen.length || full ? <button type="button" className="talk-more" onClick={() => setFull(!full)}>{full ? 'Show fewer' : `Show all ${rows.length} teams`}</button> : null}
    </section>
  );
}
