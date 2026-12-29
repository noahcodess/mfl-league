// What just happened, for the booth: the big word that takes over the tips for a few seconds (SACK, INTERCEPTION, TOUCHDOWN, FLAG...). It only ever fires at the
// moment everybody watching can see it, never before. Returns { id, word, line, tone } or null. tone: 'good' points or a big gain, 'bad' a turnover or a sack, 'flag', 'info'.
import { nick } from './boothTips.js';

const TONE = { SACK: 'bad', OVERTHROWN: 'bad', UNDERTHROWN: 'bad', '2-PT FAILED': 'bad', INTERCEPTION: 'bad', FUMBLE: 'bad', 'TURNOVER ON DOWNS': 'bad', SAFETY: 'bad', 'NO GOOD': 'bad', 'BATTED DOWN': 'bad', 'TIPPED AT THE LINE': 'bad' };

// x: { i, play, over (the whistle's gone), scoring (the touchdown or field goal is up on the scoreboard), g (what kind of score), flag, called (the referee's announcement), hurt (player), tout ({ team, left }), warn (the two-minute warning) }.
export function flashOf({ i, play, over, scoring, score, flag, called, hurt, tout, warn }) {
  if (!play) return null; const r = play.result || {}, make = (word, line, tone) => ({ id: `${i}${word}`, word, line: line || '', tone: tone || TONE[word] || 'good' });
  if (warn) return make('TWO-MINUTE WARNING', '', 'info');
  if (hurt) return make('INJURY', `${hurt.name} is down.`, 'flag');
  if (tout) return make('TIMEOUT', `${nick(tout.team)}. ${tout.left ? `${tout.left} left` : 'That was their last one'}.`, 'info');
  if (called) return make('FLAG', called, 'flag');
  if (scoring) return make(score === 'td' ? (['PICK SIX', 'KICK RETURN TD', 'PUNT RETURN TD'].includes(play.headline) ? play.headline.replace('TD', 'TOUCHDOWN') : 'TOUCHDOWN') : 'FIELD GOAL', play.text);
  if (flag && !over) return make('FLAG', '', 'flag');
  if (!over) return null;
  if (play.headline && play.headline !== 'FLAG') return make(play.headline, play.text);
  if (play.flagged || play.kind === 'penalty' || play.noStats) return null;
  if (r.gain >= 20) return make(`${r.gain}-YARD GAIN`, play.text);
  if (play.before.down === 4 && r.firstDown) return make('FOURTH DOWN CONVERTED', play.text);
  return play.events.some((e) => e.type === 'catch' && e.catchType === 'diving') ? make('DIVING CATCH', play.text) : null;
}
