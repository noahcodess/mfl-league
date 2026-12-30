// League → Teams: the bar on top of every team's page. All 16 logos A to Z by nickname; tap one to jump to that team.
import React from 'react';
import { getTeams } from '../data/teams.js';
import { nick } from '../lib/boothTips.js';
import { links } from '../lib/router.js';

export const byNick = () => [...getTeams()].sort((a, b) => nick(a).localeCompare(nick(b)) || a.name.localeCompare(b.name));

// The team you looked at last (this browser), so the Teams button drops you back there. First time ever: the first one in the bar.
const SEEN = 'mfl-last-team';
export const seeTeam = (id) => { try { localStorage.setItem(SEEN, id); } catch { /* no storage: always the first team */ } };
export const lastTeam = () => { let id = null; try { id = localStorage.getItem(SEEN); } catch { /* same */ } return getTeams().some((t) => t.id === id) ? id : byNick()[0]?.id; };

export default function TeamPicker({ teamId }) {
  return (
    <div className="tmb">
      <header><a className="back" href={links.league}>← League</a><h2>Teams</h2></header>
      <nav aria-label="Teams">{byNick().map((t) => <a key={t.id} href={links.team(t.id)} title={t.name} aria-label={t.name} aria-current={t.id === teamId ? 'page' : undefined} className={t.id === teamId ? 'on' : ''} style={{ '--c': t.color }}><img src={t.logo} alt="" /></a>)}</nav>
    </div>
  );
}
