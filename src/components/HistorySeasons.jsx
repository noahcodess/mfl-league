import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import { catsFor } from '../lib/historyFormat.js';

// League History, Season by season: pick a season and see its top 3 in every category (regular season).
export default function HistorySeasons({ board }) {
  const seasons = Object.keys(board.players?.leaders || {}).map(Number).sort((a, b) => b - a);
  const [season, setSeason] = useState(seasons[0]);
  if (!seasons.length) return <p className="dim hist-sec">No seasons played on the site yet. Leaders show up after the first games.</p>;
  const lists = board.players.leaders[season] || {};
  return (
    <section className="hist-sec">
      <div className="hist-seasons">
        {seasons.map((s) => <button key={s} className={`hg-chip big${s === season ? ' on' : ''}`} onClick={() => setSeason(s)}>Season {s}</button>)}
      </div>
      <HistoryGrid cats={catsFor(board.cats, 'leaders')} rowsOf={(c) => lists[c.key]} scope="leaders" people={board.people} limit={3} />
    </section>
  );
}
