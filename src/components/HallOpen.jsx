import React, { useState } from 'react';
import HallPlaque from './HallPlaque.jsx';
import PlayerModal from './PlayerModal.jsx';
import { lastTeam } from './HallCard.jsx';

const NOBODY = { name: 'Free agent', color: '#6b4a2a', accent: '#ffffff' };

// Whatever portrait is open: his Hall of Fame page, then his regular player card on top of it if he asks for it.
export default function HallOpen({ player, onClose }) {
  const [card, setCard] = useState(false);
  if (!player) return null;
  return <><HallPlaque player={player} onClose={onClose} onCard={() => setCard(true)} />{card && <PlayerModal player={player} team={lastTeam(player) || NOBODY} onClose={() => setCard(false)} />}</>;
}
