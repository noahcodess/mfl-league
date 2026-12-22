import React, { useState } from 'react';
import ShowMore from './ShowMore.jsx';
import Switch from './Switch.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import useJumpHere from './useJumpHere.js';
import { isRetiring } from '../data/players.js';
import { isExpiring } from '../data/contracts.js';
import { money } from '../lib/format.js';
import { askingPrice } from '../lib/marketValue.js';
import { links } from '../lib/router.js';

const CHIP = { open: 'Talking', agreed: 'Waiting for approval', approved: 'Signed', walked: 'Walked away' };
export const stayWord = (v) => (v >= 70 ? 'Wants to stay' : v >= 55 ? 'Open to staying' : v >= 42 ? 'On the fence' : 'Testing the market');
const tone = (v) => (v >= 55 ? 'hot' : v >= 42 ? 'warm' : 'cold');

// My Team → Home → Contracts: whose deal is up (how much he wants to stay, what he's asking, and the button to talk), and who retires
// after this season. board: the server's numbers while the window is open.
export default function ContractWatch({ players, team, potentials, traits = {}, negotiations = [], windowOpen = false, board = {}, onOpen, onNegotiate }) {
  const [view, setView] = useState('deals'), here = useJumpHere(links.contracts);
  const talkOf = (id) => negotiations.find((n) => n.player_id === id && n.status in CHIP);
  const last = players.filter(isRetiring), deals = players.filter((p) => isExpiring(p) && !isRetiring(p)).sort((a, b) => (b.stars || 0) - (a.stars || 0)), list = view === 'deals' ? deals : last;
  if (!deals.length && !last.length) return null;
  const row = (p) => {
    const b = board[p.id], talk = talkOf(p.id);
    return (
      <div key={p.id} className="cdeal" role="button" tabIndex={0} onClick={() => onOpen(p)} onKeyDown={(e) => e.key === 'Enter' && onOpen(p)}>
        <Headshot player={p} team={team} size={64} />
        <span className="cdeal-who"><b>{p.name}</b><small>{p.position}, age {p.age ?? '-'}</small></span>
        <StarRating value={p.stars} peak={p.peakStars} />
        {view === 'deals' && <>
          <span className={`cdeal-stay ${b ? tone(b.stay) : ''}`}>{b && <><small>{b.holdout ? 'Holding out' : stayWord(b.stay)}</small><i><u style={{ width: `${b.stay}%` }} /></i></>}</span>
          <span className="cdeal-ask"><b>{money(b?.ask ?? askingPrice(p, potentials[p.id], traits[p.id]))}</b><small>a year</small></span>
          {talk && talk.status !== 'open' ? <span className={`cdeal-done ${talk.status}`}>{CHIP[talk.status]}</span>
            : windowOpen && !b?.holdout && <button type="button" onClick={(e) => { e.stopPropagation(); onNegotiate?.(p); }}>{talk ? 'Keep talking' : 'Re-sign'}</button>}
        </>}
      </div>
    );
  };
  return (
    <section className="mt-sec" ref={here}>
      <header><h2>Contracts</h2>{last.length > 0 && <Switch label="Contracts" value={view} onChange={setView} options={[['deals', 'Ending', deals.length], ['last', 'Final season', last.length]]} />}</header>
      <div className={`cdeals ${view}`}>{list.length ? <ShowMore items={list} first={6} render={row} /> : <p className="mt-none">Everyone is signed through next season.</p>}</div>
    </section>
  );
}
