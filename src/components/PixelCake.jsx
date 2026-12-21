import React, { useEffect, useRef } from 'react';
import { CAKE_W, CAKE_H, drawCake } from '../lib/cakeDraw.js';

const ALL = [1, 1, 1, 1, 1];
// The birthday cake (cakeDraw), alive: its candles flicker. lit: which of the 5 candles burn. out: they were just blown out (smoke).
export default function PixelCake({ lit = ALL, out = false, className = '', style, innerRef }) {
  const own = useRef(null), ref = innerRef || own, now = useRef({}), key = lit.join('');
  now.current = { lit, out, at: out ? now.current.at ?? performance.now() : null };
  useEffect(() => {
    const ctx = ref.current?.getContext('2d'); if (!ctx) return undefined;
    const draw = () => { const n = now.current; drawCake(ctx, performance.now() / 1000, n.lit, n.at == null ? null : (performance.now() - n.at) / 1000); };
    draw(); const id = setInterval(draw, 90); return () => clearInterval(id);
  }, [key, out]); // eslint-disable-line react-hooks/exhaustive-deps
  return <canvas ref={ref} width={CAKE_W} height={CAKE_H} className={`cake-px ${className}`} style={style} aria-hidden="true" />;
}
