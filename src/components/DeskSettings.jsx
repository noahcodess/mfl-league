// The Commissioner's Desk → Settings: the league's rules he can change, the draft's numbers (open first around the draft), and TEST mode (on, off, and Sim to any spot).
import React from 'react';
import Tabs from './Tabs.jsx';
import LeagueRules from './LeagueRules.jsx';
import DraftSettings from './DraftSettings.jsx';
import SandboxButton from './SandboxButton.jsx';
import SimTo from './SimTo.jsx';
import { deskSeason } from '../lib/deskSeason.js';
import { inSandbox } from '../data/sandbox.js';

function TestMode({ canControl, reload }) {
  const on = inSandbox();
  return (
    <div className="dk-test">
      <div className={`ofc-now dk-now${on ? ' hot' : ''}`}>
        <div><h3>{on ? 'TEST mode is on' : 'This is the real league'}</h3>
          <p>{on ? 'Everything you do now is a test. Leaving puts the league back exactly how it was when the test started.' : 'Everything you do counts. Turn on TEST mode to try things: the league is saved first and put back when you leave.'}</p></div>
        {canControl && <div className="ofc-acts"><SandboxButton onChanged={reload} label={on ? 'Leave TEST mode' : 'Turn on TEST mode'} /></div>}
      </div>
      {canControl && <SimTo reload={reload} />}
    </div>
  );
}

export default function DeskSettings({ canControl, reload, sub }) {
  return (
    <Tabs look="line" initial={sub || deskSeason().settings} tabs={[
      { key: 'rules', label: 'League rules', render: () => <LeagueRules canControl={canControl} /> },
      { key: 'draft', label: 'Draft', render: () => <DraftSettings canControl={canControl} /> },
      { key: 'test', label: inSandbox() ? 'TEST mode (on)' : 'TEST mode', render: () => <TestMode canControl={canControl} reload={reload} /> },
    ]} />
  );
}
