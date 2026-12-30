// The Commissioner's Desk → Settings → League rules: only what he can change, one line each. How the rules work is in the Rulebook.
import React, { useState } from 'react';
import { OfficePanel, OfficeSwitch } from './OfficeKit.jsx';
import ConfirmButton from './ConfirmButton.jsx';
import { useLeagueNumbers, setLeagueNumber } from '../data/schedule.js';
import { currentSeason } from '../data/teams.js';
import { links } from '../lib/router.js';

// key, name, what it does, default, unit, lowest, highest
const NUMBERS = [
  ['regression_from_season', 'Older players start slipping', 'The first season players 25 and up can lose stars on their birthday.', 8, 'season', 1, 99],
  ['trade_request_angry_pct', 'Angry players ask for a trade', 'The chance an angry player asks out while trading is open.', 90, '%', 0, 100],
  ['trade_request_unhappy_pct', 'Unhappy players ask for a trade', 'The same, for a player who\'s only unhappy.', 15, '%', 0, 100],
  ['drip_cooldown', 'Wait between gear changes', 'How long a player waits before his gear or number can change again.', 2, 'weeks', 0, 12],
];

export default function LeagueRules({ canControl }) {
  const [version, setVersion] = useState(0), [draft, setDraft] = useState({}), nums = useLeagueNumbers([...NUMBERS.map(([k]) => k), 'special_teams_injuries'], version), kicks = Number(nums?.special_teams_injuries ?? 0) === 1, again = () => setVersion((v) => v + 1);
  if (!nums) return <p className="ofc-none">Loading the rules...</p>;
  return (
    <OfficePanel title="League rules" tools={<a className="dk-link" href={links.rulebook}>Open the Rulebook</a>}>
      <ul className="dk-rules">
        {NUMBERS.map(([k, name, help, def, unit, min, max]) => {
          const cur = nums[k] ?? def, val = draft[k] ?? cur, bad = val === '' || Number(val) < min || Number(val) > max, early = k === 'regression_from_season' && Number(val) <= currentSeason();
          return (
            <li key={k}>
              <span><b>{name}</b><small>{help}</small></span>
              <label><input type="number" min={min} max={max} aria-label={name} value={val} disabled={!canControl} onChange={(e) => setDraft((d) => ({ ...d, [k]: e.target.value }))} /> {unit}</label>
              <ConfirmButton className="ofc-main" label="Save" disabled={!canControl || bad || Number(val) === cur} title={`${name}: ${unit === 'season' ? `Season ${val}` : `${val}${unit === '%' ? '%' : ` ${unit}`}`}?`} yes="Save" text={early ? 'Players can slip at the very next birthday step.' : 'It counts from now on.'}
                onConfirm={async () => { await setLeagueNumber(k, Number(val)); setDraft((d) => ({ ...d, [k]: undefined })); again(); }} />
            </li>
          );
        })}
      </ul>
      <OfficeSwitch on={kicks} disabled={!canControl} label="Injuries on kicks" help={kicks ? 'Players can get hurt on kickoffs, punts, returns and field goals.' : 'Nobody gets hurt on kickoffs, punts, returns, field goals or extra points.'} onChange={async (v) => { await setLeagueNumber('special_teams_injuries', v ? 1 : 0); again(); }} />
    </OfficePanel>
  );
}
