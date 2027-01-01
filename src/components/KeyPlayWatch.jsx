import React, { useEffect, useState } from 'react';
import KeyPlayOverlay, { PixelKey, useLeft } from './KeyPlayOverlay.jsx';
import { useMyKeyPlay } from '../data/keyPlayCalls.js';
import { downLine, momentText } from '../lib/keyPlays.js';
import { links } from '../lib/router.js';
import { DEMO } from '../data/demo.js';

const WISH = 'mfl-no-key-plays', readWish = () => { try { return localStorage.getItem(WISH); } catch { return null; } };

// The notice at the top of any page when a key play is waiting: what it is, the play clock, and the button that opens it.
function Notice({ k, onPick }) {
  const left = useLeft(k.ends, k.moment.defense ? 25 : undefined);
  useEffect(() => { const old = document.title; let flip = true; document.title = '🔑 KEY PLAY!'; const t = setInterval(() => { flip = !flip; document.title = flip ? '🔑 KEY PLAY!' : old; }, 900); return () => { clearInterval(t); document.title = old; }; }, []);
  return (
    <div className="tn kpn" role="alert">
      <p className="tn-say"><PixelKey className="tn-key" /><b>{k.moment.defense ? 'Defensive key play' : 'Key play'}</b><span>{downLine(k.moment)}</span></p>
      <b className={`tn-num${left <= 5 ? ' low' : ''}`} aria-label={`${left} seconds left`}>{left}</b>
      <button type="button" className="tn-do" onClick={onPick}>{k.moment.defense ? 'Pick the defense' : 'Pick the play'}</button>
    </div>
  );
}

// Watches for a coach's key plays on every page of the site. Anywhere but his coaching room it's the notice; picking takes him to
// the room with the plays open (or opens them right there, when this window is running the broadcast). In the room the key flies in and the plays open by themselves. onState: tells the room how it stands.
export default function KeyPlayWatch({ team, route, onState }) {
  const kp = useMyKeyPlay(!!team), k = kp.key, inRoom = route.page === 'coaching', [open, setOpen] = useState(null);   // open: the key play he opened from the notice
  const id = k ? `${kp.game}-${k.n}${k.moment.defense ? 'd' : ''}` : null, [wish, setWish] = useState(readWish);   // wish: the game he turned them off for before it started. It's sent the moment that game is on
  const want = (gameId) => { setWish(gameId); try { if (gameId) localStorage.setItem(WISH, gameId); else localStorage.removeItem(WISH); } catch { /* private mode: it lasts until he leaves the page */ } };
  useEffect(() => { if (kp.live && wish && wish === String(kp.game)) { want(null); if (!kp.off) kp.opt(true).catch(() => null); } }, [wish, kp.live, kp.game]); // eslint-disable-line react-hooks/exhaustive-deps
  const setOff = (on, gameId) => (DEMO || (kp.live && String(kp.game) === String(gameId)) ? kp.opt(on).catch(() => null) : want(on ? String(gameId) : null));
  useEffect(() => { onState?.({ live: kp.live, game: kp.game, off: kp.off, wish, misses: kp.misses, up: !!k, setOff }); }, [kp.live, kp.game, kp.off, kp.misses, wish, !!k]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!k || !team) return null;
  if (!inRoom && open !== id) return k.ends < Date.now() ? null : <Notice key={id} k={k} onPick={() => { setOpen(id); if (!document.body.dataset.air) window.location.hash = links.coaching(kp.game); }} />;
  return <KeyPlayOverlay key={id} moment={k.moment} keys={k.options} team={team} ends={k.ends} quick={open === id} onPick={(o) => kp.pick(o ? o.key : 'bot').then(() => { if (o) onState?.({ last: { name: o.name, moment: momentText(k.moment) } }); })} onClose={kp.clear} />;
}
