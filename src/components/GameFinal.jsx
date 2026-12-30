// Below a final game: the Player of the Game (tap for his card), then the stat sheet in tabs: the score by quarter with the team totals, each team's
// players, and the scoring plays.
import { Loading } from './LoadingScreen.jsx';
import React, { useMemo } from 'react';
import Headshot from './Headshot.jsx';
import StarRating from './StarRating.jsx';
import Tabs from './Tabs.jsx';
import TeamCompare from './TeamCompare.jsx';
import BoxTables from './BoxTables.jsx';
import ScoringPlays, { LineScore } from './ScoringPlays.jsx';
import { useGameBox } from '../data/gameBox.js';
import { getAllPlayers } from '../data/players.js';
import { POSITION_NAMES } from '../data/positions.js';
import { openPlayerCard } from '../lib/playerCard.js';
import { playerOfGame } from '../lib/playerOfGame.js';

const say = (feat) => feat.charAt(0) + feat.slice(1).toLowerCase();   // "3 TOUCHDOWNS" is for the broadcast

export default function GameFinal({ game, home, away }) {
  const box = useGameBox(game.id, true, game.kind === 'preseason', home.id, away.id);
  const people = useMemo(() => Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), []);
  if (!box) return <Loading />;
  if (!box.result) return <p className="mt-none">No stats were saved for this game.</p>;
  const R = box.result, teams = { home, away }, side = (tid) => (tid === home.id ? 'home' : 'away');
  const potg = playerOfGame(box.rows, R.home_score > R.away_score ? home.id : away.id), star = potg && people[potg.player_id], team = potg && teams[side(potg.team_id)];
  const names = Object.fromEntries(box.rows.map((x) => [x.player_id, { id: x.player_id, name: people[x.player_id]?.name || 'Unknown', pos: people[x.player_id]?.position || '', side: side(x.team_id) }]));
  const players = Object.fromEntries(box.rows.map((x) => [x.player_id, x.stats])), sheet = (s) => ({ key: s, label: teams[s].name, render: () => <BoxTables players={players} names={names} side={s} /> });
  return (
    <>
      {star && (
        <button type="button" className="gf-potg" style={{ '--tc': team.color }} onClick={() => openPlayerCard(star)} title="Open his player card">
          <Headshot player={star} team={team} size={132} />
          <span className="gf-who"><small>🏆 Player of the Game</small><b>{star.name}</b><span>{POSITION_NAMES[star.position] || star.position}, {team.name}</span><StarRating value={star.stars} elite={star.elite} /></span>
          <span className="gf-feat"><b>{say(potg.feat)}</b><span>{potg.line.split(' · ').join(', ')}</span></span>
        </button>
      )}
      <div className="gsheet">
        <Tabs look="line" tabs={[
          { key: 'game', label: 'The game', render: () => <><LineScore result={R} teams={teams} />{R.teams && <TeamCompare stats={R.teams} teams={teams} />}</> },
          sheet('away'), sheet('home'),
          { key: 'scoring', label: 'Scoring plays', render: () => <ScoringPlays result={R} teams={teams} /> },
        ]} />
      </div>
    </>
  );
}
