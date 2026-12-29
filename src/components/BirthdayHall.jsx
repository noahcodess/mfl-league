import React from 'react';
import HallCard from './HallCard.jsx';
import { hallCrest } from '../lib/hallArt.js';

// The Hall of Fame part of the farewell show: the new class, one framed portrait at a time.
export default function BirthdayHall({ players }) {
  const n = players.length;
  return (
    <div className={`bsh-hall hall-class${n > 5 ? ' many' : ''}`}>
      <img src={hallCrest()} width="96" height="96" alt="" />
      <h1>Welcome to the Hall of Fame</h1>
      <p>{players.every((p) => p.hall.founder) ? `The ${n} founders, the best players from before the site.` : n === 1 ? 'One career was good enough this year.' : `${n} careers were good enough this year.`}</p>
      <div className="hall-wall">{players.map((p, i) => <HallCard key={p.id} player={p} i={14 + i * 9} />)}</div>
    </div>
  );
}
