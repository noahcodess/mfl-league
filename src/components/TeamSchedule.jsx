import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { useSeasonGames, RATING, networkFor, windowLabel } from '../data/games.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { weekNow } from '../data/liveSeason.js';
import { whenText } from '../data/schedule.js';
import SpecialtyPick from './SpecialtyPick.jsx';
import { useJerseys, useGamePicks, fansDressed } from '../data/jerseys.js';

// A team's 12 games in order: who, when, and how it went. On your own team you pick your 2 specialty (alternate uniform) home games here.
export default function TeamSchedule({ teamId, canPick }) {
  const games = useSeasonGames(currentSeason());
  const jerseys = useJerseys(getTeam(teamId));
  const picks = useGamePicks(currentSeason());
  if (!games) return <p className="mt-none">Loading the schedule...</p>;
  const mine = games.filter((g) => g.kind === 'regular' && (g.home === teamId || g.away === teamId)).sort((a, b) => a.week - b.week), wk = weekNow(games);
  if (!mine.length) return <section className="mt-sec"><header><h2>Schedule</h2></header><p className="mt-none">The Season {currentSeason()} schedule isn't out yet.</p></section>;
  const left = 2 - mine.filter((g) => g.home === teamId && picks.has(g.id)).length, next = mine.find((g) => g.status !== 'final');   // picks stay open all season; a game whose week has passed (or that started) is locked
  return (
    <section className="mt-sec">
      <header><h2>Season {currentSeason()} schedule</h2>{canPick && <p title="Pick 2 home games to wear an alternate uniform, any time before that game's week. Playoff home games don't count.">{Math.max(0, left)} of 2 alternate uniform games left</p>}</header>
      <ol className="glist">
        {mine.map((g) => {
          const home = g.home === teamId, opp = getTeam(home ? g.away : g.home), done = g.status === 'final', us = home ? g.home_score : g.away_score, them = home ? g.away_score : g.home_score, r = RATING[g.odds?.rating] || RATING.okay;
          return (
            <li key={g.id} className={`${g === next ? 'next' : ''}${done ? ' done' : ''}`} style={{ '--opp': opp?.color }}>
              <span className="g-week"><small>Week</small>{g.week}</span>
              <TeamBadge team={opp} size="md" />
              <span className="g-opp"><b><i>{home ? 'vs' : 'at'}</i> {opp?.name}</b><small>{[g.rivalry && 'Rivalry', g.prime && `${windowLabel(g.prime)} on ${networkFor(g.prime, getTeam(g.home))}`, g.starts_at && whenText(g.starts_at)].filter(Boolean).join(', ') || r.label}</small></span>
              {home && canPick && <SpecialtyPick game={g} jerseys={jerseys} pick={picks.get(g.id)} fans={fansDressed(g.id)} open={!done && g.week >= wk} left={left} season={currentSeason()} taken={mine.filter((x) => x.home === teamId && x.id !== g.id).map((x) => picks.get(x.id)).filter(Boolean)} />}
              {done && <span className={`g-score ${us > them ? 'w' : 'l'}`}><b>{us > them ? 'W' : 'L'}</b>{us}-{them}</span>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
