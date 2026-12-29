import React from 'react';
import SandboxButton from './SandboxButton.jsx';
import { inSandbox } from '../data/sandbox.js';
import { currentPhase, offseasonStep, phaseName } from '../data/teams.js';

// Commissioner's Desk → Test mode: the one place to turn TEST mode on or leave it. Everything done in it is put back when you leave.
export default function TestTab({ canControl, reload }) {
  const on = inSandbox();
  return (
    <section className={`card test-status${on ? ' on' : ''}`}>
      <h3>{on ? '🧪 TEST mode is on' : '🔴 Real league'}</h3>
      <p>{on ? 'Everything you do now is a test. Leaving TEST mode puts the league back exactly how it was when the test started.' : 'Nothing is being tested. Changes count for real. Turning TEST mode on saves the league as it is, so you can run steps, free agency, the draft or game weeks and then put it all back.'}</p>
      <p className="dim">Right now: {phaseName()}{currentPhase() === 'offseason' ? `, offseason step ${offseasonStep() + 1} of 5` : ''}.</p>
      {canControl && <SandboxButton onChanged={reload} label={on ? 'Leave TEST mode (resets the league)' : 'Turn on TEST mode'} />}
    </section>
  );
}
