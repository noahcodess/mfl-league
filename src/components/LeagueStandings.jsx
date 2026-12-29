// League → Standings: the playoff bracket (from Week 7), the full standings, and last season's final table until this season gets going.
import React from 'react';
import ConfStandings from './ConfStandings.jsx';
import TeamBadge from './TeamBadge.jsx';
import Playoffs from './PlayoffPicture.jsx';
import { getTeam } from '../data/teams.js';
import { links } from '../lib/router.js';

const HOW = { champion: ['🏆', 'Champions'], craft_bowl_loss: ['🥈', 'Lost the Craft Bowl'], conference: ['🥉', 'Semifinals'], divisional: ['', 'Quarterfinals'] }, ORDER = ['champion', 'craft_bowl_loss', 'conference', 'divisional'];

// How last season ended: everybody by how far they went, then by record.
export function LastSeason({ news, teamId, top = 16 }) {
  if (!news?.last?.length) return null;
  const far = (r) => (ORDER.indexOf(r.playoff) + 1 || 9), rows = [...news.last].sort((a, b) => far(a) - far(b) || b.w - a.w || (b.pf - b.pa) - (a.pf - a.pa)).slice(0, top);
  return (
    <section className="mt-sec">
      <header><h2>🎬 How Season {news.season} ended</h2>{top < 16 && <a className="mt-link see" href={links.leagueTab('standings')}>Every team</a>}</header>
      <ol className="lastn">
        {rows.map((r) => { const t = getTeam(r.id), [icon, how] = HOW[r.playoff] || ['', '']; return <li key={r.id} className={`${r.playoff === 'champion' ? 'champ' : ''}${r.id === teamId ? ' mine' : ''}`} style={{ '--c': t?.color }}><a href={links.team(r.id)}><TeamBadge team={t} size="sm" /><b>{t?.name}</b><span>{icon} {how}</span><em>{r.w}-{r.l}</em></a></li>; })}
      </ol>
    </section>
  );
}

export default function LeagueStandings({ rec, season, real, news, teamId, through, played }) {
  return (
    <>
      {real && <Playoffs season={season} rec={rec} />}
      {real && <ConfStandings rec={rec} through={played ? through : null} teamId={teamId} full />}
      {!played && <LastSeason news={news} teamId={teamId} />}
    </>
  );
}
