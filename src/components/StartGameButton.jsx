import React, { useState } from 'react';
import Ask from './Ask.jsx';
import { AskGame } from './AskArt.jsx';
import { whenText } from '../data/schedule.js';

const TEN_MIN = 10 * 60e3;

// Commissioner: Start game. Always green, and it glows within 10 minutes of kickoff, when one press starts it.
// Starting before that (or with no kickoff time) asks once first ("league mates won't know"). gate: the "finish last week first" check. game: { away, home }.
export default function StartGameButton({ startsAt, now, onStart, gate, game }) {
  const [ask, setAsk] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState('');
  const at = startsAt ? Date.parse(startsAt) : null, ready = at && at - now <= TEN_MIN;
  const go = async () => { setBusy(true); setErr(''); try { await onStart(); setAsk(false); } catch (e) { setErr(e.message); setAsk(true); } finally { setBusy(false); } };
  const press = () => (ready ? go() : setAsk(true));
  return (
    <>
      <button className={`btn gp-start ${ready ? 'ready' : 'early'}`} disabled={busy} onClick={() => (gate ? gate(press) : press())}>▶ {busy ? 'Starting...' : 'Start game'}</button>
      {ask && (
        <Ask title={ready ? 'Start the game?' : 'Start it early?'} art={game && <AskGame away={game.away} home={game.home} />} tone="go" yes="Start the game" busyText="Starting..." {...{ busy, err }} onYes={go} onClose={() => setAsk(false)}>
          {!ready && <p>{at ? <>Kickoff is set for <b>{whenText(startsAt)}</b>. Anybody planning to watch then would miss the start.</> : "This game doesn't have a kickoff time, so nobody got a countdown. Coaches who aren't on the site won't get key plays."}</p>}
        </Ask>
      )}
    </>
  );
}
