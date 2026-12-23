import React from 'react';

// A checkbox with its label, in the site's style: a rounded square that fills in, the whole line is tappable.
export default function CheckLine({ checked, disabled, onChange, children }) {
  return (
    <label className={`ckl${disabled ? ' off' : ''}`}>
      <input type="checkbox" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} /><i aria-hidden="true" /><span>{children}</span>
    </label>
  );
}
