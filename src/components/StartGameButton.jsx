import React, { useState } from 'react';
import Modal from './Modal.jsx';

const TEN_MIN = 10 * 60e3;

// Commissioner: Start game. Always green, and it glows within 10 minutes of kickoff, when one press starts it.
// Starting before that (or with no kickoff time) asks once first ("league mates won't know"). gate: the "finish last week first" check.
export default function StartGameButton({ startsAt, now, onStart, gate }) {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const at = startsAt ? Date.parse(startsAt) : null, ready = at && at - now <= TEN_MIN;
  const go = async () => { setBusy(true); setErr(''); try { await onStart(); setAsk(false); } catch (e) { setErr(e.message); setAsk(true); } finally { setBusy(false); } };
  const press = () => (ready ? go() : setAsk(true));
  return (
    <>
      <button className={`btn gp-start ${ready ? 'ready' : 'early'}`} disabled={busy} onClick={() => (gate ? gate(press) : press())}>▶ {busy ? 'Starting...' : 'Start game'}</button>
      {ask && (
        <Modal onClose={() => !busy && setAsk(false)} className="confirm-modal">
          <h2>{ready ? 'Start the game' : '⚠️ Start the game early?'}</h2>
          {!ready && <p>{at ? "You're more than 10 minutes away from the start time." : "This game doesn't have a start time yet."} Your league mates may not know the game is on.
            {at ? '' : ' Set a start time in Commissioner’s Desk → Schedule so everyone gets a countdown.'}</p>}
          {err && <p className="notice bad">{err}</p>}
          <div className="confirm-actions"><button className="btn ghost" disabled={busy} onClick={() => setAsk(false)}>Cancel</button><button className="btn" disabled={busy} onClick={go}>{busy ? 'Starting...' : 'Start the game'}</button></div>
        </Modal>
      )}
    </>
  );
}
