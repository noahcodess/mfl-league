import React, { useEffect, useState } from 'react';
import TeamBadge from './TeamBadge.jsx';
import Headshot from './Headshot.jsx';
import { getPlayers, isRetiring } from '../data/players.js';
import { isExpiring } from '../data/contracts.js';
import { currentSeason } from '../data/teams.js';
import { untilText, whenText } from '../data/schedule.js';
import { links } from '../lib/router.js';

// The top of the Live tab during re-signing: the window's dates and how long is left, in the coach's team colors with his players
// who need a deal. Everyone else (the commissioner, visitors) gets the league's version. win: the window (useResignWindow).
export default function ResignTile({ team, win }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const mine = team ? getPlayers(team.id).filter((p) => isExpiring(p) && !isRetiring(p)).sort((a, b) => b.stars - a.stars) : [], n = mine.length;
  const left = win?.closes ? Date.parse(win.closes) - now : null, shut = win && (!win.open || (left != null && left <= 0));
  return (
    <header className={`rs-hero${team ? '' : ' league'}`} style={team ? { '--tc': team.color, '--ta': team.accent } : undefined}>
      {team && <span className="rs-mark" aria-hidden="true"><TeamBadge team={team} size="lg" /></span>}
      <span className="rs-pill">Season {currentSeason()}</span>
      <h1>{shut ? 'Re-signing is closed' : 'Re-signing period'}</h1>
      {win && <p>{shut ? 'Trades and free agency open next.' : win.closes ? <>{win.opened ? `${whenText(win.opened)} to ` : 'Open until '}{whenText(win.closes)}</> : 'Open until free agency starts.'}</p>}
      {!shut && left > 0 && <b className={`rs-left${left < 6 * 3600e3 ? ' soon' : ''}`}>{untilText(left)} left</b>}
      {shut && win.market && Date.parse(win.market) > now && <b className="rs-left">Opens in {untilText(Date.parse(win.market) - now)}</b>}
      {team && (
        <div className="rs-mine">
          {n > 0 && <span className="rs-faces">{mine.slice(0, 5).map((p) => <Headshot key={p.id} player={p} team={team} size={64} />)}</span>}
          <span className="rs-need"><b>{n || '✓'}</b>{n ? `player${n === 1 ? '' : 's'} ${shut ? 'headed for free agency' : 'to re-sign'}` : 'Everyone is signed'}</span>
          {n > 0 && !shut && <a className="rs-cta" href={links.contracts}>Go to re-signing</a>}
        </div>
      )}
    </header>
  );
}
