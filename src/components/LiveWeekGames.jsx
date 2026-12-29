import React from 'react';
import TeamBadge from './TeamBadge.jsx';
import { networkFor } from '../data/games.js';
import { broadcastFor } from '../data/broadcast.js';
import { getTeam, currentSeason } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { recordText, weekStars } from '../lib/seasonStats.js';
import { useStadiums } from '../data/stadiums.js';
import { links } from '../lib/router.js';
import { useRivals, isRivalry } from '../data/liveSeason.js';
import { useGameStates, clockLeft, gameClockText, quarterText, finalText } from '../data/gameState.js';
import { useCraftBowlPlan } from '../data/craftBowlPlans.js';

function Side({ id, score, won, rec, done, tag }) {
  const t = getTeam(id), run = /^W(\d+)$/.exec(rec?.[id]?.streak || '')?.[1];   // three straight wins or more: he's hot
  return (
    <div className={`lw-side${done && !won ? ' lost' : ''}${done && won ? ' won' : ''}`}>
      <TeamBadge team={t} size="md" />
      <div className="lw-name"><b>{t?.name || id}</b><small>{rec ? `${recordText(rec[id])}, ` : ''}{tag}{run >= 3 && <em className="lw-hot">🔥 {run} in a row</em>}</small></div>
      <span className="lw-score">{score ?? ''}</span>
    </div>
  );
}

// The game's best line, once it's final: whoever had the biggest day through the air, on the ground or catching it.
function Best({ g }) {
  const top = weekStars({ games: [{ ...g, status: 'final' }] }).filter((x) => x.key !== 'def').sort((a, b) => b.val - a.val)[0], p = top && getAllPlayers().find((x) => x.id === top.id);
  return p ? <span className="lw-best"><b>{p.name}</b> {top.text}</span> : null;
}

// A week's games in the order they air, two across: day, kickoff time and the show, the two teams (away on top) with the score once it starts, then the
// stadium, or the game's best player once it's final. A game in progress shows its live score and clock. Click any tile to open the game. Your own game
// is outlined, and until it's played it opens your coaching room, unless you can run games (the commissioner, or the owner while testing): then every
// tile opens the game page and your own game gets a coaching room button. In the playoffs (seedOf = id -> seed) each team shows its seed, and the Craft
// Bowl is at this season's host stadium. tools(game): anything extra along the bottom of a tile.
export default function LiveWeekGames({ week, rec, teamId, canControl = false, seedOf = null, tools = null }) {
  const stadiums = useStadiums(), rivals = useRivals(), states = useGameStates(week.games.map((g) => String(g.id))), plan = useCraftBowlPlan(currentSeason());
  if (!week.games.length) return null;
  return (
    <ol className="lw-games">
      {week.games.map((g, i) => {
        const st = states[String(g.id)], isLive = st?.status === 'live' || g.status === 'live', done = g.status === 'final' || st?.status === 'final';
        const hs = st ? st.home_score : g.homeScore, as = st ? st.away_score : g.awayScore, started = done || isLive;
        const home = getTeam(g.home), away = getTeam(g.away), net = networkFor(g.window, home), bc = net && broadcastFor(g, home);
        const coach = teamId && (g.home === teamId || g.away === teamId), bowl = g.kind === 'craft_bowl', host = bowl && plan?.stadium ? plan.stadium : g.home;
        const tag = (id, side) => (seedOf?.[id] ? `#${seedOf[id]} seed${bowl ? '' : `, ${side}`}` : side);
        return (
          <li key={g.id} className={`lw-game ${isLive ? 'live' : g.status}${coach ? ' mine' : ''}${bc?.prime && !bc.playoff && !done ? ' prime' : ''}${done ? (hs > as ? ' hw' : ' aw') : ''} click`} style={{ '--away': away?.color, '--home': home?.color, '--i': i }}
            onClick={() => { window.location.hash = coach && !done && !canControl ? links.coaching(g.id) : links.game(g.id); }} title={coach && !done && !canControl ? 'Your game: open the coaching room' : undefined}>
            <div className="lw-top">
              <span className="lw-when">{done && !g.startsAt && g.id > 0 ? '' : g.time}{bc && <span className={`lw-prog net-${bc.net.key}${bc.prime ? ` show-${bc.show.key}` : ''}`} title={bc.title}><img src={bc.logo} alt={bc.title} />{!bc.prime && !bc.playoff && <b>Day game</b>}</span>}</span>
              <span className="lw-status">{done ? finalText(st?.quarter) : isLive ? <span className="lw-live"><i className="live-pulse" />Live{st ? ` · ${quarterText(st.quarter)} ${gameClockText(st.quarter, clockLeft(st))}` : ''}</span>
                : ''}</span>
            </div>
            <Side id={g.away} score={started ? as : null} won={as > hs} rec={g.kind === 'preseason' ? null : rec} done={done} tag={tag(g.away, 'away')} />
            <Side id={g.home} score={started ? hs : null} won={hs > as} rec={g.kind === 'preseason' ? null : rec} done={done} tag={tag(g.home, 'home')} />
            <small className="lw-at">{done && g.lines?.length ? <Best g={g} /> : <>🏟️ {stadiums[host]?.name || getTeam(host)?.name}</>}{isRivalry(g, rivals) && <span className="rival-badge">⚔️ Rivalry</span>}{coach && !canControl && !done && <span className="lw-go">🎧 Coaching room</span>}
              {coach && canControl && !done && <a className="lw-go" href={links.coaching(g.id)} onClick={(e) => e.stopPropagation()}>🎧 Coaching room</a>}</small>
            {tools?.(g)}
          </li>
        );
      })}
    </ol>
  );
}
