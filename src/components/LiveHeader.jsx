import React from 'react';
import useNextUp from './useNextUp.js';
import { currentSeason, phaseName } from '../data/teams.js';
import { STAGES } from '../lib/liveStage.js';

// Live tab banner: the part of the year (Preseason, Offseason...), what's happening now, and a live countdown to the next thing on the commissioner's calendar.
export default function LiveHeader({ stage }) {
  const s = STAGES[stage], next = useNextUp(stage);
  return (
    <div className={`live-head live-${stage}`}>
      <div className="live-title">
        <span className="live-pulse" />
        <small>Live · Season {currentSeason()}</small>
        <span className="season-badge">{phaseName()}</span>
        <h1>{s.icon} {s.title}</h1>
      </div>
      {next && (   // nothing on the calendar yet: no countdown at all
        <div className="live-clock">
          <small>{`${next.label} in`}</small>
          <b>{next.text}</b>
          <span className="dim">{next.when}</span>
        </div>
      )}
    </div>
  );
}
