// The Commissioner's Desk → Overview: the whole league year as one joined bar, with where the league is right now. Just a map: the button that moves it is above.
import React from 'react';
import { currentPhase, currentWeek, offseasonStep } from '../data/teams.js';

const YEAR = ['Birthdays', 'Re-signing', 'Free agency', 'Draft', 'Preseason', 'Season', 'Awards', 'Quarterfinals', 'Semifinals', 'Craft Bowl', 'History'];

export default function DeskYear({ week }) {
  const off = currentPhase() === 'offseason', step = offseasonStep(), w = week || currentWeek() || 1;
  // steps count the next one to run, so the one that's on is the one before it (-1: the season just ended, only History is left; 4: the draft is over, so it's the preseason)
  const at = off ? (step === -1 ? 9.5 : step === 4 ? 4 : step - 1) : w <= 12 ? 5 : w - 7;
  return (
    <ol className="dk-year" aria-label="The league year">
      {YEAR.map((n, i) => <li key={n} className={i === at ? 'now' : i < at ? 'done' : i === Math.floor(at) + 1 ? 'next' : ''}><small>{i === at ? 'Now' : i < at ? 'Done' : i === Math.floor(at) + 1 ? 'Next' : ''}</small><b>{n === 'Season' && i === at ? `Week ${w}` : n}</b></li>)}
    </ol>
  );
}
