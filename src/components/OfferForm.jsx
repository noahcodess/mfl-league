import React from 'react';
import CapBar from './CapBar.jsx';
import Switch from './Switch.jsx';
import { capLimit } from '../data/teams.js';
import { money } from '../lib/format.js';

// The contract offer controls shared by re-signing and free agency: years, role, salary (slide it or step it), what it does to the cap ring, and send.
const STEP = 5000;
export const snapMoney = (n) => Math.max(10000, Math.round(n / STEP) * STEP);

export default function OfferForm({ quote, years, setYears, perYear, setPerYear, role, setRole, canSend, busy, onSend, sendLabel = 'Send offer', busyLabel = 'Sending...', askLabel = 'His ask', children }) {
  const room = quote.cap_room, max = Math.floor(1000000 / years / STEP) * STEP, set = (n) => setPerYear(Math.min(max, snapMoney(n)));   // no deal is worth more than $1M in total
  const top = Math.min(max, snapMoney(Math.max(quote.ask, quote.market, perYear) * 1.5)), over = room != null && perYear > room, limit = capLimit();
  return (
    <div className="of">
      <div className="of-row">
        <Switch label="Years" value={years} onChange={(y) => y <= quote.max_years && (setYears(y), setPerYear(Math.min(perYear, Math.floor(1000000 / y / STEP) * STEP)))} options={[1, 2, 3].filter((y) => y <= quote.max_years).map((y) => [y, `${y} year${y > 1 ? 's' : ''}`])} />
        <Switch label="Role" value={role} onChange={setRole} options={[['starter', 'Starter'], ['backup', 'Backup']]} />
      </div>
      <div className="of-money">
        <button type="button" onClick={() => set(perYear - STEP)} aria-label="Less">−</button>
        <span><b>{money(perYear)}</b><small>a year</small></span>
        <button type="button" onClick={() => set(perYear + STEP)} disabled={perYear + STEP > max} aria-label="More">+</button>
      </div>
      <input type="range" min={10000} max={top} step={STEP} value={Math.min(perYear, top)} style={{ '--v': `${((Math.min(perYear, top) - 10000) / Math.max(1, top - 10000)) * 100}%` }} onChange={(e) => set(Number(e.target.value))} aria-label="Salary a year" />
      <div className="of-marks"><button type="button" onClick={() => set(quote.market)}>Fair price <b>{money(quote.market)}</b></button><button type="button" onClick={() => set(quote.ask)}>{askLabel} <b>{money(quote.ask)}</b></button></div>
      {children}
      {room != null && (
        <div className="of-cap">
          <CapBar used={limit - room} limit={limit} deal={perYear} />
          <p>{money(perYear * years)} in total{quote.rookies > 0 && <><br />Your draft picks will need about {money(quote.rookies)}</>}</p>
        </div>
      )}
      <button type="button" className="sn-send" disabled={!canSend || over || perYear > max} onClick={onSend}>{busy ? busyLabel : over ? 'Not enough cap room' : sendLabel}</button>
    </div>
  );
}
