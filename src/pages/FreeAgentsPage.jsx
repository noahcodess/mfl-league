import React, { useState } from 'react';
import PlayerTable from '../components/PlayerTable.jsx';
import FaOfferModal, { FA_JERSEY } from '../components/FaOfferModal.jsx';
import PlayerModal from '../components/PlayerModal.jsx';
import ScoutButton from '../components/ScoutButton.jsx';
import MyOffers from '../components/MyOffers.jsx';
import PosFilter from '../components/PosFilter.jsx';
import { getFreeAgents } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { usePotentials } from '../data/potentials.js';
import { useFaOffers, faOpen, faRound, faRounds } from '../data/freeAgency.js';
import { useMyScouts } from '../data/scouting.js';

// The free agent market: your offers, then every unsigned player (a fresh random order each visit, so the order never hints at who's
// good). Filter by position, tap a column to sort, tap a player for his card. Coaches make offers right from the list while it's open.
export default function FreeAgentsPage({ viewer }) {
  const [pos, setPos] = useState('ALL'), [open, setOpen] = useState(null), [offer, setOffer] = useState(null), [version, setVersion] = useState(0);
  const viewerKey = viewer ? `${viewer.user_id}-${viewer.team_id}-${viewer.role}` : null, potentials = usePotentials(viewerKey && `${viewerKey}-${version}`);
  const scouts = useMyScouts(viewer?.role === 'coach' ? viewerKey : null, version), offers = useFaOffers(viewerKey, version), bump = () => setVersion((v) => v + 1);
  const myTeam = viewer?.role === 'coach' && viewer.team_id ? getTeam(viewer.team_id) : null, myOffers = offers.filter((o) => o.team_id === myTeam?.id), out = new Set(myOffers.filter((o) => o.status === 'open').map((o) => o.player_id));
  const all = getFreeAgents(), sees = all.some((p) => potentials.map[p.id] != null), shown = all.filter((p) => pos === 'ALL' || p.position === pos), market = faOpen(), done = faRound() >= faRounds();
  const has = open && (scouts?.scouted || []).includes(open.id), pot = open ? potentials.map[open.id] : null;
  return (
    <div className="mt market" style={myTeam ? { '--tc': myTeam.color, '--ta': myTeam.accent, '--team': myTeam.color, '--team-accent': myTeam.accent } : undefined}>
      {myTeam && <MyOffers offers={myOffers} jersey={FA_JERSEY} onOpen={(id) => setOffer(all.find((p) => p.id === id) || null)} />}
      <section className="mt-sec">
        <header><h2>Free agents</h2><p>{market ? (done ? 'All rounds are done' : `Round ${faRound() + 1} of ${faRounds()} is next`) : 'Offers open after re-signing'}{myTeam && scouts && <>, <b title="A scout shows you a player's potential. You get 5 a season for free agents.">{scouts.fa} scout{scouts.fa === 1 ? '' : 's'} left</b></>}</p></header>
        <PosFilter players={all} value={pos} onChange={setPos} />
        <PlayerTable key={pos} players={shown} jersey={FA_JERSEY} onOpen={setOpen} potentials={sees ? potentials.map : null} shuffle
          sub={(p) => (p.previousTeamId ? `Was with the ${getTeam(p.previousTeamId)?.nickname || p.previousTeamId}` : p.nationality && p.nationality !== 'USA' ? `From ${p.nationality}` : '')}
          tags={market && myTeam ? (p) => <button type="button" className={`row-btn${out.has(p.id) ? ' on' : ''}`} onClick={(e) => { e.stopPropagation(); setOffer(p); }}>{out.has(p.id) ? 'Your offer' : 'Offer'}</button> : null} />
      </section>
      {open && (
        <PlayerModal player={open} team={{ ...FA_JERSEY, name: 'Free agent' }} myTeamId={myTeam?.id} canSeePotential={pot != null} potential={pot ?? null} onClose={() => setOpen(null)}
          extra={myTeam && (
            <div className="fa-card-acts">
              {scouts && <ScoutButton player={open} left={scouts.fa} scouted={has} known={pot != null} onScouted={bump} />}
              {market && <button className="btn" onClick={() => { setOffer(open); setOpen(null); }}>{out.has(open.id) ? 'Your offer' : 'Make an offer'}</button>}
            </div>
          )} />
      )}
      {offer && <FaOfferModal player={offer} myTeam={myTeam} canOffer={!!myTeam} potential={potentials.map[offer.id] ?? null} scouts={scouts} scouted={(scouts?.scouted || []).includes(offer.id)} onClose={() => setOffer(null)} onChanged={bump} />}
    </div>
  );
}
