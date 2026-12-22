import React from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import MedicalCross from './MedicalCross.jsx';

// Where everyone lines up, in percent of the field: [position, which starter, across, down].
const SPOTS = {
  offense: [['WR', 1, 7, 31], ['OT', 1, 27, 31], ['OG', 1, 38.5, 31], ['C', 1, 50, 31], ['OG', 2, 61.5, 31], ['OT', 2, 73, 31], ['TE', 1, 84, 31], ['WR', 2, 94, 38], ['QB', 1, 50, 61], ['RB', 1, 63, 82]],
  defense: [['SS', 1, 50, 14], ['LB', 1, 35, 42], ['LB', 2, 65, 42], ['CB', 1, 7, 56], ['CB', 2, 93, 56], ['DE', 1, 23, 72], ['DT', 1, 36.5, 72], ['DL', 1, 50, 72], ['DT', 2, 63.5, 72], ['DE', 2, 77, 72]],
};

// The starters standing on the field where they'd line up. Tap one for his card.
export default function FieldLineup({ side, players, team, onOpen, hurt = {} }) {
  const at = (pos, n) => players.filter((p) => p.position === pos && p.depth === 'starter').sort((a, b) => (a.slot || 0) - (b.slot || 0) || b.stars - a.stars)[n - 1];
  return (
    <div className={`turf ${side}`} style={{ '--tc': team.color, '--ta': team.accent }}>
      <span className="turf-line" aria-hidden="true" />
      {SPOTS[side].map(([pos, n, x, y]) => {
        const p = at(pos, n);
        return p ? (
          <button key={`${pos}${n}`} type="button" className="spot" style={{ left: `${x}%`, top: `${y}%` }} onClick={() => onOpen(p)} aria-label={`${pos} ${p.name}, ${p.stars} stars`}>
            <span className="spot-face"><Headshot player={p} team={team} size={64} />{hurt[p.id] && <MedicalCross />}</span>
            <b>{p.name.split(' ').slice(1).join(' ') || p.name}</b><i>{pos}</i><StarRating value={p.stars} />
          </button>
        ) : <span key={`${pos}${n}`} className="spot empty" style={{ left: `${x}%`, top: `${y}%` }}><span className="spot-face" /><i>{pos}</i></span>;
      })}
    </div>
  );
}
