import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { OfficePanel } from './OfficeKit.jsx';
import { useLeagueNumbers, setLeagueNumber } from '../data/schedule.js';
import { links } from '../lib/router.js';
import { restartDraftTest } from '../data/draftActions.js';
import { useDraftLive } from '../data/draftRoom.js';
import { openDeskWindow } from '../data/draftIntel.js';
import { inSandbox } from '../data/sandbox.js';
import { currentSeason } from '../data/teams.js';

// Every number the commissioner can tune for the draft and rooms, grouped so it's easy to find.
const GROUPS = [
  ['Pick clock (seconds)', [['draft_pick_seconds_top5', 'Picks 1 to 5'], ['draft_pick_seconds_r1', 'Rest of round 1'], ['draft_pick_seconds', 'Round 2'], ['draft_pick_seconds_r3', 'Round 3']]],
  ['Bot teams (seconds)', [['draft_bot_min_seconds', 'Fastest pick'], ['draft_bot_max_seconds', 'Slowest pick']]],
  ['Announcing (seconds)', [['draft_countdown_seconds', '"Revealed in" countdown'], ['draft_auto_approve_seconds', 'Accept a coach pick on its own after'], ['draft_auto_announce_seconds', 'Announce on its own after']]],
  ['Rooms open early (minutes)', [['draft_room_opens_minutes', 'Draft room'], ['game_room_opens_minutes', 'Game rooms']]],
  ['Draft class & scouting', [['prospect_reveal_week', 'Next class comes out in week (1 to 5)'], ['draft_class_size', 'Prospects per class'],
    ['draft_scouts_r1', 'Scouts per 1st-round pick'], ['draft_scouts_later', 'Scouts per 2nd/3rd-round pick'], ['fa_scouts', 'Free agency scouts a season']]],
  ['Kickers', [['k_pot5_pct', 'Chance a kicker prospect has 5★ potential (%)'], ['k_pot45_max', '4.5★+ potential kickers before 4.5s get rare']]],
];
const KEYS = GROUPS.flatMap(([, items]) => items.map(([k]) => k));

export default function DraftSettings({ canControl }) {
  const [version, setVersion] = useState(0);
  const [edits, setEdits] = useState({});
  const nums = useLeagueNumbers(KEYS, version);
  const live = useDraftLive(version), room = live?.status ? live : null;
  if (!nums) return <p className="ofc-none">Loading the settings...</p>;
  const changed = Object.entries(edits).filter(([k, v]) => v !== '' && Number(v) !== nums[k]);
  const save = async () => {
    for (const [k, v] of changed) await setLeagueNumber(k, Number(v)); // eslint-disable-line no-await-in-loop
    setEdits({}); setVersion((x) => x + 1);
  };
  return (
    <OfficePanel title="Draft numbers" note="You run the draft from the Commissioner Window">
      <div className="dsettings-top">
        {room && room.status !== 'done' && <span className="dstatus live">🔴 Draft in progress · pick #{room.pickNo}</span>}
        {room?.status === 'done' && <span className="dstatus done">✅ The Season {currentSeason()} draft is complete</span>}
        {room && inSandbox() && (
          <ConfirmButton className="ofc-btn" label="Restart the draft (TEST)" disabled={!canControl} title="Take the whole draft back and start over?" tone="bad" yes="Restart it"
            text="Every rookie goes back on the board and undrafted players come back from free agency. Only works in TEST mode." onConfirm={async () => { await restartDraftTest(); setVersion((x) => x + 1); }} />
        )}
        <button type="button" className="ofc-btn" onClick={openDeskWindow}>Open the Commissioner Window</button>
        <a className="dk-link" href={links.draft}>See the draft</a>
      </div>
      {GROUPS.map(([title, items]) => (
        <fieldset key={title} className="dset-group">
          <legend>{title}</legend>
          {items.map(([k, label]) => (
            <label key={k}><span>{label}</span>
              <input type="number" disabled={!canControl} value={edits[k] ?? nums[k] ?? ''} onChange={(e) => setEdits((x) => ({ ...x, [k]: e.target.value }))} />
            </label>
          ))}
        </fieldset>
      ))}
      <ConfirmButton className="ofc-main" label={`Save ${changed.length || ''} change${changed.length === 1 ? '' : 's'}`} disabled={!canControl || !changed.length} title="Save these draft settings?"
        yes="Save" text="They apply from the next pick on." onConfirm={save} />
    </OfficePanel>
  );
}
