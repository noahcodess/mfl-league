import React from 'react';
import { PixelKey } from './KeyPlayOverlay.jsx';

// On the broadcast while a coach is picking: the pixel key, KEY PLAY and who's on the clock. Never which plays he has or what he called.
export default function KeyPlayTag({ info, team }) {
  const text = info.status === 'wait' ? `${team.name} coach is picking` : info.status === 'delay' ? 'The play clock ran out' : 'The call is in';
  return <div className={`pg-key pg-key-coach ${info.status}`} style={{ '--tc': team.color }}><PixelKey className="pg-key-icon" /><span><b>KEY PLAY</b><small>{text}</small></span></div>;
}
