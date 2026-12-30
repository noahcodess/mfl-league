// The loading screen: everything behind it blurs while the MFL football goes from its top half to its bottom half and back (ballLoader). When the screen is ready its pixels
// fly off and the blur clears. Football alone is the small one, for a part of a screen or a pop-up.
import React, { useEffect, useRef } from 'react';
import { drawLoader } from '../lib/ballLoader.js';
import { useScreenLoading } from '../data/loading.js';

export function Football({ gone = false, small = false }) {
  const ref = useRef(null), end = useRef(null), cell = small ? 1 : 3;
  if (gone && !end.current) end.current = performance.now(); else if (!gone) end.current = null;
  useEffect(() => {
    const ctx = ref.current.getContext('2d'); let raf;
    const frame = (now) => { const e = end.current; drawLoader(ctx, (e || now) / 1000, e ? (now - e) / 1000 : null, cell); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame); return () => cancelAnimationFrame(raf);
  }, [cell]);
  return <canvas ref={ref} className={`ld-ball${small ? ' small' : ''}`} width={(small ? 80 : 270) * cell} height={(small ? 100 : 230) * cell} aria-hidden="true" />;
}

export const Loading = ({ what = 'Loading' }) => <div className="ld-part" role="status"><Football small /><span className="sr-only">{what}</span></div>;

export default function LoadingScreen({ screen, boot }) {
  const state = useScreenLoading(screen, boot), first = useRef(true);   // first: it covers the page from the very start, so it never fades in
  if (state === 'off') { first.current = false; return null; }
  return <div className={`ld ${state}${boot ? ' boot' : ''}${first.current ? ' first' : ''}`} role="status" aria-label="Loading"><Football gone={state === 'out'} /></div>;
}
