// A game that hasn't kicked off: each team's players to watch (its quarterback, its best other player on offense and its best defender), standing across from
// each other on the field in their home uniforms. Tap one for his card.
import React from 'react';
import UniformSprite from './UniformSprite.jsx';
import StarRating from './StarRating.jsx';
import { useDrips } from '../data/drip.js';
import { useHomeKits } from '../data/homeKits.js';
import { getPlayers } from '../data/players.js';
import { smartDrip } from '../lib/smartDrip.js';
import { openPlayerCard } from '../lib/playerCard.js';

const OFF = ['RB', 'WR', 'TE'], DEF = ['DE', 'DL', 'DT', 'LB', 'CB', 'SS', 'FS'];
function watch(teamId) {
  const best = getPlayers(teamId).filter((p) => p.depth === 'starter').sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name)), one = (list) => best.find((p) => list.includes(p.position));
  return [one(DEF), one(OFF), one(['QB'])].filter(Boolean);   // the quarterbacks end up in the middle, face to face
}

export default function GameStars({ home, away }) {
  const men = { away: watch(away.id), home: watch(home.id).reverse() }, kits = useHomeKits([home.id, away.id]), drips = useDrips([...men.away, ...men.home].map((p) => p.id));
  if (!men.away.length || !men.home.length || !drips) return null;
  const side = (t, list, k) => (
    <ul className={`gst-side ${k}`} style={{ '--c': t.color }}>
      {list.map((p, i) => (
        <li key={p.id} style={{ '--i': k === 'away' ? i : list.length - 1 - i }}>
          <button onClick={() => openPlayerCard(p)} title={`Open ${p.name}'s card`}>{kits[t.id] && <UniformSprite colors={kits[t.id]} player={p} drip={drips[p.id] || smartDrip(p)} team={t} scale={3} />}<b>{p.name.split(' ').slice(1).join(' ') || p.name}</b><small>{p.position}</small><StarRating value={p.stars} elite={p.elite} /></button>
        </li>
      ))}
    </ul>
  );
  return (
    <section className="mt-sec gst">
      <header><h2>👀 Players to watch</h2></header>
      <div className="gst-field" style={{ '--ca': away.color }}>{side(away, men.away, 'away')}<i>VS</i>{side(home, men.home, 'home')}</div>
    </section>
  );
}
