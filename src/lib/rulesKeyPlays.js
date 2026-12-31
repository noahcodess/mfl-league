// The Rulebook's key play rules (keyPlays, keyMoment, useKeyPlay, keyPlayGrade): when a coach calls his own plays, and how his calls are graded.
import { PLAY_CLOCK } from './simClock.js';

export const KEY_PLAY_RULES = { icon: '🔑', title: 'Key Plays', rules: [
  'On a key play, the coach of the team with the ball calls the play himself. The bot calls everything else. Defense never gets key plays.',
  'They come on the snaps with the most riding on them: how much the chance to win changes if it works or doesn\'t. That\'s most real 4th down choices, the 3rd downs that matter, a lot of a close 4th quarter, and most of overtime. Never in garbage time or in the no-huddle.',
  'The options are listed best first, the way his own staff sees it.',
  'Only player coaches get them, and only if the coach was on the MFL site during the game or the 10 minutes before it. The commissioner can switch them on or off for a team.',
  'A key play can\'t be skipped. The game waits until the coach makes his call or the play clock runs out, and what he picks decides everything after it.',
  `The coach gets 10 options and the whole play clock (${PLAY_CLOCK} seconds). There are always at least 2 runs and 2 passes.`,
  'Call it before the play clock hits 0 and the ball is always snapped in time, no matter how late the call is. With about 10 seconds left it\'s a normal play. With less, the offense hurries out of the huddle, and with a second or two it goes straight to the line.',
  'To make that work, the play clock can slow down after a late call, but never below half speed. A called key play can never be flagged for delay of game.',
  'If the play clock hits 0 with no call, it\'s a delay of game: 5 yards, and the bot calls the next play. Miss two in a row and the bot takes over until the coach turns key plays back on.',
  'Punts are an option on 4th down only. A field goal is an option from 69 yards or closer, on 4th down or the last seconds of a half.',
  'Every key play a coach calls himself is graded after the game: how much it helped his chance to win, whether it did its job, and on 4th down whether it was the right idea. Letting the play clock run out is a zero. The grades count toward Coach of the Year, and only the commissioner can see a coach\'s success rate.',
  'A coach can turn key plays off for the whole game with the checkbox in his coaching room (not while one is waiting on him), or let the bot call just one.',
] };
