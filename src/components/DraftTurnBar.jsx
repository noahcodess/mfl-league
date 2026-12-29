import React, { useEffect, useRef, useState } from 'react';
import { clockText } from '../lib/draftClock.js';

// While the coach is on the clock: once his header scrolls away, his time sticks to the top so he always sees it while he reads his board.
export default function DraftTurnBar({ left, full, slot, watching }) {
  const mark = useRef(null), [away, setAway] = useState(false);
  useEffect(() => { const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting && e.boundingClientRect.top < 100), { rootMargin: '-64px 0px 0px' }); io.observe(mark.current); return () => io.disconnect(); }, []);
  return (
    <>
      <i ref={mark} className="dturn-mark" />
      {away && (
        <div className={`dturn${left <= 30 ? ' hot' : ''}`} role="timer" style={{ '--k': Math.max(0, Math.min(1, left / (full || 1))) }}>
          <b>{clockText(left)}</b><span><b>You're on the clock</b><small>Pick {slot.pick_no}. Tap Draft next to the player you want{watching ? `. ${watching} from your watch list ${watching === 1 ? 'is' : 'are'} still there` : ''}</small></span><i />
        </div>
      )}
    </>
  );
}
