import React from 'react';
import HallCard from './HallCard.jsx';

// One Hall of Fame class on the wall. onOpen: tap a portrait.
export default function HallClass({ season, title = `Class of Season ${season}`, players, onOpen, children }) {
  return (
    <section className="hall-class">
      <header><h2>{title}</h2>{children}</header>
      <div className="hall-wall">{players.map((p, i) => <HallCard key={p.id} player={p} i={i} onOpen={onOpen} />)}</div>
    </section>
  );
}
