import React, { useState } from 'react';
import { ATTRIBUTES } from '../lib/attributeDefs.js';
import { outOf10 } from '../lib/format.js';
import { ratingInfo } from '../lib/ratingInfo.js';

// Attribute bars, rated out of 10: the filled part is the rating now, the empty outline is how high it can grow, with that number
// next to it (only for people allowed to see his potential), and a red part is what he's lost from his best (peaks), like the stars of a
// regressed veteran. Tap one and it opens up to say what it does in a game (ratingInfo). Coaches reuse it with their own list (defs).
export default function AttributeBars({ position, ratings, ceilings, peaks, defs, title = 'Attributes', tips }) {
  const [open, setOpen] = useState(null);
  if (!ratings) return null;
  return (
    <section className="attrs">
      {title && <h3>{title}</h3>}
      <div className="attr-grid">
        {(defs || ATTRIBUTES[position] || []).map(([key, label]) => {
          const v = ratings[key] ?? 0;
          const c = ceilings?.[key], pk = peaks?.[key], lost = pk != null && pk > v ? pk - v : 0;
          const info = ratingInfo(key, position), on = open === key, flip = () => setOpen(on ? null : key);
          return (
            <div key={key} className={`attr${on ? ' open' : ''}${ceilings ? ' pots' : ''}${['speed', 'toughness'].includes(key) ? ' core' : ''}`} {...(info ? { role: 'button', tabIndex: 0, 'aria-expanded': on, onClick: flip, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } } } : {})}>
              <div className="attr-label"><span>{label}</span><b>{outOf10(v)}{lost > 0 && outOf10(pk) > outOf10(v) && <small className="attr-down">▼{outOf10(pk) - outOf10(v)}</small>}</b>{ceilings && <i>{c != null && outOf10(c) > outOf10(v) ? outOf10(c) : ''}</i>}</div>
              <div className="abar" title={tips?.[key] ? tips[key] : lost ? `${label}: ${outOf10(v)}/10 now, down from ${outOf10(pk)}/10 at his best` : c != null ? `${label}: ${outOf10(v)}/10 now, can reach ${outOf10(c)}/10` : `${label}: ${outOf10(v)}/10`}>
                {c != null && c > Math.max(v, pk ?? 0) && <span className="abar-ceil" style={{ width: `${c}%` }} />}
                <span className="abar-fill" style={{ width: `${v}%` }} />
                {lost > 0 && <span className="abar-lost" style={{ left: `${v}%`, width: `${lost}%` }} />}
              </div>
              {on && <p className="attr-info">{info}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
