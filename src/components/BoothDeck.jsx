import React, { useEffect, useState } from 'react';
import { getTeam } from '../data/teams.js';

// One button on the deck. ask: it takes two presses (the first one arms it for 3 seconds), for anything that can't be taken back.
function Key({ icon, label, onPress, ask, on, className = '', disabled, style }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return undefined; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  const press = () => { if (ask && !armed) { setArmed(true); return; } setArmed(false); onPress(); };
  return <button type="button" className={`bk ${className}${on ? ' on' : ''}${armed ? ' armed' : ''}`} style={style} disabled={disabled} aria-pressed={on} onClick={press}><i aria-hidden="true">{icon}</i><b>{armed ? 'Press again' : label}</b></button>;
}

// Broadcast Booth, the deck: everything that runs the game, as big buttons he can hit without looking. Next, Back and the skips lock while a coach is picking a key play.
export default function BoothDeck({ s, ids, send }) {
  const spd = s.speed || 1, out = !s.play, to = (k) => { const t = getTeam(ids[k]), left = s.to?.[k] ?? 3; return <Key key={k} className="team" style={{ '--tc': t.color }} icon="⏱" label={`${t.code} timeout`} ask disabled={out || left <= 0} onPress={() => send('timeout', null, { input: { kind: 'timeout', side: k, by: 'commissioner' } })} />; };
  return (
    <nav className="bd" aria-label="Game controls">
      <Key className={`pp ${s.paused ? 'go' : ''}`} icon={s.paused ? '▶' : '⏸'} label={s.paused ? 'Resume' : 'Pause'} disabled={out} onPress={() => send(s.paused ? 'play' : 'pause')} />
      <Key icon="⏮" label="Back" disabled={s.i === 0 || s.lock} onPress={() => send('back')} />
      <Key icon={s.lock ? '🔒' : '⏭'} label={s.lock ? 'Coach is picking' : 'Next play'} disabled={s.lock || out} onPress={() => send('next')} />
      <Key icon="✋" label={s.hold ? 'Let them snap' : 'Hold the snap'} on={s.hold} disabled={out} onPress={() => send('hold', !s.hold)} />
      {[1, 2, 4].map((v) => <Key key={v} className="spd" icon={`${v}x`} label="Speed" on={spd === v} onPress={() => send('speed', v)} />)}
      <Key icon={s.sound ? '🔊' : '🔇'} label={s.sound ? 'Crowd on' : 'Crowd off'} on={!!s.sound} disabled={s.sound == null} onPress={() => send('sound', !s.sound)} />
      {to('away')}{to('home')}
      <Key icon="⏩" label="Skip the quarter" ask disabled={s.lock || out} onPress={() => send('jump', 'nextq')} />
      <Key icon="⏩" label="Skip to half" ask disabled={s.lock || out || !s.half} onPress={() => send('jump', 'half')} />
      <Key icon="🏁" label="Skip to the end" ask disabled={s.lock || out} onPress={() => send('jump', 'end')} />
      <Key icon="🎥" label={`Camera: ${s.cam?.angle === 'field' ? 'original' : 'broadcast'}`} disabled={!s.cam} onPress={() => send('angle', s.cam.angle === 'field' ? 'wide' : 'field')} />
      <Key className="spd" icon="−" label="Zoom out" disabled={!s.cam || s.cam.zoom <= -2} onPress={() => send('zoom', -1)} /><Key className="spd" icon="+" label="Zoom in" disabled={!s.cam || s.cam.zoom >= 2} onPress={() => send('zoom', 1)} />
    </nav>
  );
}
