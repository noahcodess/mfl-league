// The Commissioner's Desk → Overview: the whole league year as one joined bar, with where the league is right now. Just a map: the button that moves it is above.
import React from 'react';
import { YEAR, yearNow } from '../lib/leagueYear.js';

export default function DeskYear({ week }) {
  const { at, next, week: w } = yearNow(week), of = (i) => (i === at ? 'now' : i < at ? 'done' : i === next ? 'next' : '');
  return (
    <ol className="dk-year" aria-label="The league year">
      {YEAR.map((n, i) => <li key={n} className={of(i)}><small>{{ now: 'Now', done: 'Done', next: 'Next' }[of(i)] || ''}</small><b>{n === 'Season' && i === at ? `Week ${w}` : n}</b></li>)}
    </ol>
  );
}
