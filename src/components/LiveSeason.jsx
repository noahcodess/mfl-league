// Live during the regular season (Weeks 1 to 12): the week's header with its big matchup and the 12-week bar, that week's games, then the players of the
// week, the standings, and the season's leaders and best teams, all counted through the week shown. (The playoff bracket lives on the League tab.)
import React, { useMemo, useState } from 'react';
import WeekBar from './WeekBar.jsx';
import WeekFeature from './WeekFeature.jsx';
import LiveWeekGames from './LiveWeekGames.jsx';
import WeekStars from './WeekStars.jsx';
import TeamRanks from './TeamRanks.jsx';
import PositionLeaders from './PositionLeaders.jsx';
import ConfStandings from './ConfStandings.jsx';
import { useLiveSeason } from '../data/liveSeason.js';
import { currentSeason, getTeam } from '../data/teams.js';
import { records, seasonTotals } from '../lib/seasonStats.js';
import { teamStats } from '../lib/teamRanks.js';
import { links } from '../lib/router.js';
import { plural } from '../lib/format.js';

export default function LiveSeason({ preview, canControl, teamId }) {
  const season = useLiveSeason(preview), [sel, setSel] = useState(null), team = teamId ? getTeam(teamId) : null;
  const n = sel ?? season.current, week = season.weeks[n - 1], here = n === season.current;
  const upTo = useMemo(() => season.weeks.slice(0, n), [season, n]);
  const rec = useMemo(() => records(upTo), [upTo]), stats = useMemo(() => teamStats(upTo), [upTo]), totals = useMemo(() => seasonTotals(upTo), [upTo]);
  const count = (st) => week.games.filter((g) => g.status === st).length, done = count('final'), live = count('live'), left = count('upcoming'), all = week.games.length;
  const line = !all ? 'No games this week yet.' : !left && !live ? 'Every game is final.' : !done && !live ? `${plural(all, 'game')} to play.` : `${done} of ${all} games final${live ? `, ${live} being played now` : ''}.`;
  return (
    <div className="mt lws" style={team ? { '--tc': team.color, '--ta': team.accent } : undefined}>
      {season.sample && <p className="mt-test">Sample season. These scores and stats are made up.</p>}
      <header className="fhero">
        <div className="fhero-top">
          <div className="fhero-say">
            <p>Season {currentSeason()}{here ? ', this week' : ''}</p>
            <h1>Week {n}</h1>
            <p className="fhero-line">{line}</p>
            {!here && <button className="mt-go" onClick={() => setSel(null)}>Back to Week {season.current}</button>}
            {here && canControl && !preview && all > 0 && done === all && <a className="mt-go" href={links.deskSchedule}>Go to the next week</a>}
          </div>
          <WeekFeature week={week} teamId={teamId} />
        </div>
        <WeekBar weeks={season.weeks} week={n} current={season.current} onGo={setSel} />
      </header>
      <LiveWeekGames week={week} rec={rec} teamId={teamId} canControl={canControl} />
      <WeekStars week={week} />
      <ConfStandings rec={rec} through={n} teamId={teamId} />
      {stats.length > 0 && <div className="lws-two"><PositionLeaders totals={totals} through={n} /><TeamRanks stats={stats} teamId={teamId} /></div>}
    </div>
  );
}
