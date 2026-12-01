import React from 'react';
import StoryBoard from './StoryBoard.jsx';
import StoryBanner from './StoryBanner.jsx';

// The side slot for League History graphics on the broadcast (storyPlan decides which snaps get one): the "playing today"
// leaderboard or the big record/milestone banner. It comes in before the snap and stays a few seconds into the play,
// then slides back out. Hidden while anything covers the field (a break, a replay, a cutscene).
export function sideWindow(x, pace) {
  if (!x || !pace) return null;
  return x.type === 'board' ? [0.6, pace.T0 + 2.6] : [0.5, pace.T0 + 3.2];
}

export default function StorySide({ x, pace, bt, live, bc, teams, playerOf, people, n }) {
  const w = sideWindow(x, pace);
  if (!live || !w || bt <= w[0] || bt >= w[1]) return null;
  const out = bt > w[1] - 0.55, team = teams[x.side];
  return x.type === 'board'
    ? <StoryBoard key={`sb${n}`} x={x} bug={bc.bug} gold={bc.gold} team={team} playerOf={playerOf} people={people} out={out} />
    : <StoryBanner key={`sn${n}`} x={x} bug={bc.bug} gold={bc.gold} team={team} people={people} out={out} />;
}
