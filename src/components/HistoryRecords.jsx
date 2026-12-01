import React, { useState } from 'react';
import HistoryGrid from './HistoryGrid.jsx';
import { SCOPES, catsFor } from '../lib/historyFormat.js';

// League History, Records: the all-time top 5 in every category, as a single season, a career or a single game.
// Seasons and careers count the regular season; single games count the playoffs too.
export default function HistoryRecords({ board }) {
  const [scope, setScope] = useState('season');
  const lists = board.players?.[scope] || {};
  return (
    <section className="hist-sec">
      <div className="seg hist-scope">
        {SCOPES.map((s) => <button key={s.key} className={s.key === scope ? 'on' : ''} onClick={() => setScope(s.key)}>{s.icon} {s.label}</button>)}
      </div>
      <p className="dim hist-note">{scope === 'game' ? 'Every game counts, playoffs included.' : 'Regular season games only.'} Rates need enough tries to count (like 100 pass attempts in a season).</p>
      <HistoryGrid cats={catsFor(board.cats, scope)} rowsOf={(c) => lists[c.key]} scope={scope} people={board.people} limit={5} />
    </section>
  );
}
