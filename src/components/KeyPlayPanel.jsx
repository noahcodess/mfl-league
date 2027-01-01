import React from 'react';
import CheckLine from './CheckLine.jsx';
import CoachSprite from './CoachSprite.jsx';

// Coaching room: the coach and his key plays, in his team's colors. Says where things stand in a line, his last call, and the
// checkbox that turns key plays off for this game (any time except while one is waiting on him). st: from KeyPlayWatch
// ({ off, wish, misses, up, last, setOff }). onTest: a practice one, when it's allowed.
export default function KeyPlayPanel({ st = {}, gameId, last, coach, team, onTest }) {
  const mine = !!st.off || st.wish === String(gameId), paused = st.misses >= 2, off = mine || paused, call = last || st.last;
  return (
    <section className="crk">
      <div className="crk-main">
        <h2>Key plays</h2>
        <p className="crk-now">{mine ? 'Off for this game' : paused ? 'The bot is calling them' : 'Waiting for one'}</p>
        <p className="crk-sub">{paused && !mine ? 'You missed two in a row. Uncheck the box to take over again.' : call ? <>Last call: {call.name}</> : off ? 'The bot calls every play.' : 'You get the whole play clock on offense, and 25 seconds on defense.'}</p>
        <CheckLine checked={off} disabled={st.up || !st.setOff} onChange={(on) => st.setOff(on, gameId)}>No key plays this game</CheckLine>
        {onTest && <button type="button" className="mt-link" onClick={onTest}>Practice one</button>}
      </div>
      <div className="crk-coach"><CoachSprite coach={coach} team={team} height={176} /><span>Coach {coach.name?.replace(/^coach\s+/i, '') || team.nickname || team.name}</span></div>
    </section>
  );
}
