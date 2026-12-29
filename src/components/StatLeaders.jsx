// The season's leaders in every stat: the best man on a tile in his team's color, then the next four (or the whole top 10).
import React, { useState } from 'react';
import Headshot from './Headshot.jsx';
import TeamBadge from './TeamBadge.jsx';
import { getTeam } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { STAT_BOARDS, statLeaders } from '../lib/teamRanks.js';

function Board({ board: [key, name, unit, , rest], list }) {
  const [open, setOpen] = useState(false), [top, ...more] = list, t = getTeam(top.team), num = (x) => x[key].toLocaleString();
  return (
    <li className="sldr" style={{ '--c': t?.color }}>
      <h3>{name}</h3>
      <button className="sldr-top" onClick={() => openPlayerCard(top.player)}><Headshot player={top.player} team={t} size={84} /><span><b>{top.player.name}</b><small>{top.player.position}, {t?.name}</small><strong>{num(top)}<i>{unit}</i></strong><small>{rest(top)}</small></span></button>
      <ol start={2}>{more.slice(0, open ? 9 : 4).map((x, i) => <li key={x.id}><button onClick={() => openPlayerCard(x.player)}><i>{i + 2}</i><TeamBadge team={getTeam(x.team)} size="sm" /><span>{x.player.name}</span><b>{num(x)}</b></button></li>)}</ol>
      {more.length > 4 && <button className="mt-link" onClick={() => setOpen(!open)}>{open ? 'Top 5' : 'Top 10'}</button>}
    </li>
  );
}

export default function StatLeaders({ totals, through }) {
  const [side, setSide] = useState('Offense'), by = Object.fromEntries(getAllPlayers().map((p) => [p.id, p]));
  const boards = STAT_BOARDS.filter((b) => b[3] === side).map((b) => [b, statLeaders(totals, b[0], (id) => by[id], 10)]).filter(([, l]) => l.length);
  return (
    <section className="mt-sec">
      <header><h2>📈 Season leaders</h2><p>Through Week {through}</p><div className="swt">{['Offense', 'Defense'].map((s) => <button key={s} className={s === side ? 'on' : ''} onClick={() => setSide(s)}>{s}</button>)}</div></header>
      {boards.length ? <ul className="sldrs">{boards.map(([b, l]) => <Board key={b[0]} board={b} list={l} />)}</ul> : <p className="mt-none">Nobody has a number here yet.</p>}
    </section>
  );
}
