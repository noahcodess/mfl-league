import React, { useEffect, useState } from 'react';
import KeyPlayOverlay, { PixelKey, useLeft } from './KeyPlayOverlay.jsx';
import { useMyKeyPlay } from '../data/keyPlayCalls.js';
import { downLine, momentText } from '../lib/keyPlays.js';
import { links } from '../lib/router.js';

// The slim bar at the top of any page when a key play is waiting: the key flies in, the moment, the play clock, and two choices.
function Banner({ k, onPick, onOff }) {
  const left = useLeft(k.ends), [sure, setSure] = useState(false);
  useEffect(() => { const old = document.title; let flip = false; const t = setInterval(() => { flip = !flip; document.title = flip ? '🔑 KEY PLAY!' : old; }, 900); return () => { clearInterval(t); document.title = old; }; }, []);
  return (
    <div className={`kpb${left <= 5 ? ' low' : ''}`} role="alert">
      <PixelKey className="kpb-key" />
      <p><b>You have a key play right now</b><span>{downLine(k.moment)} · {momentText(k.moment).split(' · ').slice(1).join(' · ')}</span></p>
      <span className="kpb-clock" aria-label={`${left} seconds left`}>{left}</span>
      <button className="btn" onClick={onPick}>Pick the play</button>
      <button className="kpb-off" onClick={() => (sure ? onOff() : setSure(true))}>{sure ? 'Sure? Tap again' : 'No key plays this game'}</button>
      <i style={{ '--k': left / 24 }} />
    </div>
  );
}

// Watches for a coach's key plays on every page of the site. Anywhere but his coaching room it's the bar; picking takes him to
// the room with the plays open. In the room the key flies in and the plays open by themselves. onState: tells the room how it stands.
export default function KeyPlayWatch({ team, route, onState }) {
  const kp = useMyKeyPlay(!!team), k = kp.key, inRoom = route.page === 'coaching', [open, setOpen] = useState(null);   // open: the key play he opened from the bar
  const id = k ? `${kp.game}-${k.n}` : null;
  useEffect(() => { onState?.({ live: kp.live, game: kp.game, off: kp.off, misses: kp.misses, opt: kp.opt }); }, [kp.live, kp.game, kp.off, kp.misses]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!k || !team) return null;
  const off = () => kp.opt(true).catch(() => null);
  if (!inRoom && open !== id) return k.ends < Date.now() ? null : <Banner key={id} k={k} onPick={() => { setOpen(id); window.location.hash = links.coaching(kp.game); }} onOff={off} />;
  return <KeyPlayOverlay key={id} moment={k.moment} keys={k.options} team={team} ends={k.ends} quick={open === id} onPick={(o) => kp.pick(o ? o.key : 'bot').then(() => { if (o) onState?.({ last: { name: o.name, moment: momentText(k.moment) } }); })} onOff={off} onClose={kp.clear} />;
}
