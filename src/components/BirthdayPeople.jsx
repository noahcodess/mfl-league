import React, { useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import { getTeam } from '../data/teams.js';

const STEP = 12;

// Birthday & Farewell's lists: tabs across the top, then one list of players at a time, 12 to start with. Tap one for his card.
// tabs: [{ key, label, note, list, line(player), empty }]. wide: two columns when there's room.
export default function BirthdayPeople({ tabs, onOpen, wide = false }) {
  const [tab, setTab] = useState(null), [n, setN] = useState(STEP), on = tabs.find((t) => t.key === tab) || tabs[0];
  const pick = (k) => { setTab(k); setN(STEP); };
  return (
    <section className="bfw-sec">
      {tabs.length > 1 && <div className="bfw-tabs" role="tablist">{tabs.map((t) => <button key={t.key} role="tab" aria-selected={t === on} className={t === on ? 'on' : ''} onClick={() => pick(t.key)}>{t.label}<small>{t.list.length}</small></button>)}</div>}
      {on.note && <p className="bfw-note">{on.note}</p>}
      {!on.list.length ? <p className="bfw-none">{on.empty}</p> : (
        <ul className={`bfw-list${wide ? ' wide' : ''}`} key={on.key}>{on.list.slice(0, n).map((p, i) => {
          const t = getTeam(p.lastTeamId || p.teamId);
          return <li key={p.id} style={{ '--i': i % STEP }}><button onClick={() => onOpen(p)}><span className="bfw-face" style={{ '--tc': t?.color || '#6b4a66' }}><Headshot player={p} team={t} size={64} /></span><span className="bfw-who"><b>{p.name}</b><small>{on.line(p)}</small></span>{t ? <TeamBadge team={t} size="sm" /> : <i />}<StarRating value={p.stars} peak={p.peakStars} /></button></li>;
        })}</ul>
      )}
      {on.list.length > n && <button className="bfw-more" onClick={() => setN(n + STEP * 3)}>Show more <small>{on.list.length - n} left</small></button>}
    </section>
  );
}
