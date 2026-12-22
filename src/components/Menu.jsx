import React, { useEffect, useRef, useState } from 'react';

// Our own small dropdown. options: [{ value, label, color, note, off }]. Closes on a tap outside or Escape.
export default function Menu({ label, value, options, onPick, disabled, title }) {
  const [open, setOpen] = useState(false), box = useRef(null), now = options.find((o) => o.value === value) || options[0];
  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current?.contains(e.target))) setOpen(false); };
    document.addEventListener('pointerdown', away); document.addEventListener('keydown', away);
    return () => { document.removeEventListener('pointerdown', away); document.removeEventListener('keydown', away); };
  }, [open]);
  const dot = (o) => o.color && <i style={{ background: o.color }} />;
  return (
    <span className="menu" ref={box}>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} aria-label={`${label}: ${now.label}`} disabled={disabled} title={title} onClick={() => setOpen(!open)}>{dot(now)}{now.label}</button>
      {open && <ul role="listbox" aria-label={label}>{options.map((o) => <li key={o.value}><button type="button" role="option" aria-selected={o.value === value} className={o.value === value ? 'on' : ''} disabled={o.off} onClick={() => { setOpen(false); if (o.value !== value) onPick(o.value); }}>{dot(o)}{o.label}{o.note && <small>{o.note}</small>}</button></li>)}</ul>}
    </span>
  );
}
