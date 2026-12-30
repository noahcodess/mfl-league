// The Rulebook's penalties: every flag the game engine throws (simFlags, simKicks, simOnside) and how it's enforced. Keep it in
// step with the engine. Each penalty: { name, on, yards, rule }.
export const penaltyBasics = (S) => [
  ...(Number(S('penalty_rate', 1)) === 0 ? ['The commissioner turned penalties off. The one flag left is delay of game, when a coach lets the play clock run out.'] : Number(S('penalty_rate', 1)) < 1 ? ['The commissioner asked for fewer flags than normal this season.'] : Number(S('penalty_rate', 1)) > 1 ? ['The commissioner asked for more flags than normal this season.'] : []),
  'A flagged play doesn\'t count: its yards and stats are wiped, and the penalty is enforced instead.',
  'Half the distance: no penalty can move the ball more than half the way to the goal line.',
  'Penalties stop the clock.',
  'The referee announces the foul, the player\'s number and team, the yards and what happens to the down.',
  'Players with low Discipline draw more flags.',
];

export const PENALTIES = [
  { name: 'False Start', on: 'Offense', yards: '5', rule: 'A blocker moves before the snap. Back 5 yards, replay the down. A loud crowd causes more of them against the visitors.' },
  { name: 'Offside', on: 'Defense', yards: '5', rule: 'A defender is across the line at the snap. Forward 5 yards, replay the down. If that reaches the line to gain, it\'s a 1st down.' },
  { name: 'Delay of Game', on: 'Offense', yards: '5', rule: 'The play clock hits 0 before the snap. Back 5 yards, replay the down. Can happen when the offense can\'t hear the call over the crowd.' },
  { name: 'Holding', on: 'Offense', yards: '10', rule: 'A blocker grabs a defender on a play that gained yards. Back 10 yards from the previous spot, replay the down.' },
  { name: 'Offensive Pass Interference', on: 'Offense', yards: '10', rule: 'A receiver pushes off on a pass of 8 or more air yards. Back 10 yards from the previous spot, replay the down.' },
  { name: 'Defensive Pass Interference', on: 'Defense', yards: 'Spot', rule: 'A defender grabs or hits a receiver while the ball is on its way, downfield. A spot foul: the ball moves to where it happened, and it\'s an automatic 1st down. It wipes out an interception, and it\'s declined if the play gained more. Officials don\'t see all of them.' },
  { name: 'Defensive Holding', on: 'Defense', yards: '5', rule: 'A defender hangs on to a receiver past the line, before the ball is thrown to him. Forward 5 yards and an automatic 1st down. Only enforced when the play gained less (otherwise it\'s declined).' },
  { name: 'Illegal Touching (Pass)', on: 'Offense', yards: 'Down', rule: 'A receiver who has been out of bounds, even if he was pushed, is the first to touch the pass. The catch doesn\'t count and the down is lost. The ball stays at the previous spot. Super rare.' },
  { name: 'Illegal Touching (Punt)', on: 'Kicking team', yards: '5', rule: 'A cover man who has been out of bounds is the first to touch the punt. The receiving team gets 5 yards from where he touched it.' },
  { name: 'Illegal Touching (Onside Kick)', on: 'Kicking team', yards: 'Spot', rule: 'The kicking team touches an onside kick before it goes 10 yards. The receiving team gets the ball at that spot.' },
];
