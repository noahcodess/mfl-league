import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import PreseasonGames from './PreseasonGames.jsx';
import useNextUp from './useNextUp.js';
import { usePreseason } from '../data/preseason.js';
import { networkFor, windowLabel } from '../data/games.js';
import { currentSeason, getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';
import { plural } from '../lib/format.js';

// Live during the preseason: the countdown to Week 1 with the opening game, where things stand (the schedule, the games that don't count, the date), what's
// left to do (the commissioner's list, or a coach's), and the preseason games.
function Opener({ game, mine }) {
  const show = windowLabel(game.prime), side = (id) => { const t = getTeam(id); return <li><TeamBadge team={t} size="lg" /><b>{t?.name}</b></li>; };
  return <div className="pv-open"><p>{mine ? 'Your Week 1 game' : 'Week 1 opener'}</p><ul>{side(game.away)}<i>at</i>{side(game.home)}</ul>{show && <small>{show} on {networkFor(game.prime, getTeam(game.home))}</small>}</div>;
}

export default function PreseasonView({ viewer, canControl }) {
  const team = viewer?.role === 'coach' ? getTeam(viewer.team_id) : null, p = usePreseason(team?.id), next = useNextUp('camp');
  const style = team ? { '--tc': team.color, '--ta': team.accent } : undefined;
  if (!p) return <div className="mt" style={style}><p className="mt-none">Loading the preseason...</p></div>;
  const n = p.pre.length, kick = next?.label === 'Season kickoff' ? next : null;
  const bar = [
    { name: 'Schedule', say: p.made ? 'Out now. 12 games each' : 'Not made yet', done: p.made },
    { name: 'Preseason games', say: !n ? 'None set' : p.played ? `${p.played} of ${n} played` : `${plural(n, 'game')} set`, done: n > 0 && p.played === n },
    { name: 'Week 1', say: p.startText || 'Date to be set', done: false },
  ], now = Math.max(0, bar.findIndex((x, i) => !x.done && !(i === 1 && !n && p.made)));   // the first thing that isn't settled (no games is fine once the schedule's out)
  const todo = canControl ? p.todo : team ? [{ text: 'Set your starters before Week 1', note: 'Roster', to: links.myTab('roster') }, p.made && { text: 'Pick your 2 alternate uniform games', note: 'Schedule', to: links.myTab('schedule') }].filter(Boolean) : [];
  return (
    <div className="mt" style={style}>
      <header className="fhero turf pv">
        <div className="fhero-top">
          <div className="fhero-say">
            <p>Season {currentSeason()}</p>
            <h1>Preseason</h1>
            <p className="fhero-line">{p.made ? 'Rosters are set and the schedule is out. Week 1 is next.' : 'Rosters are set. The schedule comes out before Week 1.'}</p>
            <p className="fclock">{kick ? <><b>{kick.text}</b><span>until Week 1</span></> : <span>The commissioner starts the season</span>}</p>
            {team && p.made && <a className="mt-go" href={links.myTab('schedule')}>See your schedule</a>}
          </div>
          {p.opener && <Opener game={p.opener} mine={!!team && [p.opener.home, p.opener.away].includes(team.id)} />}
        </div>
        <ol className="fst">{bar.map((x, i) => <li key={x.name} className={x.done ? 'done' : i === now ? 'now' : ''}><div><b>{x.name}</b><span>{x.say}</span></div></li>)}</ol>
      </header>
      {todo.length > 0 && <div className="needs"><ul>{todo.map((t) => <li key={t.text}><a href={t.to}><span>{t.text}</span><small>{t.note}</small></a></li>)}</ul></div>}
      <PreseasonGames canControl={canControl} teamId={team?.id} />
    </div>
  );
}
