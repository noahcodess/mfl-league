// Our dropdown: our own button on the page, and the device's normal menu when you press it (so it can never get stuck under something or cut off).
// options: [{ value, label, color, note, off }].
import React from 'react';

export default function Menu({ label, value, options, onPick, disabled, title }) {
  const now = options.find((o) => o.value === value) || options[0];
  return (
    <span className={`menu${disabled ? ' off' : ''}`} title={title}>
      <span className="menu-face" aria-hidden="true">{now.color && <i style={{ background: now.color }} />}<b>{now.label}</b></span>
      <select aria-label={label} value={String(now.value)} disabled={disabled} onClick={(e) => e.stopPropagation()} onChange={(e) => onPick(options.find((o) => String(o.value) === e.target.value).value)}>
        {options.map((o) => <option key={o.value} value={String(o.value)} disabled={o.off}>{o.label}{o.note ? ` (${o.note})` : ''}</option>)}
      </select>
    </span>
  );
}
