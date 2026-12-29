// One player standing in his full uniform on a tile in his team's color, with what he did: players of the week (Live) and the season's leaders (League).
import React from 'react';
import UniformSprite from './UniformSprite.jsx';
import { usePlayerDrip } from '../data/drip.js';
import { openPlayerCard } from '../lib/playerCard.js';

export default function StarTile({ player: p, team: t, kit, label, value = null, text, i = 0 }) {
  const drip = usePlayerDrip(p);
  return (
    <li className="stile" style={{ '--c': t.color, '--i': i }}>
      <button onClick={() => openPlayerCard(p)} title={`Open ${p.name}'s card`}>
        <img className="stile-logo" src={t.logo} alt={t.name} />
        <span className="stile-man">{kit && drip && <UniformSprite colors={kit} player={p} drip={drip} team={t} scale={3} />}</span>
        <span className="stile-say"><small>{label}</small><b>{p.name}</b>{value != null && <strong>{value}</strong>}<span>{text}</span></span>
      </button>
    </li>
  );
}
