import React, { useEffect, useState } from 'react';
import FaStages from './FaStages.jsx';
import FaLineup from './FaLineup.jsx';
import FaSignings from './FaSignings.jsx';
import BidTeams from './BidTeams.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import PlayerModal from './PlayerModal.jsx';
import FaClock from './FaClock.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';
import { useFaMarket, faPlayer } from '../data/faMarket.js';
import { getFreeAgents } from '../data/players.js';
import { currentSeason, getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';
import { money, plural } from '../lib/format.js';

const SAY = ['The big names go first. Every team gets 3 bids.', 'More bids for everybody, and prices are coming down.', 'Last call. Anybody still out there is a bargain.', 'All the bidding is done. The draft is next.'];

// Live during free agency: the round that's on with the biggest names out there, how the coach's own bids stand, the players everybody wants,
// and who signed where. Bidding itself happens on the Free agents tab: this is where the league watches it.
export default function FaLiveView({ viewer, canControl }) {
  const market = useFaMarket(), [open, setOpen] = useState(null), [round, setRound] = useState(1), team = viewer?.role === 'coach' ? getTeam(viewer.team_id) : null;
  useEffect(() => { if (market?.round) setRound(Math.min(market.round, market.rounds)); }, [market?.round, market?.rounds]);
  const style = team ? { '--tc': team.color, '--ta': team.accent } : undefined;
  if (!market) return <div className="mt" style={style}><p className="mt-none">Loading the market...</p></div>;
  const hot = Object.entries(market.bids).map(([id, bids]) => ({ p: faPlayer(id), bids })).filter((x) => x.p).sort((a, b) => b.bids.length - a.bids.length || b.p.stars - a.p.stars).slice(0, 8);
  const top = market.mine.filter((b) => b.rank === 1).length, n = market.mine.length, go = links.myTab('fa');
  return (
    <div className="mt" style={style}>
      <header className="fhero">
        <div className="fhero-top">
          <div className="fhero-say">
            <p>Season {currentSeason()}</p>
            <h1>Free agency</h1>
            <p className="fhero-line">{SAY[Math.min(market.round, 3)]}</p>
            <FaClock market={market} />
            <a className="mt-go" href={team ? go : links.freeAgents}>{team && !market.over ? 'Go to bidding' : 'See every free agent'}</a>
          </div>
          <FaLineup market={market} onOpen={setOpen} />
        </div>
        <FaStages market={market} picked={round} onPick={(r) => { setRound(r); document.getElementById('fa-signed')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }} />
      </header>
      {canControl && <div className="needs"><ul><li><a href={links.deals}><span>{market.over ? 'Every round is done. Move on when you\'re ready' : `Run round ${market.round + 1} from the Commissioner's Desk`}</span><small>{market.over ? 'Next: the draft' : `${plural(Object.keys(market.bids).length, 'player')} with bids`}</small></a></li></ul></div>}
      {team && !market.over && <div className="needs"><ul><li><a href={go}><b>{n}</b><span>{n ? `of your ${market.offers_max ?? n} bids ${n === 1 ? 'is' : 'are'} out` : 'bids out. Nobody knows you\'re interested yet'}</span>{n > 0 && <small>{top ? `Leading on ${top}` : 'Not leading on anybody'}</small>}</a></li></ul></div>}
      {hot.length > 0 && !market.over && (
        <section className="mt-sec">
          <header><h2>Most wanted</h2><p>{plural(Object.keys(market.bids).length, 'player')} with bids, {getFreeAgents().length} free agents left</p></header>
          <div>{hot.map(({ p, bids }) => (
            <button key={p.id} type="button" className="frow" onClick={() => setOpen(p)}>
              <Headshot player={p} team={FA_JERSEY} size={64} />
              <span className="frow-who"><b>{p.name}</b><small>{p.position}, age {p.age}{market.waits.has(p.id) ? '. Waited out the last round' : ''}</small></span>
              <StarRating value={p.stars} peak={p.peakStars} />
              <BidTeams bids={bids} />
              <span className="frow-deal"><b>{money(bids[0].per_year)}</b><small>{getTeam(bids[0].team)?.nickname || getTeam(bids[0].team)?.name} lead</small></span>
            </button>
          ))}</div>
        </section>
      )}
      <div id="fa-signed"><FaSignings market={market} round={round} setRound={setRound} onOpen={setOpen} /></div>
      {open && <PlayerModal player={open} team={open.teamId ? getTeam(open.teamId) : { ...FA_JERSEY, name: 'Free agent' }} onClose={() => setOpen(null)} />}
    </div>
  );
}
