import React from 'react';

// Pick one of a few views on a screen. options: [[key, label, count?]].
export default function Switch({ options, value, onChange, label }) {
  return (
    <div className="swt" role="tablist" aria-label={label}>
      {options.map(([key, text, n]) => <button key={key} type="button" role="tab" aria-selected={value === key} className={value === key ? 'on' : ''} onClick={() => onChange(key)}>{text}{n != null && <small>{n}</small>}</button>)}
    </div>
  );
}
