import React from 'react';
import useNextUp from './useNextUp.js';
import { STAGES } from '../lib/liveStage.js';

// The heading of a Live tab moment (History updates, the award ceremony): its art, its name, the season, and on the right what's next and how long until it. right: something else there instead.
export default function LiveHeader({ stage, title, sub, art, right, children }) {
  const s = STAGES[stage], next = useNextUp(stage);
  return (
    <header className={`lvh lvh-${stage}`}>
      <span className="lvh-art">{art || s.icon}</span>
      <div className="lvh-name"><h1>{title || s.title}</h1><p>{sub}</p></div>
      {right !== undefined ? right : next && <div className="lvh-next"><span>{next.label} in</span><b>{next.text}</b><small>{next.when}</small></div>}   {/* nothing on the calendar yet: no countdown at all */}
      {children}
    </header>
  );
}
