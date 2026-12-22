import React from 'react';
import PixelCake from './PixelCake.jsx';

// The first thing the commissioner sees when he opens the show: nothing plays until he's sharing his screen and goes full screen.
export default function BirthdayReady({ season, onGo, onLeave }) {
  return (
    <div className="bsh-ready">
      <PixelCake />
      <h1>Ready when you are</h1>
      <p>Share this screen in the Discord call and wait for everyone to join. The Season {season} ceremony starts when you go full screen.</p>
      <button className="bfw-cta" onClick={onGo}>⛶ Go full screen and start</button>
      <button className="bsh-leave" onClick={onLeave}>Not yet, go back</button>
    </div>
  );
}
