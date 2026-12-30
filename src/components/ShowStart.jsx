// The commissioner's show button under the Live tab's stage: Start the show (it asks first, and says so if it's before the set
// time), Resume it if he left mid-show, or Replay it after. Starting tells every coach's Live tab the
// ceremony is on. The show itself is AwardShow.
import React, { useState } from 'react';
import Ask from './Ask.jsx';
import AwardShow from './AwardShow.jsx';
import { showStep } from '../data/ceremony.js';

const when = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function ShowStart({ season, state, reload }) {
  const [step, setStep] = useState(0), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [open, setOpen] = useState(/devshow/.test(window.location.search) && import.meta.env.DEV);
  const early = !state.show_at || Date.parse(state.show_at) > Date.now();
  const start = async () => {
    setBusy(true); setErr('');
    try { await showStep(season, 'start'); await reload(); setStep(0); setOpen(true); } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };
  const finish = async () => { try { await showStep(season, 'finish'); await reload(); } catch { /* it retries next time */ } };
  return (
    <>
      <div className="cer-controls">
        {!state.started && <button className="btn" onClick={() => setStep(1)}>▶ Start the show</button>}
        {state.started && !state.finished && <button className="btn" onClick={() => setOpen(true)}>▶ Resume the show</button>}
        {state.finished && <button className="btn ghost" onClick={() => setOpen(true)}>↺ Replay the show</button>}
      </div>
      {step > 0 && (
        <Ask title={early ? 'Start the award show early?' : 'Start the award show?'} tone="go" yes="Start the show" busyText="Starting..." {...{ busy, err }} onYes={start} onClose={() => setStep(0)}>
          {early && <p>{state.show_at ? <>It's set for <b>{when(state.show_at)}</b>. Anybody planning to be there then would miss it.</> : 'It never got a date, so nobody is expecting it.'}</p>}
          <p>Share your screen in the Discord call first. It runs full screen, and every coach's Live tab tells them to join.</p>
          <p>Coaches can't see the winners on the site until 2 minutes after your show ends.</p>
        </Ask>
      )}
      {open && state.winners && <AwardShow season={season} state={state} onFinish={finish} onExit={() => { setOpen(false); reload(); }} />}
    </>
  );
}
