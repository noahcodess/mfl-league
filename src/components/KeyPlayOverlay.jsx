import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import PlayArt from './PlayArt.jsx';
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

// Seconds left on a deadline (ms), counting down on this device; never more than a full play clock.
export function useLeft(ends) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);
  return Math.max(0, Math.min(PLAY_CLOCK, Math.ceil((ends - now) / 1000)));
}

// The coach's 10 plays for a key play, best first, each with its play art. He has the whole play clock; at 0 it's a delay of
// game. moment, keys: from the broadcast. ends: the deadline (ms). quick: skip the key flying in (he came from the banner).
// onPick(option, or null for the bot): sends the call. onOff: no more key plays this game.
export default function KeyPlayOverlay({ moment, keys, team, ends, quick = false, onPick, onOff, onClose }) {
  const [phase, setPhase] = useState(quick ? 'pick' : 'intro'), [called, setCalled] = useState(null), [err, setErr] = useState(''), left = useLeft(ends);
  const close = useRef(onClose); close.current = onClose;   // the page re-renders every second; keep the timers steady
  const options = keyPlayOptions(moment, keys);
  useEffect(() => { if (phase !== 'intro') return undefined; const t = setTimeout(() => setPhase('pick'), 2700); return () => clearTimeout(t); }, [phase]);
  useEffect(() => { if (phase === 'pick' && left <= 0) { setCalled({ late: true }); setPhase('called'); } }, [phase, left]);
  useEffect(() => { if (phase !== 'called') return undefined; const t = setTimeout(() => close.current(), called?.late ? 3200 : 2000); return () => clearTimeout(t); }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = async (o) => { setPhase('sending'); try { await onPick(o); setCalled(o || { bot: true }); setPhase('called'); } catch (e) { setErr(e.message); setPhase('pick'); } };
  return createPortal(
    <div className={`kp-overlay kp-phase-${phase}`} style={{ '--tc': team.color }}>
      {phase === 'intro' && <div className="kp-intro"><PixelKey /><b className="kp-word">Key play</b></div>}
      {(phase === 'pick' || phase === 'sending') && (
        <div className={`kp-pick${phase === 'sending' ? ' sending' : ''}`}>
          <header className="kp-head">
            <div className="kp-title"><PixelKey className="kp-mini-key" /><b>Key play</b></div>
            <div className="kp-moment"><b>{downLine(moment)}</b><span>{momentText(moment).split(' · ').slice(1).join(' · ')} · {leadText(moment)}</span></div>
            <div className={`kp-ring${left <= 5 ? ' low' : ''}`} style={{ '--k': left / PLAY_CLOCK }}><b>{left}</b><small>sec</small></div>
          </header>
          {err && <p className="notice bad">{err}</p>}
          <div className="kp-options">
            {options.map((p, i) => (
              <button key={p.key} className={`kp-card g-${p.group.toLowerCase()}`} style={{ '--i': i }} disabled={phase === 'sending'} onClick={() => pick(p)}>
                <span className="kp-chip">{p.group}</span>
                <PlayArt play={p} color={team.color} />
                <b>{p.name}</b><small>{p.tag}{p.note && <em>{p.note}</em>}</small>{p.form && <i>{p.form}</i>}
              </button>
            ))}
          </div>
          <footer className="kp-foot"><button className="link-btn" disabled={phase === 'sending'} onClick={() => pick(null)}>Let the bot call this one</button>{onOff && <button className="link-btn" disabled={phase === 'sending'} onClick={onOff}>No key plays this game</button>}</footer>
        </div>
      )}
      {phase === 'called' && <div className="kp-called">{called?.late ? '🚩 The play clock hit 0. Delay of game, and the bot calls the next play.' : called?.bot ? '🤖 The bot calls this one' : <>✅ Play called: <b>{called?.name}</b></>}</div>}
    </div>,
    document.body,
  );
}
