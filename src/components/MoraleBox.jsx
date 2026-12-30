// Player card → Contract & mood: where he sits from Angry to Excited and which way he's heading, why, and a trade request with its deadline.
import React, { useEffect, useState } from 'react';
import { usePlayerMorale, useTradeDeadline, MOODS, MOOD_NAMES, moodRank, moodImg } from '../data/morale.js';
import { untilText, whenText } from '../data/schedule.js';

export default function MoraleBox({ player }) {
  const m = usePlayerMorale(player.teamId ? player.id : null), deadline = useTradeDeadline(), [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);
  if (!player.teamId) return null;
  const mood = player.mood || 'normal', to = m?.target && m.target !== mood ? m.target : null, up = to && moodRank(to) > moodRank(mood);
  return (
    <section className="mb">
      <header><h3>Mood</h3>{m && <span className={to ? (up ? 'up' : 'down') : ''}>{to ? `${up ? 'Cheering up' : 'Getting worse'}, heading to ${MOOD_NAMES[to]}` : 'Staying put'}</span>}</header>
      <ol className="mb-scale">{[...MOODS].reverse().map((k) => <li key={k} className={`${k}${k === mood ? ' on' : ''}${k === to ? ' to' : ''}`} aria-current={k === mood || undefined}><img src={moodImg(k)} alt="" width="26" height="26" /><b>{MOOD_NAMES[k]}</b></li>)}</ol>
      {m?.request && <div className="mb-request"><b>He asked for a trade</b><span>{deadline ? <>Trade deadline: {whenText(deadline)} ({untilText(new Date(deadline) - now)}).</> : 'The trade deadline is after Week 8.'} Two weeks without a trade and he stops playing.</span></div>}
      {!m ? <p className="ct-note">Checking the locker room...</p> : m.reasons.length ? <ul className="mb-why">{m.reasons.map((r) => <li key={r.text} className={r.v > 0 ? 'pos' : r.v < 0 ? 'neg' : ''}><span>{r.icon}</span>{r.text}</li>)}</ul>
        : <p className="ct-note">Nothing bugging him, nothing special lifting him.</p>}
    </section>
  );
}
