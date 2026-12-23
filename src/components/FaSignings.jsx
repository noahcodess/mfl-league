import React from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import TeamBadge from './TeamBadge.jsx';
import ShowMore from './ShowMore.jsx';
import Switch from './Switch.jsx';
import { faPlayer } from '../data/faMarket.js';
import { getTeam } from '../data/teams.js';
import { money, plural } from '../lib/format.js';

// Who signed in each round that's done: the player in his new jersey, his deal and his new team. Biggest names first.
export default function FaSignings({ market, round, setRound, onOpen }) {
  const done = Math.min(market.round, market.rounds); if (!done) return null;
  const rows = market.signed.filter((s) => s.round === round).map((s) => ({ ...s, p: faPlayer(s.id), t: getTeam(s.team) })).filter((s) => s.p && s.t).sort((a, b) => b.p.stars - a.p.stars || b.per_year - a.per_year);
  return (
    <section className="mt-sec">
      <header><h2>Who signed</h2>{done > 1 && <Switch label="Round" value={round} onChange={setRound} options={Array.from({ length: done }, (_, i) => [i + 1, `Round ${i + 1}`])} />}</header>
      {!rows.length && <p className="mt-none">Nobody signed in round {round}.</p>}
      <ShowMore key={round} first={8} items={rows} render={(s) => (
          <button key={s.id} type="button" className="frow" style={{ '--tc': s.t.color }} onClick={() => onOpen(s.p)}>
            <Headshot player={s.p} team={s.t} size={64} />
            <span className="frow-who"><b>{s.p.name}</b><small>{s.p.position}, age {s.p.age}</small></span>
            <StarRating value={s.p.stars} peak={s.p.peakStars} />
            <span className="frow-deal"><b>{money(s.per_year)}</b><small>{plural(s.years, 'year')}{s.pending ? ', waiting for approval' : ''}</small></span>
            <span className="frow-team"><TeamBadge team={s.t} size="sm" /><span>{s.t.nickname || s.t.name}</span></span>
          </button>
      )} />
    </section>
  );
}
