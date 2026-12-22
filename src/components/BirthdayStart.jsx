import React, { useState } from 'react';
import ConfirmButton from './ConfirmButton.jsx';
import { advanceOffseason } from '../data/leagueEngine.js';
import { setScheduleItem, toInput, whenText } from '../data/schedule.js';
import { OPENS_EARLY } from '../data/farewellCeremony.js';
import { currentSeason } from '../data/teams.js';
import { DEMO } from '../data/demo.js';

const fill = () => document.documentElement.requestFullscreen?.()?.catch(() => {});   // the click that opens the show also goes full screen, where Start is waiting
export const playShow = () => { if (!document.fullscreenElement) fill(); window.dispatchEvent(new Event('mfl-bday-replay')); };   // BirthdayShowGate opens the show

// The commissioner's side of the ceremony: set (or change) its time, then a Start button that unlocks 5 minutes before it. With
// no time set he can still run it. Starting turns everyone a year older and opens the show. ran: that part is done, the show isn't.
export default function BirthdayStart({ at, left, ran, reload }) {
  const [edit, setEdit] = useState(false), [value, setValue] = useState(at ? toInput(at) : ''), locked = at && !ran && left > OPENS_EARLY, picked = value && !Number.isNaN(Date.parse(value));
  const run = async () => {
    fill();   // has to happen right on the click
    try { if (!DEMO) { await advanceOffseason(); await reload?.(); } } catch (e) { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); throw e; }
    playShow();
  };
  const start = (label, className) => (
    <ConfirmButton className={className} label={label} title="Start Birthday & Farewell?" yes="Start it" onConfirm={run}
      text="Get everyone in the Discord call and share your screen first. Every player turns a year older, retirements happen, and the show opens in full screen. It doesn't play until you press Start there. Coaches find out who retired when it reaches the last slide." />
  );
  if (ran) return <><button className="bfw-cta" onClick={playShow}>▶ Open the show</button><p className="bfw-tip">Coaches can't see who retired until the show reaches its last slide.</p></>;
  return (
    <>
      {at && (locked ? <button className="bfw-cta" disabled>🔒 Opens 5 minutes before</button> : start('▶ Start the ceremony', 'bfw-cta'))}
      {(edit || !at) && (
        <div className="bfw-when">
          <input type="datetime-local" aria-label="Ceremony date and time" value={value} onChange={(e) => setValue(e.target.value)} />
          <ConfirmButton className="bfw-save" label={at ? 'Save' : 'Set the time'} disabled={!picked || (at && value === toInput(at))} title={`Set the ceremony for ${picked ? whenText(new Date(value).toISOString()) : ''}?`} yes="Set the time"
            text="Every coach gets a notice on the site, and the countdown starts on everyone's Live tab."
            onConfirm={async () => { await setScheduleItem(currentSeason(), 'birthday', 'Birthday & Farewell', new Date(value).toISOString()); await reload?.(); setEdit(false); }} />
        </div>
      )}
      <p className="bfw-links">{at ? <button onClick={() => setEdit(!edit)}>{edit ? 'Never mind' : 'Change the time'}</button> : start('Start without a countdown', '')}</p>
    </>
  );
}
