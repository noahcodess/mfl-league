// The commissioner's show button under the Live tab's stage: Start the show (it asks first, and says so if it's before the set
// time), Resume it if he left mid-show, or Replay it after. The same click goes full screen. Starting tells every coach's Live tab the
// ceremony is on. Once it's over, the way back to the Desk to start the playoffs. The show itself is AwardShow.
import React, { useState } from 'react';
import Ask from './Ask.jsx';
import AwardShow from './AwardShow.jsx';
import { fillScreen, leaveScreen } from './useFullScreen.js';
import { showStep } from '../data/ceremony.js';
import { links } from '../lib/router.js';

const when = (iso) => new Date(iso).toLocaleString('en-US', { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

export default function ShowStart({ season, state, reload }) {
  const [asking, setAsking] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [open, setOpen] = useState(/devshow/.test(window.location.search) && import.meta.env.DEV);
  const early = !state.show_at || Date.parse(state.show_at) > Date.now();
  const play = () => { fillScreen(); setOpen(true); };   // full screen has to be asked for right on the click
  const start = async () => {
    setBusy(true); setErr(''); fillScreen();
    try { await showStep(season, 'start'); await reload(); setAsking(false); setOpen(true); } catch (e) { leaveScreen(); setErr(e.message); } finally { setBusy(false); }
  };
  const finish = async () => {   // the show reached the winners: the league has to hear it, since the playoffs wait for it
    for (let k = 0; k < 5; k++) {
      try { await showStep(season, 'finish'); setErr(''); await reload(); return; } catch (e) { setErr(`The show ended, but the league didn't save it: ${e.message}`); await new Promise((r) => { setTimeout(r, 1500 * (k + 1)); }); }
    }
  };
  return (
    <>
      <div className="cer-controls">
        {!state.started && <button className="cer-go" onClick={() => setAsking(true)}>Start the show</button>}
        {state.started && !state.finished && <button className="cer-go" onClick={play}>Resume the show</button>}
        {state.finished && <><a className="cer-go" href={links.desk('overview')}>Go start the playoffs</a><button className="cer-again" onClick={play}>Replay the show</button></>}
      </div>
      {!asking && err && <p className="cer-err">{err} <button onClick={finish}>Try again</button></p>}
      {asking && (
        <Ask title={early ? 'Start the award show early?' : 'Start the award show?'} tone="go" yes="Start the show" busyText="Starting..." {...{ busy, err }} onYes={start} onClose={() => setAsking(false)}>
          {early && <p>{state.show_at ? <>It's set for <b>{when(state.show_at)}</b>. Anybody planning to be there then would miss it.</> : 'It never got a date, so nobody is expecting it.'}</p>}
          <p>Share your screen in the Discord call first. It goes full screen, and every coach's Live tab tells them to join.</p>
          <p>Coaches can't see the winners on the site until 2 minutes after your show ends.</p>
        </Ask>
      )}
      {open && state.started && <AwardShow season={season} state={state} onFinish={finish} onExit={() => { setOpen(false); reload(); }} />}
    </>
  );
}
