// Live, a week: the best passer, runner, receiver and defender from the games already finished. Tap one for his player card.
import React from 'react';
import Headshot from './Headshot.jsx';
import { getTeam } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { weekStars } from '../lib/seasonStats.js';

export default function WeekStars({ week }) {
  const stars = weekStars(week).map((s) => ({ ...s, p: getAllPlayers().find((x) => x.id === s.id), t: getTeam(s.team) })).filter((s) => s.p && s.t);
  if (!stars.length) return null;
  return (
    <section className="mt-sec">
      <header><h2>Players of the week</h2></header>
      <ul className="wks">
        {stars.map(({ key, label, text, p, t }) => (
          <li key={key} style={{ '--c': t.color }}>
            <button onClick={() => openPlayerCard(p)}>
              <Headshot player={p} team={t} size={64} /><img className="wks-logo" src={t.logo} alt={t.name} />
              <small>{label}</small><b>{p.name}</b><span>{text}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
