// The loading screen: everything behind it blurs while the lines of the MFL football glide from its top half to its bottom half and back (ballLoader). When the screen is ready its
// pixels fly off and the blur clears. Football alone is the small one, for a part of a screen or a pop-up.
import React, { useEffect, useRef } from 'react';
import { drawLoader } from '../lib/ballLoader.js';
import { useScreenLoading } from '../data/loading.js';

export function Football({ gone = false, small = false }) {
  const ref = useRef(null), end = useRef(null), t0 = useRef(0), px = Math.min(2, Math.ceil(window.devicePixelRatio || 1)), cell = (small ? 1 : 3) * px;   // sharp on a phone's screen too
  if (gone && !end.current) end.current = performance.now(); else if (!gone) end.current = null;
  useEffect(() => {
    const ctx = ref.current.getContext('2d'); let raf; t0.current ||= performance.now();
    const frame = () => { const now = performance.now(), e = end.current; drawLoader(ctx, Math.max(0, (e || now) - t0.current) / 1000, e ? (now - e) / 1000 : null, cell); raf = requestAnimationFrame(frame); };
    frame(); return () => cancelAnimationFrame(raf);
  }, [cell]);
  return <canvas ref={ref} className={`ld-ball${small ? ' small' : ''}`} width={(small ? 80 : 270) * cell} height={(small ? 100 : 230) * cell} aria-hidden="true" />;
}

export const Loading = ({ what = 'Loading' }) => <div className="ld-part" role="status"><Football small /><span className="sr-only">{what}</span></div>;

export default function LoadingScreen({ screen, boot }) {
  const state = useScreenLoading(screen, boot);
  if (state === 'off') return null;
  if (state === 'hold') return <i className="ld-hold" hidden />;   // the page behind it stays out of sight (loading.css)
  return <div className={`ld ${state}${boot ? ' boot' : ''}`} role="status" aria-label="Loading"><Football gone={state === 'out'} /></div>;
}
