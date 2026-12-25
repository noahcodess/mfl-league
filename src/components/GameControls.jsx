// The controls under the broadcast: pause, speed, back and next, the crowd sound, close. Next locks on a key play until the coach's call is
// in (lock). It never says how many plays are left: a coach's call can change that. On a Sunday night
// game it also counts down to the next starting lineup showcase (introPlan) so the commissioner knows it's coming.
import React from 'react';
import SoundToggle from './SoundToggle.jsx';

const SPEEDS = [1, 2, 4];
export default function GameControls({ paused, setPaused, speed, setSpeed, i, go, lock, done, sound, snd, onClose, intro }) {
  return (
    <div className="ct-row">
      <button className="btn ghost" onClick={() => setPaused(!paused)}>{paused ? '▶ Play' : '⏸ Pause'}</button>
      {SPEEDS.map((s) => <button key={s} className={`btn ghost${speed === s ? ' on' : ''}`} onClick={() => setSpeed(s)}>{s}x</button>)}
      <button className="btn ghost" disabled={i === 0 || lock} onClick={() => go(i - 1)}>⏮ Back</button>
      <button className="btn ghost" disabled={done || lock} title={lock ? 'A coach is picking this play' : undefined} onClick={() => go(i + 1)}>{lock ? '🔒 Key play' : 'Next ⏭'}</button>
      {intro && <span className={`ct-intro${intro.when === 'now' ? ' on' : ''}`}>🎬 {intro.label} {intro.when === 'now' ? 'on air' : `displayed ${intro.when}`}</span>}
      {sound && <SoundToggle snd={snd} />}
      {onClose && <button className="btn ghost" onClick={onClose}>✕ Close</button>}
    </div>
  );
}
