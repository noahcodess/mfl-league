// League → Overview: one look at the league. The bracket (from Week 7), who's leading in the big stats, the top of the standings next to the latest news, and
// the award race. Every block opens its full tab. Before a game is played: how last season ended, the best players and who's available.
import React from 'react';
import Playoffs from './PlayoffPicture.jsx';
import StarTile from './StarTile.jsx';
import TeamBadge from './TeamBadge.jsx';
import NewsRow from './NewsRow.jsx';
import AwardRace from './AwardRace.jsx';
import { LastSeason } from './LeagueStandings.jsx';
import { useHomeKits } from '../data/homeKits.js';
import { getAllPlayers } from '../data/players.js';
import { getTeam } from '../data/teams.js';
import { STAT_BOARDS, statLeaders } from '../lib/teamRanks.js';
import { POSITION_NAMES } from '../data/positions.js';
import { links } from '../lib/router.js';

const FRONT = [['passYds', 'Passing'], ['rushYds', 'Rushing'], ['recYds', 'Receiving'], ['sacks', 'Sacks']];

// The four faces of the season: the leader in each big stat, or (before a game) the best player at four positions.
function Faces({ totals, played, news }) {
  const by = Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), rank = (p) => news?.ranks?.[p.id] || 9999, board = (k) => STAT_BOARDS.find((b) => b[0] === k);
  const tiles = played ? FRONT.map(([k, label]) => { const x = statLeaders(totals, k, (id) => by[id], 1)[0]; return x && { p: x.player, team: x.team, label, value: `${x[k].toLocaleString()} ${board(k)[2]}`, text: board(k)[4](x) }; })
    : ['QB', 'RB', 'WR', 'LB'].map((pos) => { const p = Object.values(by).filter((q) => q.position === pos && q.teamId).sort((a, b) => rank(a) - rank(b) || b.stars - a.stars)[0]; return p && { p, team: p.teamId, label: `Top ${POSITION_NAMES[pos]?.toLowerCase() || pos}`, value: null, text: getTeam(p.teamId).name }; });
  const list = tiles.filter(Boolean), kits = useHomeKits(list.map((x) => x.team)); if (!list.length || !news) return null;
  return (
    <section className="mt-sec">
      <header><h2>⭐ {played ? 'Leading the league' : 'The faces of the league'}</h2><a className="mt-link see" href={links.leagueTab(played ? 'stats' : 'players')}>{played ? 'Every leader' : 'Every player'}</a></header>
      <ul className="stiles">{list.map((x, i) => <StarTile key={x.label} i={i} player={x.p} team={getTeam(x.team)} kit={kits[x.team]} label={x.label} value={x.value} text={x.text} />)}</ul>
    </section>
  );
}

function TopTeams({ order, teamId }) {
  const rows = order.all.map((r, i) => ({ ...r, n: i + 1 })), mine = rows.find((r) => r.id === teamId && r.n > 6), list = [...rows.slice(0, mine ? 5 : 6), ...(mine ? [mine] : [])];
  return (
    <section className="mt-sec">
      <header><h2>🏆 Best records</h2><a className="mt-link see" href={links.leagueTab('standings')}>Full standings</a></header>
      <ol className="topt">{list.map((r) => { const t = getTeam(r.id); return <li key={r.id} className={r.id === teamId ? 'mine' : ''} style={{ '--c': t.color }}><a href={links.team(r.id)}><i>{r.n}</i><TeamBadge team={t} size="sm" /><b>{t.name}</b>{/^W([3-9]|\d\d)/.test(r.streak) && <small>🔥 {r.streak}</small>}<em>{r.w}-{r.l}</em></a></li>; })}</ol>
    </section>
  );
}

export default function LeagueOverview({ season, real, rec, totals, order, played, news, stories, teamId }) {
  const front = (stories || []).filter((s) => s.big).slice(0, 6);
  return (
    <>
      {real && <Playoffs season={season} rec={rec} />}
      <Faces totals={totals} played={played} news={news} />
      <div className="lgt-two">
        {played ? <TopTeams order={order} teamId={teamId} /> : <LastSeason news={news} teamId={teamId} top={6} />}
        <section className="mt-sec">
          <header><h2>📰 Latest news</h2><a className="mt-link see" href={links.leagueTab('news')}>All the news</a></header>
          {!stories ? <p className="mt-none">Loading...</p> : front.length ? <ul className="nwss short">{front.map((s) => <NewsRow key={s.id} s={s} />)}</ul> : <p className="mt-none">Quiet so far.</p>}
        </section>
      </div>
      <AwardRace short />
    </>
  );
}
