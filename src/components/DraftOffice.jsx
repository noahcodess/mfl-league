import React, { useState } from 'react';
import { openWindow } from '../lib/windows.js';
import { useDeskOpen } from '../data/deskWindow.js';
import { openDraftOnLive } from '../data/draftActions.js';
import { links } from '../lib/router.js';

// Only the commissioner sees this, under the stage: how to run the night. Before the draft, the three things to do in order (open the Commissioner Window, share this
// screen, press Start Draft in that window); during it, what's waiting on him. live: is the draft on everybody's Live tab ({ open, opened }).
export default function DraftOffice({ info, live, onLive, onFull }) {
  const desk = useDeskOpen(true), [blocked, setBlocked] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const open = () => setBlocked(!openWindow('draftDesk'));
  const put = async (on) => { setErr(''); setBusy(true); try { await openDraftOnLive(on); onLive(); } catch (e) { setErr(e.message); } setBusy(false); };
  const waiting = info.phase === 'paused' ? 'The draft is paused' : info.pickState === 'in' ? 'A pick is in. Accept it or send it back' : info.pickState === 'accepted' ? 'A pick is ready to announce' : info.timeUp ? "Time's up. It's your call" : null;
  const on = info.phase === 'live' || info.phase === 'paused';
  if (info.phase === 'done') return null;
  return (
    <section className="doff">
      {info.phase === 'pre' && live && !live.open && <div className="doff-live"><p><b>Only you can see this right now</b>Everyone else's Live tab is still on something else.</p><button type="button" className="mt-go" disabled={busy} onClick={() => put(true)}>Put the draft on the Live tab</button></div>}
      {info.phase === 'pre' ? (
        <ol className="doff-steps">
          <li className={desk ? 'ok' : 'now'}><b>1. Open the Commissioner Window</b><p>The whole draft runs from it: starting, accepting picks, and announcing them. Keep it on your second monitor.</p><button type="button" className="mt-go" onClick={open}>{desk ? 'Bring it to the front' : 'Open the Commissioner Window'}</button></li>
          <li className={desk ? 'now' : ''}><b>2. Share this screen</b><p>Go full screen, then share it on the Discord call. Never share the window, it shows secrets.</p><button type="button" className="doff-btn" onClick={onFull}>Go full screen</button></li>
          <li><b>3. Press Start Draft</b><p>The button is in the Commissioner Window. The first team goes on the clock 10 seconds later.</p></li>
        </ol>
      ) : (
        <div className={`doff-live${on && (!desk || waiting) ? ' hot' : ''}`}>
          <p><b>{!desk ? "The Commissioner Window isn't open" : waiting || 'You run the draft from the Commissioner Window'}</b>{!desk ? 'You need it to accept and announce picks.' : waiting ? 'Do it in the Commissioner Window.' : 'Share this screen, not that one.'}</p>
          <button type="button" className="doff-btn" onClick={onFull}>Go full screen</button><button type="button" className="mt-go" onClick={open}>{desk ? 'Bring it to the front' : 'Open the Commissioner Window'}</button>
        </div>
      )}
      {info.phase === 'pre' && live?.opened && <p className="doff-note">The draft is on everyone's Live tab. It hasn't started. <button type="button" className="mt-link" disabled={busy} onClick={() => put(false)}>Take it off</button></p>}
      {blocked && <p className="doff-note bad">Your browser blocked the window. Allow pop-ups for this site, or <a href={links.draftDesk} target="_blank" rel="noreferrer">open it in a new tab</a>.</p>}
      {err && <p className="doff-note bad">{err}</p>}
    </section>
  );
}
