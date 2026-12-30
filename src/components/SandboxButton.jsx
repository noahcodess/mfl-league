import React, { useState } from 'react';
import Ask from './Ask.jsx';
import { inSandbox, enterSandbox, exitSandbox } from '../data/sandbox.js';

// The TEST mode switch (only in Commissioner's Desk → Settings), with a warning before turning it on or off.
export default function SandboxButton({ onChanged, label }) {
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const on = inSandbox();
  const go = async () => {
    setBusy(true); setError('');
    try { await (on ? exitSandbox() : enterSandbox()); await onChanged?.(); setConfirm(false); } catch (e) { setError(e.message); }
    setBusy(false);
  };
  return (
    <>
      <button className={`btn small test-btn${on ? ' on' : ''}`} onClick={() => setConfirm(true)} title={on ? 'Leave TEST mode and reset the league' : 'Try things without touching the real league'}>
        {label || (on ? 'EXIT TEST' : 'TEST')}
      </button>
      {confirm && (
        <Ask title={on ? 'Leave TEST mode?' : 'Turn on TEST mode?'} tone={on ? 'bad' : 'go'} yes={on ? 'Leave and reset' : 'Turn it on'} busyText={on ? 'Putting it back...' : 'Saving the league...'} busy={busy} err={error} onYes={go} onClose={() => setConfirm(false)}>
          {on ? <p>Everything done since you turned it on is erased, and the league goes back to how it was. Coach accounts stay.</p>
            : <><p>The league is saved first. Then you can sim, draft and sign for real, and it all goes back to right now when you leave.</p><p>The whole site turns green for everybody, so nobody mistakes it for the real league.</p></>}
        </Ask>
      )}
    </>
  );
}
