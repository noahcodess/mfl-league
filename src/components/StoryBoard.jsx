import React from 'react';
import Headshot from './Headshot.jsx';
import { getTeam } from '../data/teams.js';
import { histPerson, histValue } from '../lib/historyFormat.js';
import { ord } from '../lib/milestones.js';

// The "playing today" leaderboard that slides in on the side of the broadcast: a board's top 5 (this season's leaders,
// all-time careers or the best seasons ever) with the player in this game lit up in his team's color and a PLAYING
// TODAY ribbon over him. Numbers include what he's done in this game so far. Styled per network (bgx-<bug>). A team's own
// board (x.team) counts only what players did for that team.
const TITLE = { season: (s) => `SEASON ${s} LEADERS`, career: () => 'ALL-TIME CAREER LEADERS', single: () => 'BEST SEASONS IN MFL HISTORY' };
const TEAM_TITLE = { career: (n) => `${n} ALL-TIME LEADERS`, single: (n) => `BEST ${n} SEASONS EVER` };

export default function StoryBoard({ x, bug, gold, team: myTeam, playerOf, people, out }) {
  const star = x.rows.findIndex((r) => r.p === x.id), me = playerOf(x.id);
  return (
    <div className={`sg sg-board bgx-${bug}${gold ? ' sg-gold' : ''}${out ? ' out' : ''}`} style={{ '--tc': myTeam?.color || '#888' }}>
      <header>
        <small>{x.team ? TEAM_TITLE[x.scope]((getTeam(x.team)?.name || '').toUpperCase()) : TITLE[x.scope](x.season)}</small>
        <b>{x.cat.label.toUpperCase()}</b>
      </header>
      <ol>
        {x.rows.map((r, k) => {
          const { player } = histPerson(r.p, people), team = getTeam(r.t || player.teamId), today = !!playerOf(r.p);
          return (
            <li key={`${r.p}-${r.s}`} className={`${k === star ? 'star' : ''}${today ? ' today' : ''}`} style={{ '--d': `${0.25 + k * 0.09}s`, '--rc': team?.color || '#666' }}>
              {k === star && <i className="sg-ribbon">▼ PLAYING TODAY</i>}
              <span className="sg-rk">{k + 1}</span>
              <span className="sg-face"><Headshot player={player} team={team} size={48} /></span>
              <span className="sg-nm"><b>{player.name}</b><small>{team?.logo && <img src={team.logo} alt="" />}{team?.code || ''}{x.scope === 'single' && r.s ? ` · S${r.s}` : ''}</small></span>
              <span className="sg-v">{histValue(r, x.cat)}</span>
            </li>
          );
        })}
      </ol>
      <footer>{me ? `${me.name.toUpperCase()} · ${ord(x.rank)} COMING IN` : ''}{x.live ? ' · LIVE' : ''}</footer>
    </div>
  );
}
