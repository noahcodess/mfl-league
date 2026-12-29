// The tags on a player's card: 🏛️ if he's in the Hall of Fame, then a 🏆 per award he's won. Hover (or tap) one to see which: "Season 8 MVP".
import React, { useState } from 'react';
import { usePlayerAwards } from '../data/awardWinners.js';
import { useHallYear } from '../data/hallOfFame.js';

const SHORT = { mvp: 'MVP', opoy: 'Offensive Player of the Year', dpoy: 'Defensive Player of the Year', roy: 'Rookie of the Year', oroy: 'Offensive Rookie of the Year', droy: 'Defensive Rookie of the Year', cpoy: 'Comeback Player of the Year', coy: 'Coach of the Year', goty: 'Game of the Year' };

// "Season 8 MVP"
export const awardLabel = (w) => `Season ${w.season} ${SHORT[w.award] || w.award}`;

export default function AwardTags({ player }) {
  const wins = usePlayerAwards(player.id), hall = useHallYear(player), [open, setOpen] = useState(null);
  if (!wins.length && !hall) return null;
  return (
    <div className="aw-tags">
      {hall && <button className="aw-tag mvp open">🏛️<span>Hall of Fame, Season {hall}</span></button>}
      {wins.map((w) => {
        const label = awardLabel(w), k = `${w.season}-${w.award}`;
        return (
          <button key={k} className={`aw-tag${w.award === 'mvp' ? ' mvp' : ''}${open === k ? ' open' : ''}`} title={label} onClick={() => setOpen(open === k ? null : k)}>
            🏆<span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}
