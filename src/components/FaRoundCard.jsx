import React, { useState } from 'react';
import Modal from './Modal.jsx';
import { runFaRound, faRound, faRounds } from '../data/freeAgency.js';
import { links } from '../lib/router.js';
import { plural } from '../lib/format.js';
import { useFaMarket } from '../data/faMarket.js';
import { inSandbox } from '../data/sandbox.js';

// Commissioner's Desk during free agency: run the next round (every free agent with a bid picks), with confirm and a recap. Gone once every round is done.
export default function FaRoundCard({ canControl, onDone }) {
  const fresh = useFaMarket()?.fresh || 0;   // players a coach bid on in the last 10 minutes
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const done = faRound(), total = faRounds(), next = done + 1;

  const go = async () => {
    setBusy(true); setError('');
    try { setResult(await runFaRound()); await onDone(); } catch (e) { setError(e.message); }
    setBusy(false); setConfirm(false);
  };

  return (
    <>
      {result && (
        <p className="dk-ok">
          Round {result.round}: {plural(result.bot_signed, 'player')} signed with bot teams, {plural(result.agreed, 'deal')} waiting for you,
          {' '}{result.holdouts > 0 ? `${plural(result.holdouts, 'star')} waiting for a better offer, ` : ''}{result.no_deal} still unsigned with offers.
        </p>
      )}
      {error && <p className="ofc-err">{error}</p>}
      {next <= total && (
        <div className="ofc-now hot dk-now">
          <div>
            <span className="ofc-kick">Free agency{fresh > 0 ? `, coaches bid on ${plural(fresh, 'player')} in the last 10 minutes` : ''}</span>
            <h3>Round {next} of {total}</h3>
            <p>Give coaches time to bid (<a className="dk-link" href={links.live}>see how it's going</a>), then run it. Every player with a bid picks a team, and the coaches' signings come to you to approve.</p>
          </div>
          <div className="ofc-acts"><button type="button" className="ofc-main" disabled={!canControl || busy} onClick={() => setConfirm(true)}>Run round {next}</button></div>
        </div>
      )}
      {confirm && (
        <Modal onClose={() => !busy && setConfirm(false)}>
          <h2>⚠️ Run free agency round {next}?</h2>
          <p>{inSandbox() ? <span className="step-live test">🧪 TEST MODE: this resets when you leave TEST</span> : <span className="step-live real">🔴 REAL LEAGUE: this counts</span>}</p>
          <p>Nobody can bid after this. The players pick. They get a little less picky every round{next === 1 ? ', and big names may wait this one out' : ''}.</p>
          {fresh > 0 && <p className="notice">Coaches bid on {plural(fresh, 'player')} in the last 10 minutes. Waiting a bit lets everybody answer.</p>}
          <p className="dim">You can undo it right after if something looks wrong.</p>
          <div className="modal-actions">
            <button className="btn ghost" disabled={busy} onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn" disabled={busy} onClick={go}>{busy ? 'Players are deciding...' : `Yes, run round ${next}`}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
