import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PlayArt from './PlayArt.jsx';
import ClockRing from './ClockRing.jsx';
import { DEF_SECS } from '../lib/keyClock.js';
import { keyPlayOptions, downLine, momentText, leadText } from '../lib/keyPlays.js';

const KEY = ['..####..........', '.######.........', '###..############', '###..############', '.######.....##.##', '..####......##.##'];
const PLAY_CLOCK = 24;

export function PixelKey({ className = 'kp-key' }) {
  return (
    <svg className={className} viewBox="-1 -1 19 8" shapeRendering="crispEdges" aria-hidden="true">
      {KEY.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? <rect key={`s${x}-${y}`} x={x + 0.35} y={y + 0.35} width="1" height="1" fill="#6b4a00" /> : null)))}
      {KEY.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={y < 2 ? '#fff0a8' : y < 4 ? '#ffd23f' : '#e0a800'} /> : null)))}
    </svg>
  );
}

// Seconds left on a deadline (ms), counting down on this device; never more than a full one.
export function useLeft(ends, full = PLAY_CLOCK) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  return Math.max(0, Math.min(full, Math.ceil((ends - now) / 1000)));
}

// The coach's plays for a key play (10 on offense, 8 on defense), best first: the play art, its name and what kind it is. He has the whole play clock on offense, and at 0
// it's a delay of game. On defense he has 25 seconds, and at 0 the bot picks. moment, keys: from the broadcast. ends: the deadline (ms). quick: skip the key flying in (he came from the
// notice). onPick(option, or null for the bot): sends the call.
export default function KeyPlayOverlay({ moment, keys, team, ends, quick = false, onPick, onClose }) {
  const [phase, setPhase] = useState(quick ? 'pick' : 'intro'), [called, setCalled] = useState(null), [err, setErr] = useState(''), full = moment.defense ? DEF_SECS : PLAY_CLOCK, left = useLeft(ends, full);
  const close = useRef(onClose); close.current = onClose;   // the page re-renders every second; keep the timers steady
  const options = keyPlayOptions(moment, keys), busy = phase === 'sending';
  useEffect(() => { if (phase !== 'intro') return undefined; const t = setTimeout(() => setPhase('pick'), 2700); return () => clearTimeout(t); }, [phase]);
  useEffect(() => { if (phase === 'pick' && left <= 0) { setCalled({ late: true }); setPhase('called'); } }, [phase, left]);
  useEffect(() => { if (phase !== 'called') return undefined; const t = setTimeout(() => close.current(), called?.late ? 3200 : 2000); return () => clearTimeout(t); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (o) => { setPhase('sending'); try { await onPick(o); setCalled(o || { bot: true }); setPhase('called'); } catch (e) { setErr(e.message); setPhase('pick'); } };
  return createPortal(
    <div className="kp-overlay" style={{ '--tc': team.color }}>
      {phase === 'intro' && <div className="kp-intro"><PixelKey /><b className="kp-word">{moment.defense ? 'Defense' : 'Key play'}</b></div>}
      {(phase === 'pick' || busy) && (
        <div className={`kp-pick${busy ? ' sending' : ''}`}>
          <header className="kp-head">
            <div><h2>{moment.defense && <i>Your defense</i>}{downLine(moment)}</h2><p>{momentText(moment).split(' · ').slice(1).join(' · ')} · {leadText(moment)}{moment.form ? ` · They're in ${moment.form}` : ''}</p>{moment.defNext && <p className="kp-dn">🛡️ The defense picks after you</p>}</div>
            <ClockRing play left={left} full={full} size={92} />
          </header>
          {err && <p className="kp-err">{err}</p>}
          <div className={`kp-options${moment.defense ? ' def' : ''}`}>
            {options.map((p) => (
              <button key={p.key} type="button" className="kp-play" disabled={busy} onClick={() => pick(p)}>
                <PlayArt play={p} color={team.color} />
                <span><b>{p.name}</b><em className={`k-${p.group.toLowerCase()}`}>{p.group}</em></span>
              </button>
            ))}
          </div>
          <button type="button" className="kp-bot" disabled={busy} onClick={() => pick(null)}>Let the bot call this one</button>
        </div>
      )}
      {phase === 'called' && <p className="kp-called">{called?.late ? (moment.defense ? 'Time ran out. The bot picks the defense.' : 'Delay of game. The bot calls the next play.') : called?.bot ? 'The bot calls this one.' : <>{moment.defense ? 'Defense' : 'Play'} called: <b>{called?.name}</b></>}</p>}
    </div>,
    document.body,
  );
}
