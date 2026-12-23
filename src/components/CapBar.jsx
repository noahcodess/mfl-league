import React from 'react';
import { money } from '../lib/format.js';

// Salary cap ring: a red circle that fills as the cap fills (almost closed = almost capped out). Cap hit = contract total spread evenly over its years.
// deal: a yearly salary being offered. It shows as the gold part of the ring, with what's left after it. note: one small line instead of the default (false: no line).
export default function CapBar({ used, limit, small, deal = 0, note }) {
  const share = (n) => (limit ? Math.max(0, Math.min(1, n / limit)) : 0), all = used + deal, over = all > limit, pct = limit ? (all / limit) * 100 : 0;
  const r = 42, len = 2 * Math.PI * r, left = limit - all;
  return (
    <div className={`cap-ring${small ? ' small' : ''}${over ? ' over' : pct > 90 ? ' hot' : ''}${deal ? ' with-deal' : ''}`} title={`${money(all)} of ${money(limit)}`}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <circle className="cap-ring-track" cx="50" cy="50" r={r} />
        {deal > 0 && <circle className="cap-ring-deal" cx="50" cy="50" r={r} style={{ strokeDasharray: len, strokeDashoffset: len * (1 - share(all)) }} />}
        <circle className="cap-ring-fill" cx="50" cy="50" r={r} style={{ strokeDasharray: len, strokeDashoffset: len * (1 - share(used)), '--len': len }} />
      </svg>
      <div className="cap-ring-mid"><b>{Math.round(Math.min(999, pct))}%</b><small>cap</small></div>
      <div className="cap-ring-side">
        <span>{deal ? 'Cap room after' : 'Cap room'}</span>
        <strong className={over ? 'warn' : ''}>{left < 0 ? `-${money(-left)}` : money(left)}</strong>
        {note !== false && <em>{note || deal ? note || `${money(limit - used)} now` : `${money(used)} of ${money(limit)} used`}</em>}
      </div>
    </div>
  );
}
