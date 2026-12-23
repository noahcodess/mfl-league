import React from 'react';
import { SIGN_LINE } from '../lib/bidFeel.js';

// How interested a player is in an offer, 0-100, as a thin bar (the bidding board). The tick at 80 is where he signs.
export { SIGN_LINE };

export default function InterestMeter({ value, mine }) {
  const v = Math.max(0, Math.min(100, value ?? 0)), tone = v >= SIGN_LINE ? 'hot' : v >= SIGN_LINE * 0.7 ? 'warm' : 'cold';
  return (
    <span className={`meter ${tone}${mine ? ' mine' : ''}`} title={`${v}% interested${v >= SIGN_LINE ? ' (he would sign this)' : ''}`}>
      <span className="meter-fill" style={{ width: `${v}%` }} />
      <span className="meter-line" style={{ left: `${SIGN_LINE}%` }} />
    </span>
  );
}
