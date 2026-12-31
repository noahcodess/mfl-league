// The bell in the top bar. It swings when new mail comes in, when you point at it, and now and then while something is unread.
import React, { useEffect, useRef, useState } from 'react';
import PixelArt from './PixelArt.jsx';
import { bell, SWING } from '../lib/pixelMail.js';
import { links } from '../lib/router.js';

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export default function InboxBell({ unread, on }) {
  const [step, setStep] = useState(-1), was = useRef(unread), ring = () => { if (!still()) setStep((s) => (s < 0 ? 0 : s)); };
  useEffect(() => { if (step < 0) return undefined; const t = setTimeout(() => setStep(step + 1 >= SWING.length ? -1 : step + 1), 42); return () => clearTimeout(t); }, [step]);
  useEffect(() => { if (unread > was.current) ring(); was.current = unread; if (!unread) return undefined; const t = setInterval(ring, 12000); return () => clearInterval(t); }, [unread]);
  return (
    <a className={`hd-bell${on ? ' on' : ''}`} href={links.inbox} title="Inbox" aria-label={unread ? `Inbox, ${unread} new` : 'Inbox'} onMouseEnter={ring} onFocus={ring}>
      <PixelArt art={bell(step < 0 ? 0 : SWING[step])} size={2} />{unread > 0 && <em>{unread > 9 ? '9+' : unread}</em>}
    </a>
  );
}
