import React, { useState } from 'react';
import HistoryCard from './HistoryCard.jsx';

// A wall of League History cards with a row of group chips on top (All, Passing, Rushing, ...) and a switch that opens every
// card's full top list. rowsOf(cat) gives each category's ranked entries; categories with nobody in them sink to the end.
// pick: the category a search opened (its group, its card open and lit).
export default function HistoryGrid({ cats, rowsOf, scope, people, limit, pick }) {
  const groups = [...new Set(cats.map((c) => c.grp))];
  const [grp, setGrp] = useState(cats.find((c) => c.key === pick)?.grp || 'All'), [all, setAll] = useState(false);
  const shown = cats.filter((c) => grp === 'All' || c.grp === grp).sort((a, b) => (rowsOf(b)?.length ? 1 : 0) - (rowsOf(a)?.length ? 1 : 0));
  return (
    <>
      <div className="hg-bar">
        <div className="hg-chips" role="tablist">
          {['All', ...groups].map((g) => <button key={g} className={`hg-chip${g === grp ? ' on' : ''}`} onClick={() => setGrp(g)}>{g}</button>)}
        </div>
        <button className={`hg-all${all ? ' on' : ''}`} onClick={() => setAll(!all)}>{all ? 'Leaders only' : `Show every top ${limit}`}</button>
      </div>
      <div className="hg-grid">
        {shown.map((c) => <HistoryCard key={`${scope}-${c.key}-${all}`} cat={c} rows={rowsOf(c)} scope={scope} people={people} limit={limit} start={all || c.key === pick} lit={c.key === pick} />)}
      </div>
    </>
  );
}
