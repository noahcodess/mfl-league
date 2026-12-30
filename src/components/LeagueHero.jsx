// The League tab's header: where the season is and who's on top, the reigning champion with the Craft Bowl trophy, the five tabs, and the doors to Teams, League
// History, the Hall of Fame and the Rulebook.
import React from 'react';
import { useCraftBowls, trophyImg } from '../data/craftBowls.js';
import { roman } from '../data/craftBowlPlans.js';
import { currentPhase, currentSeason, currentWeek, getTeam, phaseName } from '../data/teams.js';
import { hallCrest } from '../lib/hallArt.js';
import { weekLabel } from '../lib/playoffRounds.js';
import { links } from '../lib/router.js';

export const LEAGUE_TABS = [['overview', 'Overview'], ['standings', 'Standings'], ['stats', 'Stats'], ['players', 'Players'], ['news', 'News']];

// "Void Vexes lead the league at 6-0." rows: the whole league in order.
function leadLine(rows, played) {
  if (!played) return currentPhase() === 'regular_season' ? 'Everybody is 0-0. Week 1 is where it starts.' : 'Sixteen teams. One Craft Bowl.';
  const [a] = rows, tied = rows.filter((r) => r.w === a.w && r.l === a.l);
  return tied.length === 1 ? `The ${getTeam(a.id).name} lead the league at ${a.w}-${a.l}.` : tied.length === 2 ? `The ${getTeam(a.id).name} and the ${getTeam(tied[1].id).name} share the best record at ${a.w}-${a.l}.` : `${tied.length} teams are tied for the best record at ${a.w}-${a.l}.`;
}

export default function LeagueHero({ tab, rows, played }) {
  const bowl = (useCraftBowls() || []).find((b) => b.season), champ = bowl && getTeam(bowl.champion), season = currentPhase() === 'regular_season';
  return (
    <>
      <header className="fhero turf lgh">
        <div className="fhero-top">
          <div className="fhero-say">
            <p>Season {currentSeason()}, {season ? weekLabel(currentWeek() || 1).replace(' · ', ', ') : phaseName().toLowerCase()}</p>
            <h1>League</h1>
            <p className="fhero-line">{leadLine(rows, played)}</p>
          </div>
          {champ && (
            <a className="lgh-champ" href={links.team(champ.id)} style={{ '--c': champ.color }} title={`The ${champ.name}`}>
              <span><img className="lgh-cup" src={trophyImg()} alt="Craft Bowl trophy" /><img className="lgh-logo" src={champ.logo} alt="" /></span>
              <small>Reigning champions, Craft Bowl {roman(bowl.season)}</small><b>{champ.name}</b>
            </a>
          )}
        </div>
        <nav className="lgh-tabs" aria-label="League">{LEAGUE_TABS.map(([k, name]) => <a key={k} href={links.leagueTab(k)} className={k === tab ? 'on' : ''} aria-current={k === tab ? 'page' : undefined}>{name}</a>)}</nav>
      </header>
      <nav className="doors" aria-label="More of the league">
        <a className="d-team" href={links.teams}><i>🏟️</i><span><b>Teams</b><small>Every roster and pick</small></span></a>
        <a className="d-hist" href={links.history}><i>📜</i><span><b>History</b><small>Records, seasons, trophies</small></span></a>
        <a className="d-hall" href={links.hall}><img src={hallCrest()} alt="" /><span><b>Hall of Fame</b><small>The best who ever played</small></span></a>
        <a className="d-rule" href={links.rulebook}><i>📖</i><span><b>Rulebook</b><small>Every rule, searchable</small></span></a>
      </nav>
    </>
  );
}
