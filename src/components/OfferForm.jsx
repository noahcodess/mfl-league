import React from 'react';
import CapBar from './CapBar.jsx';
import Switch from './Switch.jsx';
import { capLimit } from '../data/teams.js';
import { money } from '../lib/format.js';

// The contract offer controls shared by re-signing and free agency: years, salary (slide it or step it), the offer meter (children), what it does to the cap ring, and send. beat: what it takes to be his favorite bid right now (free agency).
const STEP = 5000;
export const snapMoney = (n) => Math.max(10000, Math.round(n / STEP) * STEP);

export default function OfferForm({ quote, beat, years, setYears, perYear, setPerYear, canSend, busy, onSend, sendLabel = 'Send offer', busyLabel = 'Sending...', children }) {
  const room = quote.cap_room, max = 1000000, set = (n) => setPerYear(Math.min(max, snapMoney(n)));   // nobody is paid more than $1M a year
  const top = Math.min(max, snapMoney(Math.max(quote.ask, quote.market, perYear, beat || 0) * 1.4)), over = room != null && perYear > room, limit = capLimit(), at = Math.min(perYear, top);
  return (
    <div className="of">
      <div className="of-row">
        <Switch label="Years" value={years} onChange={(y) => setYears(y)} options={[1, 2, 3].filter((y) => y <= quote.max_years).map((y) => [y, `${y} year${y > 1 ? 's' : ''}`])} />
        <div className="of-money">
          <button type="button" onClick={() => set(perYear - STEP)} aria-label="Less">−</button>
          <span><b>{money(perYear)}</b><small>a year</small></span>
          <button type="button" onClick={() => set(perYear + STEP)} disabled={perYear + STEP > max} aria-label="More">+</button>
        </div>
      </div>
      <input type="range" min={10000} max={top} step={STEP} value={at} style={{ '--v': `${((at - 10000) / Math.max(1, top - 10000)) * 100}%` }} onChange={(e) => set(Number(e.target.value))} aria-label="Salary a year" />
      <div className="of-marks"><button type="button" onClick={() => set(quote.ask)}>He wants <b>{money(quote.ask)}</b></button>{beat > 0 && beat <= max && <button type="button" className="up" onClick={() => set(beat)}>To take the lead <b>{money(beat)}</b></button>}</div>
      {perYear >= max && <p className="sn-note">That's the most anybody can be paid: {money(max)} a year.</p>}
      {children}
      <div className="of-end">
        {room != null && <CapBar used={limit - room} limit={limit} deal={perYear} note={room - perYear < (quote.rookies || 0) ? `Draft picks need ${money(quote.rookies)}` : false} />}
        <button type="button" className="sn-send" disabled={!canSend || over || perYear > max} onClick={onSend}>{busy ? busyLabel : over ? 'No cap room' : sendLabel}</button>
      </div>
    </div>
  );
}
