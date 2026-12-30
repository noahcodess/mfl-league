import React, { useState } from 'react';
import Ask from './Ask.jsx';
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
        <Ask title={`End round ${next} of free agency?`} yes={`Run round ${next}`} busyText="Players are deciding..." busy={busy} onYes={go} onClose={() => setConfirm(false)}>
          <p>Bidding stops, and every player with a bid picks his team{next === 1 ? '. A few big names may wait for a better offer' : ''}.</p>
          {fresh > 0 && <p><b>Coaches bid on {plural(fresh, 'player')} in the last 10 minutes.</b> Waiting a little lets everybody answer.</p>}
          <p>{inSandbox() ? 'You\'re in TEST mode, so it all goes back when you leave.' : 'This is the real league. You can undo it right after if something looks wrong.'}</p>
        </Ask>
      )}
    </>
  );
}
