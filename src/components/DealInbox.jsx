import React, { useState } from 'react';
import Modal from './Modal.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { store } from '../data/store.js';
import { reviewDeal } from '../data/negotiations.js';
import { money } from '../lib/format.js';
import { links } from '../lib/router.js';
import useJumpHere from './useJumpHere.js';

// League office inbox: re-signings and free agency signings coaches agreed to, waiting for the commissioner to approve or deny.
export default function DealInbox({ negotiations, canControl, onDone }) {
  const [busy, setBusy] = useState(null), [no, setNo] = useState(null), [why, setWhy] = useState('');
  const [error, setError] = useState(''), here = useJumpHere(links.deals);
  const waiting = negotiations.filter((n) => n.status === 'agreed');
  const nameOf = (id) => store.league.players.find((p) => p.id === id)?.name || id;
  const act = async (n, approve, note = null) => {
    setBusy(n.id); setError(''); setNo(null);
    try { await reviewDeal(n.id, approve, note); await onDone(); } catch (e) { setError(e.message); }
    setBusy(null);
  };
  return (
    <section className="ofc-panel" ref={here}>
      <header><h2>Signings to approve</h2><span>{waiting.length || ''}</span></header>
      <div className="ofc-body">
      {error && <div className="form-error">{error}</div>}
      {!waiting.length && <p className="ofc-none">Nothing to approve. When a coach agrees to a deal with a player, it lands here.</p>}
      {waiting.map((n) => {
        const team = getTeam(n.team_id);
        return (
          <div key={n.id} className="deal-row">
            {team && <TeamBadge team={team} size="sm" />}
            <span className="deal-text"><b>{nameOf(n.player_id)}</b> <span className={`deal-kind ${n.kind}`}>{n.kind === 'free_agency' ? 'Signing' : 'Re-sign'}</span><small>{n.offer.years} yr · {money(n.offer.per_year)}/yr · asked {money(n.ask_per_year)}</small></span>
            <button className="ofc-main" disabled={!canControl || busy === n.id} onClick={() => act(n, true)}>Approve</button>
            <button className="ofc-btn dk-bad" disabled={!canControl || busy === n.id} onClick={() => { setWhy(''); setNo(n); }}>Deny</button>
          </div>
        );
      })}
      </div>
      {no && (
        <Modal onClose={() => setNo(null)} className="confirm-modal">
          <h2>Deny {nameOf(no.player_id)}'s deal?</h2>
          <p>The coach is told it was denied. You can add why.</p>
          <input className="ofc-search" value={why} maxLength={160} placeholder="Why? (optional)" aria-label="Why" onChange={(e) => setWhy(e.target.value)} />
          <div className="confirm-actions"><button className="btn ghost" onClick={() => setNo(null)}>Cancel</button><button className="btn" onClick={() => act(no, false, why.trim() || null)}>Deny it</button></div>
        </Modal>
      )}
    </section>
  );
}
