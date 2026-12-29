// League → News: everything that happened, newest first and grouped by day. Pick one kind of story, or see it all.
import React, { useState } from 'react';
import NewsRow from './NewsRow.jsx';
import { NEWS_TYPES } from '../data/leagueTimeline.js';

const day = (iso) => { const d = new Date(iso), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(iso).setHours(0, 0, 0, 0)) / 864e5); return n === 0 ? 'Today' : n === 1 ? 'Yesterday' : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' }); };

export default function LeagueNews({ stories }) {
  const [type, setType] = useState('all'), [max, setMax] = useState(30);
  if (!stories) return <p className="mt-none">Loading the news...</p>;
  const list = stories.filter((s) => type === 'all' || s.type === type), days = [];
  list.slice(0, max).forEach((s) => { const d = day(s.at); if (days.at(-1)?.d !== d) days.push({ d, items: [] }); days.at(-1).items.push(s); });
  return (
    <section className="mt-sec">
      <header><h2>📰 News</h2></header>
      <div className="swt">{[['all', '', 'Everything'], ...NEWS_TYPES].map(([k, icon, name]) => <button key={k} className={k === type ? 'on' : ''} disabled={k !== 'all' && !stories.some((s) => s.type === k)} onClick={() => { setType(k); setMax(30); }}>{icon && <i>{icon}</i>}{name}</button>)}</div>
      {!list.length && <p className="mt-none">Nothing here yet. Every trade, signing and big moment lands here.</p>}
      {days.map(({ d, items }) => <div key={d} className="nws-day"><h3>{d}</h3><ul className="nwss">{items.map((s) => <NewsRow key={s.id} s={s} />)}</ul></div>)}
      {list.length > max && <button className="show-more" onClick={() => setMax(max + 40)}>Show more</button>}
    </section>
  );
}
