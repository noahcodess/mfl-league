// The matchup on the right of a week's header: your own game if you coach, a game being played right now, the next big TV game, or (once the week is
// over) the closest game of the week.
import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { networkFor, windowLabel } from '../data/games.js';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

const PRIME = ['sun_night', 'mon_night', 'sat_night', 'thu_night'];

function pick(games, teamId) {
  const mine = games.find((g) => teamId && [g.home, g.away].includes(teamId)), live = games.find((g) => g.status === 'live'), next = games.filter((g) => g.status === 'upcoming');
  if (mine) return { g: mine, say: 'Your game' };
  if (live) return { g: live, say: 'On now' };
  if (next.length) { const show = PRIME.map((w) => next.find((g) => g.window === w)).find(Boolean); return { g: show || next[0], say: show ? 'The big one this week' : 'Up next' }; }
  const best = [...games].sort((a, b) => Math.abs(a.homeScore - a.awayScore) - Math.abs(b.homeScore - b.awayScore))[0];
  return best && { g: best, say: 'Closest game' };
}

export default function WeekFeature({ week, teamId }) {
  const f = pick(week.games, teamId); if (!f) return null;
  const { g, say } = f, show = windowLabel(g.window), started = g.status !== 'upcoming';
  const side = (id, score, other) => { const t = getTeam(id); return <li className={g.status === 'final' && score < other ? 'lost' : ''}><TeamBadge team={t} size="lg" /><b>{started ? score : t?.name}</b></li>; };
  return (
    <a className={`pv-open wkf${started ? ' scored' : ''}`} href={links.game(g.id)}>
      <p>{say}</p>
      <ul>{side(g.away, g.awayScore, g.homeScore)}<i>{g.status === 'final' ? 'Final' : started ? 'Live' : 'at'}</i>{side(g.home, g.homeScore, g.awayScore)}</ul>
      {show && !started && <small>{g.time}, {show} on {networkFor(g.window, getTeam(g.home))}</small>}
    </a>
  );
}
