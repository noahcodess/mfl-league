// The season's top five at each position: quarterbacks by passing yards, backs by rushing, receivers, pass rushers by sacks, defensive backs by picks.
import React, { useState } from 'react';
import Headshot from './Headshot.jsx';
import { getTeam } from '../data/teams.js';
import { getAllPlayers } from '../data/players.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { POSITION_BOARDS, positionLeaders } from '../lib/teamRanks.js';

export default function PositionLeaders({ totals, through }) {
  const [pos, setPos] = useState('QB'), board = POSITION_BOARDS.find((b) => b[0] === pos), list = positionLeaders(totals, board, (_, id) => getAllPlayers().find((p) => p.id === id));
  const also = (x) => (/Yds/.test(board[3]) ? board[4](x).split(' · ').filter((s) => !/yds/.test(s)).join(', ') : '');   // everything but the yards, which get the big number
  return (
    <section className="mt-sec">
      <header><h2>Season leaders</h2><p>Through Week {through}</p></header>
      <div className="swt">{POSITION_BOARDS.map(([k, name]) => <button key={k} title={name} className={k === pos ? 'on' : ''} onClick={() => setPos(k)}>{k}</button>)}</div>
      {!list.length ? <p className="mt-none">Nobody yet.</p> : (
        <ol className="ldr">
          {list.map((x, i) => {
            const t = getTeam(x.team);
            return (
              <li key={x.id} style={{ '--c': t?.color }}>
                <button onClick={() => openPlayerCard(x.player)}>
                  <i>{i + 1}</i><Headshot player={x.player} team={t} size={46} />
                  <span><b>{x.player.name}</b><small>{board[2].length > 1 ? `${x.player.position}, ` : ''}{t?.name}</small></span>
                  <em>{x[board[3]].toLocaleString()}{also(x) && ' yds'}<small>{also(x) || (board[3] === 'sacks' ? 'sacks' : 'interceptions')}</small></em>
                </button>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
