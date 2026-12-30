import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { OfficePanel, OfficeChoice } from './OfficeKit.jsx';
import { SCHEDULE_EVENTS, AUTO_KINDS, useSchedule, toInput, setScheduleItem, setScheduleAuto, whenText } from '../data/schedule.js';
import { faRound } from '../data/freeAgency.js';
import { datesDone } from '../lib/deskSeason.js';
import { currentSeason, currentPhase, offseasonStep } from '../data/teams.js';

// Commissioner: put a real date and time on any offseason event. Saving tells every coach and starts a countdown on their hub. What already happened is tucked away.
export default function ScheduleEditor({ canControl }) {
  const [season, setSeason] = useState(currentSeason() + (offseasonStep() === -1 && currentPhase() === 'offseason' ? 1 : 0)), [all, setAll] = useState(false);   // the season just ended: next season's dates
  const [version, setVersion] = useState(0);
  const [draft, setDraft] = useState({});
  const [autoError, setAutoError] = useState('');
  const rows = useSchedule(season, version);
  if (!rows) return <p className="ofc-none">Loading the dates...</p>;
  const byKind = Object.fromEntries(rows.map((r) => [r.kind, r]));
  const done = season === currentSeason() ? datesDone(faRound()) : [], show = all ? SCHEDULE_EVENTS : SCHEDULE_EVENTS.filter(([k]) => !done.includes(k));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  return (
    <OfficePanel title="League dates" note={`Your time (${zone.split('/').pop().replace(/_/g, ' ')})`}>
      <OfficeChoice label={`Coaches see a countdown for every date you set. Season ${season}'s dates start with its offseason.`} value={season} options={[currentSeason(), currentSeason() + 1].map((x) => [x, `Season ${x}`])} onChange={(x) => { setSeason(x); setDraft({}); }} />
      {autoError && <p className="ofc-err">{autoError}</p>}
      <p className="dk-tip">Dates have to go in order. A date that runs by itself needs someone on the site at that time, and the step before it done.</p>
      <ul className="sched-list">
        {show.map(([kind, label]) => {
          const set = byKind[kind];
          const value = draft[kind] ?? (set ? toInput(set.at) : '');
          const changed = value && (!set || value !== toInput(set.at));
          return (
            <li key={kind} className={set ? 'set' : ''}>
              <div className="sched-name"><b>{label}</b><small>{set ? whenText(set.at) : 'No date yet'}</small></div>
              <input type="datetime-local" aria-label={label} value={value} disabled={!canControl} onChange={(e) => setDraft((d) => ({ ...d, [kind]: e.target.value }))} />
              <ConfirmButton className="ofc-main" label="Save" disabled={!canControl || !changed} title={`Set ${label} for ${value ? whenText(new Date(value).toISOString()) : ''}?`}
                yes="Set the date" text="Every coach gets a notice on the site and a countdown on their team hub."
                onConfirm={async () => { await setScheduleItem(season, kind, label, new Date(value).toISOString()); setDraft((d) => ({ ...d, [kind]: undefined })); setVersion((v) => v + 1); }} />
              <ConfirmButton className="ofc-btn" label="Clear" disabled={!canControl || !set} title={`Remove the date for ${label}?`} yes="Remove it"
                text="Coaches are told it no longer has a date." onConfirm={async () => { await setScheduleItem(season, kind, label, null); setVersion((v) => v + 1); }} />
              {AUTO_KINDS.includes(kind) ? (
                <label className={`sched-auto${set?.auto ? ' on' : ''}`} title={set ? '' : 'Set a date first'}>
                  <input type="checkbox" checked={!!set?.auto} disabled={!canControl || !set}
                    onChange={async (e) => { setAutoError(''); try { await setScheduleAuto(season, kind, e.target.checked); setVersion((v) => v + 1); } catch (err) { setAutoError(err.message); } }} />
                  Runs by itself at that time
                  {set?.ranAt && <em>Done</em>}{set?.autoError && <em className="bad">⚠️ {set.autoError}</em>}
                </label>
              ) : <span className="sched-auto manual">{kind === 'birthday' || kind === 'draft' || kind === 'craft_bowl' || kind === 'season_start' ? 'You start this one' : kind === 'resign_close' ? 'Re-signing stops then' : 'Date only'}</span>}
            </li>
          );
        })}
      </ul>
      {done.length > 0 && <button type="button" className="ofc-btn dk-more" onClick={() => setAll(!all)}>{all ? 'Hide the finished ones' : `Show the ${done.length} finished one${done.length === 1 ? '' : 's'}`}</button>}
    </OfficePanel>
  );
}
