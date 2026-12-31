import React, { useState } from 'react';
import PlayerTable from '../components/PlayerTable.jsx';
import FaOfferModal, { FA_JERSEY } from '../components/FaOfferModal.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import ScoutButton from '../components/ScoutButton.jsx';
import StarRating from '../components/StarRating.jsx';
import FaStages from '../components/FaStages.jsx';
import FaClock from '../components/FaClock.jsx';
import BidRows from '../components/BidRows.jsx';
import BidTeams from '../components/BidTeams.jsx';
import CoachMarket from '../components/CoachMarket.jsx';
import Switch from '../components/Switch.jsx';
import CheckLine from '../components/CheckLine.jsx';
import PosFilter from '../components/PosFilter.jsx';
import { getFreeAgents, getPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { usePotentials } from '../data/potentials.js';
import { useFaMarket, refreshMarket } from '../data/faMarket.js';
import { useMyScouts } from '../data/scouting.js';
import { OFFENSE_SLOTS, DEFENSE_SLOTS } from '../lib/simLineup.js';
import { money } from '../lib/format.js';

const SPOTS = [...OFFENSE_SLOTS, ...DEFENSE_SLOTS, ['K', 1]];
const holes = (teamId) => { const mine = getPlayers(teamId); return new Set(SPOTS.map(([p]) => p).filter((pos) => mine.filter((p) => p.position === pos).length < SPOTS.filter(([p]) => p === pos).length)); };

// Every unsigned player (highest rated first, equal ones in a fresh random order each visit so it never hints at who's secretly good; tap a column to sort it). While free agency
// is on this is the bidding room: the rounds, the coach's own bids and where they stand, then the market with what each player wants from
// this team and who's after him. Potential is never a column: a coach only knows it for the few players he scouted.
// The other side of the switch is coach free agency (#free-agents-coaches, #my-fa-coaches).
export default function FreeAgentsPage({ viewer }) {
  const [who, setWho] = useState(() => (window.location.hash.endsWith('-coaches') ? 'coaches' : 'players')), [pos, setPos] = useState('ALL'), [only, setOnly] = useState(false), [open, setOpen] = useState(null), [offer, setOffer] = useState(null), [version, setVersion] = useState(0);
  const viewerKey = viewer ? `${viewer.user_id}-${viewer.team_id}-${viewer.role}` : null, potentials = usePotentials(viewerKey && `${viewerKey}-${version}`), market = useFaMarket();
  const myTeam = viewer?.role === 'coach' && viewer.team_id ? getTeam(viewer.team_id) : null, scouts = useMyScouts(myTeam ? viewerKey : null, version), scouted = scouts?.scouted || [], live = market && !market.over;
  const bump = () => { setVersion((v) => v + 1); refreshMarket().catch(() => null); };
  const need = myTeam ? holes(myTeam.id) : new Set(), all = getFreeAgents(), shown = all.filter((p) => (pos === 'ALL' || p.position === pos) && (!only || need.has(p.position)));
  const tap = (p) => (live && myTeam ? setOffer(p) : setOpen(p)), pot = open ? potentials.map[open.id] : null, bids = (p) => market.bids[p.id] || [], mine = new Set(market?.mine.map((b) => b.id));
  const extra = live ? [
    { key: 'ask', label: myTeam ? 'Wants' : 'Asking price', cls: 'num hide-sm', sort: (a, b) => (market.asks[a.id] || 0) - (market.asks[b.id] || 0), cell: (p) => (market.asks[p.id] >= 1e6 ? 'Won\'t sign' : money(market.asks[p.id] || 0)) },
    { key: 'bids', label: 'Bidding', cls: 'hide-sm', sort: (a, b) => bids(b).length - bids(a).length || b.stars - a.stars, cell: (p) => <BidTeams bids={bids(p)} max={3} /> },
  ] : [];
  const sub = (p) => (market?.waits.has(p.id) ? 'Waiting for more' : myTeam && scouted.includes(p.id) && potentials.map[p.id] != null ? <>Potential <StarRating value={potentials.map[p.id]} /></>
    : live ? '' : p.previousTeamId ? `Was with the ${getTeam(p.previousTeamId)?.nickname || p.previousTeamId}` : p.nationality && p.nationality !== 'USA' ? `From ${p.nationality}` : '');
  return (
    <div className="mt market" style={myTeam ? { '--tc': myTeam.color, '--ta': myTeam.accent, '--team': myTeam.color, '--team-accent': myTeam.accent } : undefined}>
      <Switch label="Free agents" value={who} onChange={setWho} options={[['players', 'Players'], ['coaches', 'Coaches']]} />
      {who === 'coaches' && <CoachMarket viewer={viewer} />}
      {who === 'players' && <>
      {market && <div className="froom"><FaStages market={market} />{live && <FaClock market={market} />}</div>}
      {market && myTeam && <BidRows market={market} team={myTeam} onOpen={setOffer} />}
      <section className="mt-sec">
        <header><h2>Free agents</h2><p>{all.length} players{!market && ', bidding opens after re-signing'}{myTeam && scouts && <>, <b title="A scout shows you a player's potential. You get 5 for free agents each season.">{scouts.fa} scout{scouts.fa === 1 ? '' : 's'} left</b></>}</p></header>
        <div className="fmarket-top"><PosFilter players={all} value={pos} onChange={setPos} />{need.size > 0 && <CheckLine checked={only} onChange={setOnly}>Only spots I need</CheckLine>}</div>
        <PlayerTable key={`${pos}${only}`} players={shown} jersey={FA_JERSEY} onOpen={tap} shuffle size={!live} extra={extra} sub={sub}
          tags={live && myTeam ? (p) => <button type="button" className={`row-btn${mine.has(p.id) ? ' on' : ''}`} onClick={(e) => { e.stopPropagation(); setOffer(p); }}>{market.shut(p.id) ? 'Closed' : mine.has(p.id) ? 'Your bid' : 'Bid'}</button> : null} />
      </section>
      </>}
      {open && (
        <PlayerModal player={open} team={{ ...FA_JERSEY, name: 'Free agent' }} myTeamId={myTeam?.id} canSeePotential={pot != null} potential={pot ?? null} onClose={() => setOpen(null)}
          extra={myTeam && scouts && <div className="fa-card-acts"><ScoutButton player={open} left={scouts.fa} scouted={scouted.includes(open.id)} known={pot != null} onScouted={bump} /></div>} />
      )}
      {offer && <FaOfferModal player={offer} myTeam={myTeam} canOffer={!!myTeam} potential={potentials.map[offer.id] ?? null} scouts={scouts} scouted={scouted.includes(offer.id)} waits={market?.waits.has(offer.id)} onClose={() => setOffer(null)} onChanged={bump} />}
    </div>
  );
}
