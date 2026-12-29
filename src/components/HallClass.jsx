import React from 'react';
import HallCard from './HallCard.jsx';

// One Hall of Fame class on the wall. note: a line under the title. onOpen: tap a portrait.
export default function HallClass({ season, title = `Class of Season ${season}`, players, note, onOpen, children }) {
  return (
    <section className="hall-class">
      <header><h2>{title}</h2>{note && <p>{note}</p>}{children}</header>
      <div className="hall-wall">{players.map((p, i) => <HallCard key={p.id} player={p} i={i} onOpen={onOpen} />)}</div>
    </section>
  );
}
