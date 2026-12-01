import React, { useState } from 'react';
import HistoryCard from './HistoryCard.jsx';

// A wall of League History cards with a row of group chips on top (All, Passing, Rushing, ...). rowsOf(cat) gives each
// category's ranked entries; categories with nobody in them sink to the end.
export default function HistoryGrid({ cats, rowsOf, scope, people, limit }) {
  const groups = [...new Set(cats.map((c) => c.grp))];
  const [grp, setGrp] = useState('All');
  const shown = cats.filter((c) => grp === 'All' || c.grp === grp).sort((a, b) => (rowsOf(b)?.length ? 1 : 0) - (rowsOf(a)?.length ? 1 : 0));
  return (
    <>
      <div className="hg-chips" role="tablist">
        {['All', ...groups].map((g) => <button key={g} className={`hg-chip${g === grp ? ' on' : ''}`} onClick={() => setGrp(g)}>{g}</button>)}
      </div>
      <div className="hg-grid">
        {shown.map((c) => <HistoryCard key={`${scope}-${c.key}`} cat={c} rows={rowsOf(c)} scope={scope} people={people} limit={limit} />)}
      </div>
    </>
  );
}
