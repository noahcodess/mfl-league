// League: the whole season and everybody in it. A header with the leader and the reigning champion, then five tabs (Overview, Standings, Stats, Players, News),
// each with its own address (#league-stats). Until a game is played it leans on last season and the news.
import React, { useMemo } from 'react';
import LeagueHero, { LEAGUE_TABS } from '../components/LeagueHero.jsx';
import LeagueOverview from '../components/LeagueOverview.jsx';
import LeagueStandings from '../components/LeagueStandings.jsx';
import LeaguePlayers from '../components/LeaguePlayers.jsx';
import LeagueNews from '../components/LeagueNews.jsx';
import StatLeaders from '../components/StatLeaders.jsx';
import TeamRanks from '../components/TeamRanks.jsx';
import AwardRace from '../components/AwardRace.jsx';
import { ranked } from '../components/ConfStandings.jsx';
import { useLiveSeason } from '../data/liveSeason.js';
import { useLeagueNews } from '../data/leagueNews.js';
import { useTimeline } from '../data/leagueTimeline.js';
import { getTeam } from '../data/teams.js';
import { records, seasonTotals } from '../lib/seasonStats.js';
import { teamStats } from '../lib/teamRanks.js';

const PEEK = import.meta.env.DEV && /demoleague/.test(window.location.search);   // dev: the sample season stands in for a real one

export default function LeaguePage({ tab: at, teamId }) {
  const season = useLiveSeason(PEEK), real = PEEK || !season.sample, news = useLeagueNews(), stories = useTimeline(), team = teamId ? getTeam(teamId) : null;
  const tab = LEAGUE_TABS.some(([k]) => k === at) ? at : 'overview', weeks = real ? season.weeks : [];   // the sample season is made up: it never shows here
  const x = useMemo(() => { const rec = records(weeks); return { rec, stats: teamStats(weeks), totals: seasonTotals(weeks), order: ranked(rec) }; }, [season]); // eslint-disable-line react-hooks/exhaustive-deps
  const through = Math.max(0, ...weeks.filter((w) => w.games.some((g) => g.status === 'final')).map((w) => w.week)), all = { ...x, season, real, news, stories, teamId, through, played: x.order.played };
  return (
    <div className="mt lgt" style={team ? { '--tc': team.color, '--ta': team.accent } : undefined}>
      <LeagueHero tab={tab} rows={x.order.all} played={all.played} />
      <div key={tab} className="lgt-body">
        {tab === 'overview' && <LeagueOverview {...all} />}
        {tab === 'standings' && <LeagueStandings {...all} />}
        {tab === 'stats' && (all.played ? <><StatLeaders totals={x.totals} through={through} /><TeamRanks stats={x.stats} teamId={teamId} /><AwardRace /></> : <><p className="lgt-wait"><b>📈 No stats yet</b>Leaders in every category and the best offenses and defenses show up here after the first game.</p><AwardRace /></>)}
        {tab === 'players' && <LeaguePlayers news={news} />}
        {tab === 'news' && <LeagueNews stories={stories} />}
      </div>
    </div>
  );
}
