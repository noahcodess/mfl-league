import React, { useState } from 'react';
import { OfficeSwitch, OfficeChoice } from './OfficeKit.jsx';
import { useLeagueNumbers, setLeagueNumber } from '../data/schedule.js';

const SWITCHES = [
  ['draft_auto_reveal', 'Announce picks for me', 'Each pick goes to the show by itself after 4 seconds.'],
  ['draft_auto_accept', 'Accept coaches\' picks for me', 'You don\'t have to approve them first.'],
  ['draft_auto_timeout', 'Pick for a coach who runs out of time', 'Takes the best player on his watch list, or a good fit.'],
  ['draft_pause_rounds', 'Stop between rounds', 'The draft pauses before rounds 2 and 3 until you resume.'],
];
const PACE = { fast: [3, 8], normal: [6, 25], slow: [20, 60] };

// The Commissioner Window's autopilot: what the draft does without him, and how long bot teams take. Saved for the league, so it keeps working if he closes the window.
export default function DraftDeskAuto() {
  const [version, setVersion] = useState(0), [mine, setMine] = useState({}), [err, setErr] = useState(''), nums = useLeagueNumbers([...SWITCHES.map(([k]) => k), 'draft_bot_min_seconds', 'draft_bot_max_seconds'], version);
  const now = { ...(nums || {}), ...mine }, pace = Object.keys(PACE).find((k) => PACE[k][0] === now.draft_bot_min_seconds && PACE[k][1] === now.draft_bot_max_seconds);
  const save = async (list) => {
    setErr(''); setMine((m) => ({ ...m, ...Object.fromEntries(list) }));   // it flips right away, and flips back if the server says no
    try { for (const [k, v] of list) await setLeagueNumber(k, v); } catch (e) { setErr(e.message); setMine({}); setVersion((v) => v + 1); } // eslint-disable-line no-await-in-loop
  };
  return (
    <>
      {SWITCHES.map(([k, label, help]) => <OfficeSwitch key={k} label={label} help={help} on={now[k] === 1} disabled={!nums} onChange={(v) => save([[k, v ? 1 : 0]])} />)}
      <OfficeChoice label="Bot teams pick" value={pace} options={[['fast', 'Fast'], ['normal', 'Normal'], ['slow', 'Slow']]} disabled={!nums} onChange={(k) => save([['draft_bot_min_seconds', PACE[k][0]], ['draft_bot_max_seconds', PACE[k][1]]])} />
      {err && <p className="ofc-err">{err}</p>}
    </>
  );
}
