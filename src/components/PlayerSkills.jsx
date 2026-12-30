import { Loading } from './LoadingScreen.jsx';
import React from 'react';
import AttributeBars from './AttributeBars.jsx';
import { usePlayerAttributes } from '../data/attributes.js';
import { strengthsAndWeaknesses } from '../lib/strengths.js';
import { STYLES } from '../lib/attributeDefs.js';

// The skills part of a player page, short enough to see in one look: what kind of player he is and where he ranks, his strengths and weaknesses as
// tags, then every rating as one thin row.
export default function PlayerSkills({ player, potential }) {
  const { ratings, peaks, ceilings, style, rank, loaded } = usePlayerAttributes(player, potential);
  if (!loaded) return <Loading />;
  if (!ratings) return null;
  const { strengths, weaknesses } = strengthsAndWeaknesses(player.position, ratings);
  return (
    <div className="psk">
      <div className="psk-top">
        <b>{STYLES[player.position]?.[style] || 'All-around'}</b>
        {rank && <><span><b>#{rank.pos_rank}</b> {player.position}</span><span><b>#{rank.overall_rank}</b> in the league</span></>}
      </div>
      {strengths.length + weaknesses.length > 0 && (
        <ul className="psk-tags">
          {strengths.map((s) => <li key={s} className="good" title="Strength">{s}</li>)}
          {weaknesses.map((w) => <li key={w} className="bad" title="Weakness">{w}</li>)}
        </ul>
      )}
      <AttributeBars position={player.position} ratings={ratings} ceilings={ceilings} peaks={peaks} title={null} />
    </div>
  );
}
