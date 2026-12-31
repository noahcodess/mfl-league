// A player's History tab: his whole career, read bottom to top. College at the bottom, then his draft, then a tile for every team he's been on in that team's color, with what happened there.
import React from 'react';
import { Loading } from './LoadingScreen.jsx';
import TeamBadge from './TeamBadge.jsx';
import { usePlayerHistory } from '../data/playerHistory.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { playerStory } from '../lib/playerStory.js';

const span = (a, b) => (a == null ? '' : a === b ? `Season ${a}` : `Seasons ${a} to ${b}`), nick = (id) => getTeam(id)?.nickname || getTeam(id)?.name || 'another team';

function Lines({ list, many }) {   // newest on top, like the page. The season only shows where it changes
  const rows = [...list].reverse();
  return <ul>{rows.map((l, i) => <li key={i} className={l.big ? 'big' : ''}>{many && <i>{l.s != null && l.s !== rows[i - 1]?.s ? `S${l.s}` : ''}</i>}<span><b>{l.text}</b>{l.sub && <small>{l.sub}</small>}</span></li>)}</ul>;
}

export default function PlayerHistory({ player }) {
  const h = usePlayerHistory(player); if (!h) return <Loading />;
  const story = playerStory(player, h, currentSeason(), nick).reverse(), cs = player.collegeStats || {}, free = player.status === 'free_agent' || (!player.teamId && player.status !== 'retired' && player.status !== 'prospect');
  const college = [cs.class?.replace(/ \(.*/, ''), ...(cs.stats || []).slice(0, 3).map(([k, v]) => `${v} ${k.toLowerCase()}`), ...(cs.honors || []).slice(0, 1)].filter(Boolean).join(', ');
  if (!story.length) return <p className="dim">Nothing on record for him yet.</p>;
  return (
    <ol className="phis">
      {free && <li className="phis-free"><span className="phis-art">🧳</span><div><header><b>Free agent</b><small>Looking for a team</small></header></div></li>}
      {story.map((c, i) => {
        const t = c.kind === 'team' && getTeam(c.team), lines = c.lines, many = c.kind === 'team' && c.from !== c.to;
        return (
          <li key={i} className={`phis-${c.kind}${c.now ? ' now' : ''}`} style={t ? { '--team': t.color } : undefined}>
            <span className="phis-art">{t ? <TeamBadge team={t} size="lg" /> : { college: '🎓', draft: '🏈', end: '👋' }[c.kind]}</span>
            <div>
              {c.kind === 'college' ? <header><b>{player.college}</b><small>{college || 'College'}</small></header>
                : c.kind === 'team' ? <header><b>{t?.name || c.team}</b><small>{c.now && c.from !== c.to ? `Since Season ${c.from}` : span(c.from, c.to)}</small></header>
                  : <header><b>{c.kind === 'draft' ? 'The draft' : 'After football'}</b><small>{span(c.from, c.to)}</small></header>}
              {lines.length > 0 && <Lines list={lines} many={many} />}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
