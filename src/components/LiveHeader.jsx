import React, { useEffect, useState } from 'react';
import { useSchedule, untilText, whenText, SCHEDULE_EVENTS } from '../data/schedule.js';
import { currentSeason, phaseName } from '../data/teams.js';
import { STAGES } from '../lib/liveStage.js';

const LABEL = Object.fromEntries(SCHEDULE_EVENTS);

// Live tab banner: the part of the year (Preseason, Offseason...), what's happening now, and a live countdown to the next thing on the commissioner's calendar.
export default function LiveHeader({ stage }) {
  const s = STAGES[stage];
  const rows = useSchedule(currentSeason()) || [];
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const target = rows.find((r) => r.kind === s.next) || rows.filter((r) => Date.parse(r.at) > now).sort((a, b) => Date.parse(a.at) - Date.parse(b.at))[0];
  const left = target ? Date.parse(target.at) - now : null;
  return (
    <div className={`live-head live-${stage}`}>
      <div className="live-title">
        <span className="live-pulse" />
        <small>Live · Season {currentSeason()}</small>
        <span className="season-badge">{phaseName()}</span>
        <h1>{s.icon} {s.title}</h1>
      </div>
      {target && (   // nothing on the calendar yet: no countdown at all
        <div className="live-clock">
          <small>{`${LABEL[target.kind] || target.label} in`}</small>
          <b>{left > 0 ? untilText(left) : 'Now'}</b>
          <span className="dim">{whenText(target.at)}</span>
        </div>
      )}
    </div>
  );
}
