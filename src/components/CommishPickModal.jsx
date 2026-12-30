import React, { useState } from 'react';
import Modal from './Modal.jsx';
import Ask from './Ask.jsx';
import { AskPlayer } from './AskArt.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { FA_JERSEY } from './FaOfferModal.jsx';

// The commissioner searches the board and makes the pick for the team on the clock (with one more "are you sure").
export default function CommishPickModal({ team, prospects, onPick, onClose, initial }) {
  const [q, setQ] = useState('');
  const [sure, setSure] = useState(initial || null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const hits = prospects.filter((p) => `${p.name} ${p.position} ${p.college}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => (a.boardRank ?? 999) - (b.boardRank ?? 999)).slice(0, 30);
  const go = async () => {
    setBusy(true); setErr('');
    try { await onPick(sure); } catch (e) { setErr(e.message); setBusy(false); }
  };
  if (sure) return (
    <Ask title={`Draft ${sure.name}?`} art={<AskPlayer player={sure} team={team} line={`${sure.position}, ${sure.college}`} />} no="Back" yes="Make the pick" busyText="Sending..." {...{ busy, err }} onYes={go} onNo={() => setSure(null)} onClose={onClose}>
      <p>He goes to the {team?.name}.</p>
    </Ask>
  );
  return (
    <Modal onClose={onClose} className="pick-for">
      <button className="modal-x" onClick={onClose} aria-label="Close">×</button>
      <h2>Pick for the {team?.name}</h2>
      <input className="search" autoFocus placeholder="Search a name, position or college" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="pick-list">
        {hits.map((p) => (
          <li key={p.id}><button type="button" onClick={() => setSure(p)}>
            <Headshot player={p} team={FA_JERSEY} size={36} />
            <span><b>{p.name}</b><small>{p.position}, {p.college}</small></span>
            <StarRating value={p.stars} />
          </button></li>
        ))}
        {!hits.length && <li className="dim">Nobody matches that.</li>}
      </ul>
    </Modal>
  );
}
