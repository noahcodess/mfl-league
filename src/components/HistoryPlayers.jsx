import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import { SCOPES, catsFor } from '../lib/historyFormat.js';

// League History, Players: the all-time top 5 in every category, as a career, a single season or a single game.
// spot: a search result ({ scope, cat }) to open on.
export default function HistoryPlayers({ board, spot }) {
  const [scope, setScope] = useState(spot?.scope || 'career'), lists = board.players?.[scope] || {};
  return (
    <section>
      <div className="seg hist-scope">
        {SCOPES.map((s) => <button key={s.key} className={s.key === scope ? 'on' : ''} onClick={() => setScope(s.key)}>{s.label}</button>)}
      </div>
      <HistoryGrid cats={catsFor(board.cats, scope)} rowsOf={(c) => lists[c.key]} scope={scope} people={board.people} limit={5} pick={spot?.scope === scope ? spot.cat : null} />
    </section>
  );
}
