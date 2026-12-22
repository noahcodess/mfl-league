import React, { useState } from 'react';
import PixelCake from './PixelCake.jsx';

// The first thing the commissioner sees when he opens the show: go full screen, then press Start. Nothing plays until he does both.
export default function BirthdayReady({ season, full, onFull, onGo, onLeave }) {
  const [tried, setTried] = useState(false), ready = full || tried;   // a browser that won't go full screen can still start
  return (
    <div className="bsh-ready" key={ready ? 'start' : 'full'}>
      <PixelCake />
      <h1>{ready ? 'Everyone here?' : 'Share your screen first'}</h1>
      <p>{ready ? `The Season ${season} ceremony starts when you press Start.` : 'Join the Discord call, share this screen, then go full screen.'}</p>
      {ready ? <button className="bfw-cta" onClick={onGo}>▶ Start</button> : <button className="bfw-cta" onClick={() => { onFull(); setTimeout(() => setTried(true), 1200); }}>⛶ Go full screen</button>}
      <button className="bsh-leave" onClick={onLeave}>Not yet, go back</button>
    </div>
  );
}
