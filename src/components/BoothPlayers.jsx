import React, { useMemo, useState } from 'react';
import { getTeam } from '../data/teams.js';
import { cardKindFor } from '../lib/boothLink.js';
import { cardLines } from '../lib/broadcastGfx.js';

const top = (rows, key) => rows.filter((r) => (r.s[key] || 0) > 0).sort((a, b) => (b.s[key] || 0) - (a.s[key] || 0))[0];
const LEAD = [['att', (s) => `${s.cmp || 0}/${s.att}, ${s.pyds || 0} yds${s.ptd ? `, ${s.ptd} TD` : ''}${s.int ? `, ${s.int} INT` : ''}`], ['ryds', (s) => `${s.car || 0} car, ${s.ryds} yds${s.rtd ? `, ${s.rtd} TD` : ''}`], ['recyds', (s) => `${s.rec || 0} rec, ${s.recyds} yds${s.rectd ? `, ${s.rectd} TD` : ''}`], ['tkl', (s) => `${s.tkl} tkl${s.sacks ? `, ${s.sacks} sk` : ''}${s.dint ? `, ${s.dint} INT` : ''}`]];

// Broadcast Booth → Players: each team's leaders so far, and a search. Tap anybody to see his day and put his stat card on the broadcast (about 7 seconds).
export default function BoothPlayers({ roster, stats, ids, send }) {
  const [q, setQ] = useState(''), [pick, setPick] = useState(null), rows = useMemo(() => roster.map((p) => ({ ...p, s: stats[p.id] || {} })), [roster, stats]);
  const found = q.trim().length < 2 ? [] : rows.filter((p) => `${p.name} ${p.pos} ${p.number}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 6), me = pick && rows.find((r) => r.id === pick), mt = me && getTeam(ids[me.side]);
  const choose = (id) => { setPick(id); setQ(''); };
  return (
    <div className="bp">
      <input className="ofc-search" placeholder="Find a player" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a player" />
      {found.length > 0 && <ul className="bp-found">{found.map((p) => <li key={p.id}><button type="button" onClick={() => choose(p.id)}><img src={getTeam(ids[p.side])?.logo} alt="" /><b>{p.name}</b><small>#{p.number ?? '-'} {p.pos}</small></button></li>)}</ul>}
      {me && !found.length && <div className="bp-me" style={{ '--tc': mt.color }}><img src={mt.logo} alt="" /><p><b>{me.name}</b><small>{cardLines(cardKindFor(me.pos, me.s), me.s).join(', ')}</small></p><button type="button" onClick={() => send('card', me.id, { secs: 7 })}>Put his card up</button></div>}
      {!found.length && ['away', 'home'].map((side) => {
        const mine = rows.filter((r) => r.side === side), t = getTeam(ids[side]), list = LEAD.map(([k, say]) => { const r = top(mine, k); return r && [r, say(r.s), k]; }).filter(Boolean);
        return <section key={side} className="bp-team"><h3><img src={t.logo} alt="" />{t.code}</h3>{list.length ? <ul>{list.map(([r, text, k]) => <li key={k}><button type="button" className={pick === r.id ? 'on' : ''} onClick={() => choose(r.id)}><b>{r.name}</b><small>{text}</small></button></li>)}</ul> : <p>No stats yet.</p>}</section>;
      })}
    </div>
  );
}
