import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import StarRating from './StarRating.jsx';
import GradeStamp from './GradeStamp.jsx';
import { getTeam } from '../data/teams.js';
import { POSITION_NAMES } from '../data/positions.js';
import { heightLabel } from '../lib/format.js';

// The graphic that builds across the bottom of the draft show while the pick stands on stage: his team, name, the facts, his stars, the grade, and for picks
// 1 to 10 why he got it. Every piece slides in on its own beat (draftShow.css).
export default function DraftPickCard({ pick, variant }) {
  const team = getTeam(pick.team_id) || { name: pick.team_id }, p = pick.player || {}, notes = variant === 'full' ? (pick.grade_notes || []).slice(0, 3) : [];
  const size = [p.height && heightLabel(p.height), p.weight && `${p.weight} lbs`].filter(Boolean).join(', ');
  return (
    <div className={`dpc ${variant}`}>
      <div className="dpc-bar">
        <span className="dpc-no"><small>Pick</small><b>{pick.pick_no}</b></span>
        <span className="dpc-team"><TeamBadge team={team} size="lg" /></span>
        <span className="dpc-who"><small>{team.name}</small><b>{p.name}</b><small>{[POSITION_NAMES[p.position] || p.position, p.college, p.age && `age ${p.age}`, size].filter(Boolean).join(' · ')}{pick.how === 'auto' ? ' · auto pick' : ''}</small></span>
        <span className="dpc-stars"><small>Rating today</small><StarRating value={p.stars} /></span>
        {pick.grade && <span className="dpc-grade"><small>Grade</small><GradeStamp grade={pick.grade} /></span>}
      </div>
      {notes.length > 0 && <ul>{notes.map((n, i) => <li key={n} style={{ '--i': i }}>{n}</li>)}</ul>}
    </div>
  );
}
