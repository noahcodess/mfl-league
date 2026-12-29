import React from 'react';

// The pieces every commissioner-only window is built from (styles: office.css): a panel with a small heading, an on/off switch with a line that says what it does,
// and a row of choices. The look: one wall of joined panels, one amber accent, and numbers that line up.
export function OfficePanel({ title, note, area, scroll, children, tools }) {
  return (
    <section className={`ofc-panel${scroll ? ' scroll' : ''}`} style={area ? { gridArea: area } : undefined}>
      {(title || tools) && <header><h2>{title}</h2>{note && <span>{note}</span>}{tools}</header>}
      <div className="ofc-body">{children}</div>
    </section>
  );
}

export function OfficeSwitch({ on, onChange, label, help, disabled }) {
  return (
    <button type="button" role="switch" aria-checked={on} className="ofc-switch" disabled={disabled} onClick={() => onChange(!on)}>
      <span><b>{label}</b><small>{help}</small></span><i aria-hidden="true" />
    </button>
  );
}

// options: [value, label]
export function OfficeChoice({ label, value, options, onChange, disabled }) {
  return (
    <div className="ofc-choice"><b>{label}</b>
      <span role="group" aria-label={label}>{options.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} className={v === value ? 'on' : ''} disabled={disabled} onClick={() => onChange(v)}>{l}</button>)}</span>
    </div>
  );
}
