// A game's box score in one block (the quick sim's result and the test lab): the team totals, then each team's players.
// game: a result from the engine. names: { playerId: { id, name, pos, side } }. teams: { home, away } team records.
import React, { useState } from 'react';
import BoxTables from './BoxTables.jsx';
import TeamCompare from './TeamCompare.jsx';

export default function BoxScore({ game, names, teams }) {
  const [side, setSide] = useState('away');
  return (
    <div className="gsheet">
      <TeamCompare stats={game.teams} teams={teams} />
      <div className="swt">{['away', 'home'].map((k) => <button key={k} className={side === k ? 'on' : ''} onClick={() => setSide(k)}>{teams[k].name}</button>)}</div>
      <BoxTables players={game.players} names={names} side={side} />
    </div>
  );
}
