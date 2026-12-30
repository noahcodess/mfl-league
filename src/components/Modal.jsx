import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Pop-up shell: drawn straight onto the page body so it always opens in the middle of the screen,
// never trapped inside an animated section. Closes on Escape or a click outside; the page behind stops scrolling, and closing it puts you back where you were.
export default function Modal({ onClose, className = '', style, labelledBy, children }) {
  const brand = document.querySelector('.app')?.style.getPropertyValue('--brand');   // it's drawn outside the site's own box, so it brings the coach's color along
  const back = useRef(null), close = useRef(onClose), down = useRef(false); close.current = onClose;
  useEffect(() => {
    const top = () => { const all = document.querySelectorAll('.modal-back'); return all[all.length - 1] === back.current; };
    const onKey = (e) => e.key === 'Escape' && top() && close.current?.();
    window.addEventListener('keydown', onKey);
    const before = document.body.style.overflow, was = document.activeElement;
    document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', onKey); document.body.style.overflow = before; was?.focus?.({ preventScroll: true }); };
  }, []);
  return createPortal(
    <div className="modal-back" ref={back} onPointerDown={(e) => { down.current = e.target === e.currentTarget; }} onClick={(e) => { if (down.current && e.target === e.currentTarget) onClose?.(); }}>
      <div className={`modal ${className}`} style={{ ...(brand && { '--brand': brand }), ...style }} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>{children}</div>
    </div>,
    document.body,
  );
}
