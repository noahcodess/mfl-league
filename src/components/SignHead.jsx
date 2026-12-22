import React from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { POSITION_NAMES } from '../data/positions.js';
import { heightLabel } from '../lib/format.js';
import { potentialLeft } from '../lib/potentialLeft.js';
import { openPlayerCard } from '../lib/playerCard.js';

// The top of a signing screen (re-signing or free agency): the player in his jersey's colors. Tap him for his full card.
export default function SignHead({ player, team, potential, onClose }) {
  return (
    <header className="sn-head">
      <button type="button" className="sn-face" onClick={() => openPlayerCard(player)} title="Full player card"><Headshot player={player} team={team} size={128} /></button>
      <div>
        <h2>{player.name}</h2>
        <p>{POSITION_NAMES[player.position] || player.position}, age {player.age}{player.height ? `, ${heightLabel(player.height)}` : ''}</p>
        <span className="sn-stars"><StarRating value={player.stars} peak={player.peakStars} />{potentialLeft(player, potential) && <small>Potential <StarRating value={potential} /></small>}</span>
      </div>
      <button type="button" className="sn-x" onClick={onClose} aria-label="Close">×</button>
    </header>
  );
}
