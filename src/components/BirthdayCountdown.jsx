import React, { useEffect, useState } from 'react';
import { whenText } from '../data/schedule.js';

const two = (n) => String(n).padStart(2, '0');

// The big countdown to the ceremony, ticking every second. onTick(ms left) lets the commissioner's Start button unlock in step with it.
export default function BirthdayCountdown({ at, onTick }) {
  const [now, setNow] = useState(Date.now()), left = Math.max(0, Date.parse(at) - now), s = Math.floor(left / 1000);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { onTick?.(left); }, [now, at]); // eslint-disable-line react-hooks/exhaustive-deps
  const parts = [[Math.floor(s / 86400), 'days'], [Math.floor((s % 86400) / 3600), 'hours'], [Math.floor((s % 3600) / 60), 'min'], [s % 60, 'sec']].slice(s >= 86400 ? 0 : 1);
  return (
    <div className="bfw-count" role="timer" aria-label={`The ceremony is ${whenText(at)}`}>
      <div>{parts.map(([v, l]) => <span key={l}><b>{two(v)}</b><small>{l}</small></span>)}</div>
      <p>{left ? whenText(at) : 'It\'s time'}</p>
    </div>
  );
}
