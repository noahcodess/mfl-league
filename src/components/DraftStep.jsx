import React, { useState } from 'react';
import { openDraftOnLive } from '../data/draftActions.js';
import { openDeskWindow } from '../data/draftIntel.js';
import { faRound, faRounds } from '../data/freeAgency.js';
import { inSandbox } from '../data/sandbox.js';
import { links } from '../lib/router.js';

// Commissioner's Desk → Overview, on the draft step: puts the draft on everyone's Live tab. That doesn't start it, and this says so.
// status: null | 'live' | 'paused' | 'done'. opened: it's already on the Live tab.
export default function DraftStep({ canControl, status, opened, onChange }) {
  const [busy, setBusy] = useState(false), [err, setErr] = useState(''), soon = !inSandbox() && faRound() < faRounds();
  const put = async () => { setBusy(true); setErr(''); try { await openDraftOnLive(true); onChange(); window.location.hash = links.live; } catch (e) { setErr(e.message); setBusy(false); } };
  if (status === 'done') return <p>The draft is done. <a href={links.live}>See how every team did</a></p>;
  if (status) return <div className="dstep"><p><b>The draft is on right now.</b> You run it from the Commissioner Window.</p><p><a className="ofc-main" href={links.live}>See it on the Live tab</a> <button type="button" className="ofc-btn" onClick={openDeskWindow}>Open the Commissioner Window</button></p></div>;
  return (
    <div className="dstep">
      {opened ? <><p><b>The draft is on everyone's Live tab. It hasn't started.</b> Start it from the Commissioner Window.</p><p><button type="button" className="ofc-main" onClick={openDeskWindow}>Open the Commissioner Window</button> <a className="ofc-btn" href={links.live}>See it on the Live tab</a></p></>
        : <><p><button type="button" className="ofc-main" disabled={!canControl || busy || soon} onClick={put}>{busy ? 'One second...' : 'Put the draft on the Live tab'}</button></p><p className="dk-tip">{soon ? 'Finish the free agency rounds first.' : 'This only opens the page for everyone. It does not start the draft. You start it from the Commissioner Window.'}</p></>}
      {err && <p className="ofc-err">{err}</p>}
    </div>
  );
}
