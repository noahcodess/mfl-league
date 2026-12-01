// The player card's status badges: hurt (what, and when he's back) and holding out (trade request, won't play or re-sign).
import React from 'react';
import MedicalCross from './MedicalCross.jsx';
import { useInjuries, returnText } from '../data/injuries.js';
import { useHoldouts } from '../data/holdouts.js';

export default function PlayerStatusTags({ player }) {
  const hurt = useInjuries()[player.id], held = useHoldouts()[player.id];
  if (!player.teamId || (!hurt && !held)) return null;
  return (
    <div className="pcard-status">
      {hurt && <span className="ptile-hurt" title={`${hurt.label} (${hurt.severity})`}><MedicalCross /> Out: {hurt.label} · {returnText(hurt)}</span>}
      {held && <span className="ptile-hold" title="He wasn't traded within 2 game weeks of his trade request">🛑 Holding out: won't play or re-sign until he's traded</span>}
    </div>
  );
}
