import React from 'react';
import { ALL_POSITIONS } from '../data/positions.js';

// Position filter for any list of players: everyone, or one position (positions with nobody in the list are off).
export default function PosFilter({ players, value, onChange }) {
  const count = (p) => players.filter((x) => x.position === p).length;
  return (
    <div className="posf" role="group" aria-label="Position">
      {['ALL', ...ALL_POSITIONS].map((p) => <button key={p} type="button" className={value === p ? 'on' : ''} aria-pressed={value === p} disabled={p !== 'ALL' && !count(p)} onClick={() => onChange(p)}>{p === 'ALL' ? 'All' : p}</button>)}
    </div>
  );
}
