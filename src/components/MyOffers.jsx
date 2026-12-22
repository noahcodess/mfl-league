import React from 'react';
import Headshot from './Headshot.jsx';
import { store } from '../data/store.js';
import { money, plural } from '../lib/format.js';

// Free agency: this coach's offers this offseason (out now, he picked you, went elsewhere). Nothing at all until he makes one.
const STATUS = { open: 'Waiting', won: 'He picked you', lost: 'Signed elsewhere', expired: 'Expired' };

export default function MyOffers({ offers, jersey, onOpen }) {
  const mine = offers.filter((o) => o.season === store.league.meta.currentSeason && STATUS[o.status]), who = (id) => store.league.players.find((p) => p.id === id);
  if (!mine.length) return null;
  return (
    <section className="mt-sec">
      <header><h2>Your offers</h2></header>
      <ul className="mt-list">{mine.map((o) => {
        const p = who(o.player_id);
        return <li key={o.id}><button type="button" onClick={() => onOpen(o.player_id)}>{p ? <Headshot player={p} team={jersey} size={64} /> : <i />}<span><b>{p?.name || 'Unknown player'}</b><small>{plural(o.years, 'year')}, {money(o.per_year)} a year, {o.role}</small></span><em className={{ won: 'good', lost: 'bad' }[o.status] || ''}>{STATUS[o.status]}</em></button></li>;
      })}</ul>
    </section>
  );
}
