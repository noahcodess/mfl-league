import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { useTrophyCase } from '../data/trophyCase.js';

// A coach's career as a head coach (counted from Season 8, saved in History week): record, win %, seasons, titles, cups,
// playoff trips and the teams he's coached.
export default function CoachCareer({ name }) {
  const tc = useTrophyCase(), c = tc?.coaches?.find((x) => x.coach === name);
  if (!tc) return <p className="dim">Opening his record...</p>;
  if (!c) return <p className="dim">No finished seasons yet. His record starts when his first season ends.</p>;
  const tiles = [['📊', `${c.w}-${c.l}`, 'Record'], ['📈', (c.w / Math.max(1, c.w + c.l)).toFixed(3).replace(/^0/, ''), 'Win %'], ['📅', c.seasons, 'Seasons'], ['🏆', c.titles, 'Craft Bowls'], ['🥇', c.cups, "Commissioner's Cups"], ['🏅', c.playoffs, 'Playoff trips']];
  return (
    <div className="coach-career">
      <div className="cc-tiles">{tiles.map(([icon, v, label]) => <span key={label} className={v === 0 ? 'zero' : ''}><i aria-hidden="true">{icon}</i><b>{v}</b><small>{label}</small></span>)}</div>
      <p className="cc-teams"><small>Teams coached</small>{(c.teams || []).map(getTeam).filter(Boolean).map((t) => <span key={t.id}><TeamBadge team={t} size="sm" />{t.name}</span>)}</p>
    </div>
  );
}
