import React from 'react';
import { looksFor } from '../lib/portraitLooks.js';
import { suitUrl } from '../lib/portraitSuit.js';

const NOBODY = { color: '#8c1f2b', accent: '#ffffff' };

// A Hall of Famer in his suit and tie, in a gold frame.
export default function HallPortrait({ player, team, size = 160 }) {
  return <span className="hall-frame"><img src={suitUrl(looksFor(player), team || NOBODY, player.id)} width={size} height={size} alt="" draggable="false" /></span>;
}
