import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

// Right after Play is pressed, before the broadcast starts: watch it full screen or in the window? Same joined black bar as every notice.
// onPick(true) = full screen. It has to come from a click, so the browser allows it.
export default function FullScreenAsk({ line, onPick }) {
  const yes = useRef(null);
  useEffect(() => { yes.current?.focus(); const k = (e) => e.key === 'Escape' && onPick(false); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return createPortal(
    <div className="fsask" role="dialog" aria-modal="true" aria-label="Watch full screen?">
      <div className="tn">
        <p className="tn-say"><b>Watch full screen?</b><span>{line}</span></p>
        <button type="button" onClick={() => onPick(false)}>Keep it in the window</button>
        <button type="button" className="tn-do" ref={yes} onClick={() => onPick(true)}>Go full screen</button>
      </div>
    </div>,
    document.body,
  );
}
