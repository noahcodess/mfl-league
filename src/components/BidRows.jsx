import React from 'react';
import Headshot from './Headshot.jsx';
import InterestMeter, { SIGN_LINE } from './InterestMeter.jsx';
import TeamBadge from './TeamBadge.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';
import { faPlayer } from '../data/faMarket.js';
import { getTeam } from '../data/teams.js';
import { money, ordinal, plural } from '../lib/format.js';

// The coach's own bids: where each one stands on that player's board, who's ahead, and a button to change it. Players he already won stay
// on top until the commissioner approves the deal.
export default function BidRows({ market, team, onOpen }) {
  const won = market.signed.filter((s) => s.team === team.id), left = Math.max(0, (market.offers_max ?? 0) - market.mine.length);
  if (market.over && !won.length) return null;
  return (
    <section className="mt-sec">
      <header><h2>Your bids</h2>{!market.over && <p><b>{market.mine.length}</b> out, {left ? `${left} left this round` : 'none left this round'}</p>}</header>
      {!won.length && !market.mine.length && <p className="mt-none">You haven't bid on anybody. Pick a player below to start.</p>}
      <div>
        {won.map((s) => { const p = faPlayer(s.id); return p && (
          <div key={s.id} className="brow won" style={{ '--tc': team.color }}>
            <Headshot player={p} team={team} size={64} /><span className="frow-who"><b>{p.name}</b><small>{money(s.per_year)} a year, {plural(s.years, 'year')}</small></span>
            <span className="brow-end"><b className="good">He picked you</b><small>{s.pending ? 'Waiting for the commissioner' : `Signed in round ${s.round}`}</small></span>
          </div>); })}
        {[...market.mine].sort((a, b) => a.rank - b.rank || b.interest - a.interest).map((b) => {
          const p = faPlayer(b.id), first = b.rank === 1, lead = getTeam(b.lead.team), short = b.interest < SIGN_LINE; if (!p) return null;
          return (
            <button key={b.id} type="button" className={`brow${first && !short ? ' first' : ''}`} onClick={() => onOpen(p)}>
              <Headshot player={p} team={FA_JERSEY} size={64} />
              <span className="frow-who"><b>{p.name}</b><small>{money(b.per_year)} a year, {plural(b.years, 'year')}</small></span>
              <InterestMeter value={b.interest} mine />
              <span className="brow-stand"><b className={short ? 'bad' : first ? 'good' : ''}>{short && first ? 'Too low' : `${ordinal(b.rank)} of ${b.of}`}</b><small>{first ? (short ? `He wants about ${money(market.asks[b.id])}` : market.waits.has(b.id) ? 'Yours if he stops waiting' : 'He\'d pick you today') : <>{lead && <TeamBadge team={lead} size="sm" />}{lead?.nickname || lead?.name} lead</>}</small></span>
              <em>{first && !short ? 'Change' : 'Raise'}</em>
            </button>
          );
        })}
      </div>
    </section>
  );
}
