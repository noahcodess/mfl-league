// League → Teams: the bar on top of every team's page. All 16 logos A to Z by nickname; tap one to jump to that team.
import React from 'react';
import { getTeams } from '../data/teams.js';
import { nick } from '../lib/boothTips.js';
import { links } from '../lib/router.js';

export const byNick = () => [...getTeams()].sort((a, b) => nick(a).localeCompare(nick(b)) || a.name.localeCompare(b.name));

export default function TeamPicker({ teamId }) {
  return (
    <div className="tmb">
      <header><a className="back" href={links.league}>← League</a><h2>Teams</h2></header>
      <nav aria-label="Teams">{byNick().map((t) => <a key={t.id} href={links.team(t.id)} title={t.name} aria-label={t.name} aria-current={t.id === teamId ? 'page' : undefined} className={t.id === teamId ? 'on' : ''} style={{ '--c': t.color }}><img src={t.logo} alt="" /></a>)}</nav>
    </div>
  );
}
