// One rule on the League rules screen: what it is on the left, and minus / type it / plus (or a few choices) on the right. A rule that isn't on its normal value says so and can go back.
import React, { useState } from 'react';
import { ruleError, ruleText, saved, shown, UNITS } from '../lib/leagueRules.js';

export default function RuleRow({ rule: r, value, was, disabled, onChange }) {
  const [text, setText] = useState(null), err = ruleError(r, value), step = (d) => { setText(null); onChange(Math.min(r.hi, Math.max(r.lo, +(value + d * r.step).toFixed(4)))); };
  return (
    <li className={`${value !== was ? 'new' : ''}${err ? ' bad' : ''}`}>
      <div><b>{r.name}</b><p>{r.help}</p></div>
      {r.opts ? (
        <span className="rr-opts" role="group" aria-label={r.name}>{r.opts.map(([v, l]) => <button key={v} type="button" aria-pressed={v === value} className={v === value ? 'on' : ''} disabled={disabled} onClick={() => onChange(v)}>{l}</button>)}</span>
      ) : (
        <span className="rr-num"><button type="button" aria-label={`Lower ${r.name}`} disabled={disabled || value <= r.lo} onClick={() => step(-1)}>−</button>
          <label>{r.kind === 'cash' && '$'}{['week', 'season'].includes(r.kind) && <i>{r.kind === 'week' ? 'Week' : 'Season'}</i>}<input inputMode="decimal" aria-label={r.name} disabled={disabled} value={text ?? (Number.isFinite(value) ? shown(r, value) : '')}
            onChange={(e) => { const t = e.target.value.replace(/[^\d.]/g, ''); setText(t); onChange(t === '' ? NaN : saved(r, Number(t))); }} onBlur={() => setText(null)} />{!['week', 'season'].includes(r.kind) && <i>{UNITS[r.kind] || r.kind}</i>}</label>
          <button type="button" aria-label={`Raise ${r.name}`} disabled={disabled || value >= r.hi} onClick={() => step(1)}>+</button></span>
      )}
      <small>{err ? <em>{err}</em> : value !== r.normal ? <button type="button" disabled={disabled} onClick={() => { setText(null); onChange(r.normal); }}>Back to normal{r.opts ? '' : ` (${ruleText(r, r.normal)})`}</button> : null}</small>
    </li>
  );
}
