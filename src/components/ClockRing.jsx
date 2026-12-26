import React from 'react';
import { clockText } from '../lib/draftClock.js';

// A clock in a ring that drains as time runs out. The draft's pick clock turns gold under 30 seconds and red (and blinking) under 10.
// play: a key play's play clock. White, red under 10, blinking under 6, and the ring thins out and is gone when it hits 0.
export default function ClockRing({ left, full, paused, size = 180, label = 'on the clock', play = false }) {
  if (play) return <PlayRing left={left} full={full} size={size} />;
  const r = 46; const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, left / (full || 1)));
  // Short (bot) clocks go by how much is left; real clocks turn gold at 30 seconds and red at 10.
  const tone = paused ? 'paused' : full <= 30 ? (frac < 0.34 ? 'gold' : 'green') : left <= 10 ? 'red' : left <= 30 ? 'gold' : 'green';
  return (
    <div className={`clock-ring ${tone}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="clock-track" cx="50" cy="50" r={r} />
        <circle className="clock-fill" cx="50" cy="50" r={r} strokeDasharray={c} strokeDashoffset={c * (1 - frac)} />
      </svg>
      <div className="clock-text">
        <b>{paused ? '⏸' : clockText(left)}</b>
        <small>{paused ? 'paused' : label}</small>
      </div>
    </div>
  );
}

// It glides to where it'll be a second from now, so it never jumps from one second to the next.
function PlayRing({ left, full, size }) {
  const r = 42, c = 2 * Math.PI * r, next = Math.max(0, (left - 1) / full);
  return (
    <div className={`snap-ring${left < 10 ? ' red' : ''}${left < 6 ? ' blink' : ''}`} style={{ width: size, height: size }} role="timer" aria-label={`${left} seconds left`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="snap-track" cx="50" cy="50" r={r} style={{ opacity: left < 6 ? Math.max(0, (left - 1) / 5) : 1 }} />
        <circle className="snap-fill" cx="50" cy="50" r={r} style={{ strokeDasharray: `${c * next} ${c}`, strokeWidth: left < 6 ? 2 + Math.max(0, left - 1) * 1.8 : 11 }} />
      </svg>
      <b>{left}</b>
    </div>
  );
}
