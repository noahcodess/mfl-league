// The Rulebook's game rules, in plain words, straight from how the game engine plays (simGame, simDrive, simClock,
// simKicks, simOnside, simOvertime, simKickTeams, stadiumPulse, simInjury). Keep it in step with the engine: when a game
// rule changes, change it here too. Sections: { icon, title, rules: [text] }.
import { PLAY_CLOCK } from './simClock.js';
import { QUARTER_SECONDS } from './simGame.js';

const QMIN = QUARTER_SECONDS / 60;

export const gameRules = (S) => [
  { icon: '🏟️', title: 'The Game', rules: [
    `Four quarters of ${QMIN} minutes each on the game clock.`,
    'Each side plays 10 players at a time: 10 on offense, 10 on defense, 10 on every kicking unit.',
    'A coin toss decides who receives the opening kickoff. The team that received first kicks off to start the second half.',
    'Games can\'t end in a tie. A tie after four quarters goes to overtime.',
    'The same game seed always plays out the exact same game, so a replay never changes the result.',
  ] },
  { icon: '🔢', title: 'Scoring', rules: [
    'Touchdown: 6 points.',
    'Extra point: 1 point, kicked from 33 yards.',
    'Two-point try: 2 points, one play from the 3-yard line.',
    'Field goal: 3 points.',
    'Safety: 2 points for the defense, and the team that gave it up free kicks from its own 20.',
    'Touchdown celebrations are just for show: 10 solo and 4 with teammates (chest bump, bowling, row the boat, team photo), and a game rarely shows the same one twice.',
    'After a first down, players usually make a quick signal (a point, a high five, two taps on the helmet). Bigger moments get bigger ones, and a first down that wins the game can get a touchdown celebration. Unhappy players never celebrate a first down. Sacks, takeaways, big stops and big kicks have their own.',
    'Touchdowns can come on runs, catches, kickoff returns, punt returns, interception returns and fumble returns.',
  ] },
  { icon: '⬇️', title: 'Downs', rules: [
    'The offense gets 4 downs to gain 10 yards. Gain them and it\'s a new 1st down.',
    'Inside the 10, it\'s 1st and goal.',
    'Fail on 4th down and the other team takes over at that spot (turnover on downs).',
    'On 4th down the coach decides: go for it, kick a field goal, or punt.',
  ] },
  { icon: '⏱️', title: 'Game Clock', rules: [
    `The play clock is ${PLAY_CLOCK} seconds and starts at the whistle. If it hits 0 before the snap, it's delay of game.`,
    'The clock keeps running after a run, a completed catch, a sack and a kneel-down.',
    'The clock stops after an incomplete pass, a score, a turnover, a change of possession, a penalty and a timeout.',
    'Out of bounds stops the clock only in the last 2 minutes of the 2nd and 4th quarters. Before that the clock keeps running.',
    'A first down does not stop the clock.',
    'After a stoppage, the clock starts again on the next snap.',
    'If a quarter ends on a touchdown, the try after it still happens.',
  ] },
  { icon: '⚠️', title: 'Two-Minute Warning', rules: [
    'There is a two-minute warning in the 2nd and 4th quarters, never in overtime.',
    'If the clock is running between plays, it stops at exactly 2:00 and the warning happens right there. The next snap starts the clock again.',
    'If a play is snapped before 2:00 and the clock passes 2:00 during it, the warning happens as soon as that play is dead (so it can read 1:54).',
    'The clock is stopped after the warning, and the play clock starts fresh.',
  ] },
  { icon: '🛑', title: 'Timeouts', rules: [
    'Each team gets 3 timeouts per half. Unused timeouts don\'t carry over: both teams get 3 again at halftime.',
    'In overtime each team gets 1 timeout per overtime period.',
    'A timeout stops the clock right away.',
    'Both coaches can call their own timeouts live during a game from the game page. Bot coaches call theirs on their own.',
  ] },
  { icon: '🙌', title: 'Spikes and Kneel-Downs', rules: [
    'Spike: the quarterback throws it into the ground to stop the clock. It counts as an incomplete pass and uses a down.',
    'Kneel-down: the quarterback takes a knee to run the clock. It loses 1 yard and the clock keeps running.',
  ] },
  { icon: '🦶', title: 'Kickoffs', rules: [
    'Kickoffs are from the kicking team\'s 35 (after a safety, a free kick from the 20).',
    'After a touchdown (and its try) or a field goal, the scoring team kicks off.',
    'A kickoff through the end zone is a touchback: ball at the 25.',
    'A kickoff that goes out of bounds: ball at the 40.',
    'Everyone runs on kickoffs (college style). The kicker is the last man who can save a return touchdown.',
  ] },
  { icon: '🎯', title: 'Onside Kicks', rules: [
    'The kicking team can\'t touch the ball until it has gone 10 yards. The receiving team can touch it any time.',
    'If the kicking team touches it before 10 yards, it\'s illegal touching: the receiving team gets the ball at that spot.',
    'The kicking team recovers about 7 to 10% of onside kicks, moved a little by the kicker\'s accuracy and the hands on each side. The score never changes the odds.',
    'No onside kick on a free kick after a safety.',
    'Whoever recovers it goes down with it. Nobody runs an onside kick back.',
  ] },
  { icon: '🏈', title: 'Punts', rules: [
    'A punt into the end zone is a touchback: ball at the 20.',
    'The returner can fair catch it (no return, ball where he caught it) or return it.',
    'A good punt can be downed inside the 20 by the coverage team.',
    'A shanked punt goes short and out of bounds.',
    'The team\'s kicker punts too. There is no separate punter.',
  ] },
  { icon: '🥅', title: 'Field Goals and Extra Points', rules: [
    'Field goal distance is the yard line plus 17 (10 for the end zone, 7 for the snap and hold).',
    'A missed field goal: the other team gets the ball at the spot of the kick or its own 20, whichever is better for it.',
    'Kick Power sets a kicker\'s range: a perfect leg makes about 3 in 4 from 60, about 1 in 10 from 65, a prayer from 69, and nothing past that.',
    'Kick Accuracy barely matters up close and matters more with every yard past 35.',
    'A visiting kicker in a loud stadium is a little shakier.',
  ] },
  { icon: '🔁', title: 'Turnovers', rules: [
    'Interception: the defense returns it, and can score. An interception in its own end zone is a touchback at the 20.',
    'Fumble: whoever recovers it gets the ball, and the defense can return it for a touchdown.',
    'Ball security against hit power decides fumbles.',
  ] },
  { icon: '♾️', title: 'Overtime', rules: [
    'College-style overtime with no game clock. One coin toss decides who goes first, and the first team switches every overtime.',
    'OT1: each team gets one possession starting at the other team\'s 30. A touchdown gets a normal try (kick or two).',
    'OT2: same possessions, but a touchdown must go for two.',
    'OT3 and on: each overtime is one two-point try per team. Keep going (OT4, OT5...) until someone leads. There is no limit.',
    'If the team going second takes the lead with a touchdown, the game ends right there with no try.',
    'If the defense scores on the first possession, the game is over.',
  ] },
  { icon: '🔑', title: 'Key Plays', rules: [
    'On a key play, the coach of the team with the ball calls the play himself. The bot calls everything else. Defense never gets key plays.',
    'They come on 3rd and 4th downs in close games (mostly past midfield), on most plays late in a close 4th quarter, and on most plays in overtime. Never in garbage time.',
    'Only player coaches get them, and only if the coach was on the MFL site during the game or the 10 minutes before it. The commissioner can switch them on or off for a team.',
    `The coach gets 10 options and the whole play clock (${PLAY_CLOCK} seconds). There are always at least 2 runs and 2 passes.`,
    'If the play clock hits 0, it\'s a delay of game: 5 yards, and the bot calls the next play. Miss two in a row and the bot takes over until the coach turns key plays back on.',
    'Punts are an option on 4th down only. A field goal is an option from 69 yards or closer, on 4th down or the last seconds of a half.',
    'A coach can turn key plays off for a game, or let the bot call just one.',
  ] },
  { icon: '👥', title: 'Who Plays', rules: [
    'Starters come from the depth chart. The best backup at that spot fills in when a starter can\'t play.',
    'Injured players sit until they heal. Players holding out over a trade request never play, not even if someone gets hurt.',
    'A team with nobody healthy at a spot uses an emergency sub.',
    'No kicker on the roster means an emergency kicker: a backup who has never kicked, and he\'s bad at it.',
    'Kicking units are picked by ratings: fast, sure tacklers cover kicks, good blockers block on returns, the fastest, shiftiest player returns them (never a lineman).',
    'A coach can pick his own returner on the Roster page, under Special teams. That player returns both kickoffs and punts. If he\'s hurt or holding out, the best one left takes over.',
    'A quarterback never plays on special teams.',
    'There is no fatigue between plays: every snap starts fresh.',
  ] },
  { icon: '📣', title: 'Home Field and the Crowd', rules: [
    'The home crowd only matters when the visiting team has the ball.',
    'A loud crowd can cause false starts, delay of game, receivers running the wrong route and slightly shakier kicks.',
    'When the crowd causes a false start or delay of game, it feeds on it: the next snap is almost always at least as loud (unless the home fans have given up on the game).',
    'The crowd is louder on big downs (3rd and long, 4th down, late in a close game, the red zone, overtime), in rivalry and color games, and when the home team has momentum.',
    'Momentum is hidden. It swings on big plays and nudges every player\'s ratings a little (about 1.5 points either way).',
  ] },
  { icon: '🩹', title: 'Injuries in a Game', rules: [
    S('special_teams_injuries', 0) ? 'Players can get hurt on special teams plays too.' : 'Nobody can get hurt on a special teams play: kickoffs, punts, returns, field goals and extra points.',
    'After every play a few players who took a hit (and sometimes one who didn\'t) have a tiny chance of getting hurt. About 1 injury every 3 games across both teams.',
    'Toughness matters most, then age (21-year-olds bounce back, 26 and 27 break down), then Durability.',
    'Some injuries (cramps, a stinger, a bruise) can heal during the game, and the player may come back in.',
  ] },
];
