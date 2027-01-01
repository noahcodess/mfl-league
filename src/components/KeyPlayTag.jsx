import React from 'react';
import { PixelKey } from './KeyPlayOverlay.jsx';
import { useCoaches } from '../data/coaches.js';

// The key play banner on the broadcast, top middle: a small version of what the coach sees. The key comes in with KEY PLAY, then flies off to the right
// and the banner opens behind it with who's choosing. Once he's called it, it turns green, spells out "Key play chosen" and fades away.
// When the defense is sure to get one too, a second strip under it says so until the call is in; then that coach gets a banner of his own (he's choosing the defense).
// Only for a real coach's key play, and never which plays he has or what he called.
export default function KeyPlayTag({ info, team }) {
  const coach = useCoaches()?.[team.id], late = info.status === 'delay' || info.status === 'late', done = info.status !== 'wait';
  return (
    <div className={`kpb${done ? ' done' : ''}${late ? ' late' : ''}`} style={{ '--tc': team.color }}>
      <div className="kpb-bar">
        <PixelKey className="kpb-mark" />
        <span><b>{info.def ? 'Defensive key play' : 'Key play'}<i aria-hidden={!done}>{[...(late ? ': time ran out' : ' chosen')].map((c, k) => <em key={k} style={{ '--k': k }}>{c}</em>)}</i></b><small>Coach {coach?.name || team.code} is choosing{info.def ? ' the defense' : ''}</small></span>
      </div>
      {info.defNext && !done && <p className="kpb-next">🛡️ Defense will call a key play after selection</p>}
      <div className="kpb-in"><PixelKey className="kpb-key" /><b>{info.def ? 'Defense' : 'Key play'}</b></div>
    </div>
  );
}
