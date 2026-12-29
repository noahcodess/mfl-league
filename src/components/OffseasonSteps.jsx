import React from 'react';
import { GROWTH_SHORT } from '../lib/growthRules.js';

// The offseason calendar. The commissioner moves the league from one step to the next from his screen.
// The step just run is what's happening now (e.g. the re-signing window); the next one is up next.
export const OFFSEASON_STEPS = [
  ['Birthday & Farewell', GROWTH_SHORT],
  ['Re-signing', 'Expiring contracts end. Teams re-sign their own players before the market opens.'],
  ['Free agency', 'Trades open too. Anyone not re-signed is up for grabs: teams bid, players pick over 3 rounds.'],
  ['Draft', 'Rookies join the league. The draft is live on the Live tab, and you run it from the Commissioner Window.'],
  ['Training camp', 'Set depth charts before Week 1.'],
];

// The offseason's first step, right after the Craft Bowl (step -1): the season is official, then the next one starts.
export const HISTORY_STEP = ['History updates', 'The season that just ended is official: its champion, Commissioner\'s Cup, conference titles and records are saved to League History. Running it starts the next season.'];

// compact: a one-line step bar plus what's happening now (for the dashboard).
export default function OffseasonSteps({ current = 0, title = 'Offseason road map', compact = false }) {
  if (compact) {
    const live = OFFSEASON_STEPS[current - 1];
    const next = OFFSEASON_STEPS[current];
    return (
      <section className="card">
        <h3>{title}</h3>
        <div className="stepbar">{OFFSEASON_STEPS.map(([name], i) => (
          <span key={name} className={i < current - 1 ? 'done' : i === current - 1 ? 'live' : i === current ? 'now' : ''} title={OFFSEASON_STEPS[i][1]}>{name}</span>
        ))}</div>
        <div className="step-now">
          {live && <><b>Now: {live[0]}</b><p>{live[1]}</p></>}
          {next && <p style={{ marginTop: live ? 8 : 0 }}><b style={{ display: 'inline' }}>Up next: {next[0]}.</b> {next[1]}</p>}
        </div>
      </section>
    );
  }
  return (
    <section className="card">
      <h3>{title}</h3>
      <ol className="steps">
        {OFFSEASON_STEPS.map(([name, help], i) => (
          <li key={name} className={i < current - 1 ? 'done' : i === current - 1 ? 'live' : i === current ? 'now' : ''}>
            <span className="step-dot">{i < current ? '✓' : i + 1}</span>
            <span className="step-text"><b>{name}</b><small>{i === current ? `Up next. ${help}` : i === current - 1 ? `Now. ${help}` : help}</small></span>
          </li>
        ))}
      </ol>
    </section>
  );
}
