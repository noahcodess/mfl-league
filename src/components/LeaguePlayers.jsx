// League → Players: who's available right now (the trade block and players who asked out), then every player in the league, best first, to search and filter.
import React, { useMemo, useState } from 'react';
import Headshot from './Headshot.jsx';
import PlayerTable from './PlayerTable.jsx';
import PosFilter from './PosFilter.jsx';
import StarRating from './StarRating.jsx';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { openPlayerCard } from '../lib/playerCard.js';

const HOW = { block: ['📋', 'On the block'], wants_out: ['📣', 'Wants out'], holdout: ['🛑', 'Holding out'] };

function Available({ list }) {
  return (
    <section className="mt-sec">
      <header><h2>🔁 Available now</h2><p>{list.length ? 'Teams would listen on these players' : ''}</p></header>
      {!list.length ? <p className="mt-none">Nobody is on the trade block, and nobody has asked out.</p> : (
        <ul className="avail">{list.map(({ p, how }) => { const t = getTeam(p.teamId); return <li key={p.id} className={how} style={{ '--c': t?.color }}><button onClick={() => openPlayerCard(p)}><Headshot player={p} team={t} size={64} /><span><small>{HOW[how][0]} {HOW[how][1]}</small><b>{p.name}</b><span>{p.position}, {t?.name}</span><StarRating value={p.stars} elite={p.elite} peak={p.peakStars} /></span></button></li>; })}</ul>
      )}
    </section>
  );
}

export default function LeaguePlayers({ news }) {
  const [q, setQ] = useState(''), [pos, setPos] = useState('ALL'), everyone = useMemo(() => getAllPlayers().filter((p) => p.teamId || p.status === 'free_agent'), []);
  if (!news) return <p className="mt-none">Loading the players...</p>;
  const teamName = (p) => getTeam(p.teamId)?.name || 'Free agent', find = q.trim().toLowerCase(), list = everyone.filter((p) => (pos === 'ALL' || p.position === pos) && (!find || p.name.toLowerCase().includes(find) || teamName(p).toLowerCase().includes(find)));
  return (
    <>
      <Available list={news.available} />
      <section className="mt-sec">
        <header><h2>🏈 Every player</h2><p><b>{list.length}</b> {list.length === 1 ? 'player' : 'players'}</p></header>
        <input className="lgt-find" type="search" placeholder="Search a player or a team" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search players" />
        <PosFilter players={everyone} value={pos} onChange={setPos} />
        {list.length ? <PlayerTable key={`${pos}|${find}`} players={list} jersey={(p) => getTeam(p.teamId) || undefined} ranks={news.ranks} sub={teamName} onOpen={openPlayerCard} first={25} /> : <p className="mt-none">Nobody by that name.</p>}
      </section>
    </>
  );
}
