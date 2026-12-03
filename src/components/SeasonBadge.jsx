// The small badge above the week on the Live tab: "Regular Season" (Weeks 1-12) or "Postseason" (Week 13 on), plus the week's name.
import React from 'react';
import { phaseName } from '../data/teams.js';
import { weekLabel } from '../lib/playoffRounds.js';

export default function SeasonBadge({ week, showWeek = false }) {
  const name = phaseName(week, 'regular_season');
  return <span className={`season-badge${name === 'Postseason' ? ' post' : ''}`}>{name}{showWeek && week ? ` · ${weekLabel(week)}` : ''}</span>;
}
