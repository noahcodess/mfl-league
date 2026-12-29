// Live, a week: the best passer, runner, receiver and defender from the games already finished, standing in their uniforms. Tap one for his player card.
import React from 'react';
import StarTile from './StarTile.jsx';
import { useHomeKits } from '../data/homeKits.js';
import { getTeam } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { weekStars } from '../lib/seasonStats.js';

export default function WeekStars({ week }) {
  const stars = weekStars(week).map((s) => ({ ...s, p: getAllPlayers().find((x) => x.id === s.id), t: getTeam(s.team) })).filter((s) => s.p && s.t), kits = useHomeKits(stars.map((s) => s.team));
  if (!stars.length) return null;
  return (
    <section className="mt-sec">
      <header><h2>⭐ Players of the week</h2></header>
      <ul className="stiles">{stars.map((s, i) => <StarTile key={s.key} i={i} player={s.p} team={s.t} kit={kits[s.team]} label={s.label} text={s.text} />)}</ul>
    </section>
  );
}
