import React, { useState } from 'react';
import PlayerTable from './PlayerTable.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';
import PosFilter from './PosFilter.jsx';

// The big board: everyone still available. Filter by your watch list, the players you scouted, a position, or search.
// Listed in draft board order (college grade). When you're on the clock, every row gets a Draft button.
export default function DraftBoard({ prospects, potentials, flags, scouted, canFlag, onFlag, onClock, onDraft, onOpen }) {
  const [view, setView] = useState('all');
  const [pos, setPos] = useState('ALL');
  const [q, setQ] = useState('');
  const shown = prospects.filter((p) => (view === 'all' || (view === 'flags' ? flags.has(p.id) : scouted.has(p.id)))
    && (pos === 'ALL' || p.position === pos) && (!q || `${p.name} ${p.college}`.toLowerCase().includes(q.toLowerCase())));
  const ranks = Object.fromEntries(prospects.map((p) => [p.id, p.boardRank]));
  const tags = (p) => (
    <>
      {scouted.has(p.id) && <span className="offer-tag">Scouted</span>}
      {canFlag && <button className={`flag-btn${flags.has(p.id) ? ' on' : ''}`} title={flags.has(p.id) ? 'Take off your watch list' : 'Add to your watch list'} onClick={(e) => { e.stopPropagation(); onFlag(p.id); }}>{flags.has(p.id) ? 'Watching' : 'Watch'}</button>}
      {onClock && <button className="draft-btn" onClick={(e) => { e.stopPropagation(); onDraft(p); }}>Draft</button>}
    </>
  );
  return (
    <div className="dboard">
      <div className="dboard-top">
        {canFlag && onDraft && <div className="swt">
          <button className={view === 'all' ? 'on' : ''} onClick={() => setView('all')}>Everyone <small>{prospects.length}</small></button>
          {canFlag && <button className={view === 'flags' ? 'on' : ''} onClick={() => setView('flags')}>Watch list <small>{prospects.filter((p) => flags.has(p.id)).length}</small></button>}
          {canFlag && <button className={view === 'scouted' ? 'on' : ''} onClick={() => setView('scouted')}>Scouted <small>{prospects.filter((p) => scouted.has(p.id)).length}</small></button>}
        </div>}
        <input className="search" placeholder="Search name or college" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <PosFilter players={prospects} value={pos} onChange={setPos} />
      {shown.length ? (
        <PlayerTable players={shown} jersey={FA_JERSEY} onOpen={onOpen} potentials={potentials} tags={tags} ranks={ranks}
          sub={(p) => `${p.college} · ${p.collegeStats?.class || 'Senior'}`} />
      ) : <p className="dim board-empty">{view === 'flags' ? 'Tap Watch on players to build your list.' : view === 'scouted' ? 'You haven\'t scouted anyone still on the board.' : 'Nobody matches.'}</p>}
    </div>
  );
}
