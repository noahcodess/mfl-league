import React, { useState } from 'react';
import CoachBoard from './CoachBoard.jsx';
import KeyPlayPanel from './KeyPlayPanel.jsx';
import KeyPlayOverlay from './KeyPlayOverlay.jsx';
import ClockTimeout from './ClockTimeout.jsx';
import { TEST_MOMENTS, keyPlayKeys } from '../lib/keyPlays.js';

// The coaching room once it's open: the scoreboard in the game's program style, a line about the Discord call (the game itself
// is only on the commissioner's stream), then the coach with his key plays (keyState: from KeyPlayWatch, which opens the real
// ones on any page) and the timeout button. Everything follows the live game state.
export default function CoachRoom({ bc, game, home, away, me, coach, st, rec, onTimeout, canTest, keyState }) {
  const [moment, setMoment] = useState(null), [last, setLast] = useState(null);
  const mine = me === home.id ? home : away, side = mine === home ? 'home' : 'away';
  const test = () => { const m = TEST_MOMENTS[Math.floor(Math.random() * TEST_MOMENTS.length)]; setMoment({ m, keys: keyPlayKeys(m), ends: Date.now() + 27000 }); };   // practice: nothing is sent
  return (
    <div className="mt coach-room" style={{ '--tc': mine.color, '--ta': mine.accent }}>
      <CoachBoard bc={bc} home={home} away={away} st={st} rec={rec} />
      <p className="cr-line"><b>Join the Discord call to watch.</b> Week {game.week}, {game.time} on {bc.title}</p>
      <div className="cr-grid">
        <KeyPlayPanel st={keyState} gameId={game.id} last={last} coach={coach} team={mine} onTest={canTest ? test : null} />
        <ClockTimeout st={st} side={side} onTimeout={onTimeout} />
      </div>
      {moment && <KeyPlayOverlay moment={moment.m} keys={moment.keys} ends={moment.ends} team={mine} onPick={async (p) => p && setLast({ name: p.name })} onClose={() => setMoment(null)} />}
    </div>
  );
}
