// Every league rule the commissioner can change on his Desk, in groups: what it's called, what it does, its normal value and how far it goes. The database checks the same limits
// (league_rule_ranges). kind: how it's shown and typed. opts: a few choices instead of a number. now: when a change starts to count.
import { money } from './format.js';

const n = (key, name, help, normal, lo, hi, kind = '', extra = {}) => ({ key, name, help, normal, lo, hi, kind, step: 1, ...extra });
const pick = (key, name, help, opts, normal = 1) => ({ key, name, help, normal, opts, kind: 'pick' });

export const RULE_GROUPS = [
  { title: 'Money and rosters', rules: [
    n('cap_limit', 'Salary cap', 'The most a team can pay its players in a season.', 4000000, 2000000, 12000000, 'cash', { step: 100000 }),
    n('max_roster', 'Roster size', 'The most players a team can have.', 45, 40, 60, 'players'),
  ] },
  { title: 'Trades', rules: [
    n('trade_last_week', 'Trade deadline', 'Trading closes after this week, unless you set a deadline date on the league dates.', 8, 3, 12, 'week'),
    n('trade_max_items', 'Trade size', 'The most players and picks each side can put in one trade.', 5, 1, 10, 'pieces'),
    n('untouchable_max', 'Untouchables', 'How many players a team can protect from trade offers.', 2, 0, 10, 'players'),
    n('trade_block_alert_stars', 'Trade block news', 'Every coach hears about it when a player this good goes on the block.', 3.5, 2, 5, 'stars', { step: 0.5 }),
    pick('bot_trade_edge', 'Trading with bots', 'How much a bot team has to win a trade by before it says yes.', [[1, 'Easier'], [1.08, 'Normal'], [1.2, 'Harder']], 1.08),
    n('bot_reply_max_seconds', 'Bot answers', 'The longest a bot team takes to answer an offer.', 360, 60, 3600, 'minutes', { step: 60 }),
  ] },
  { title: 'Free agency', rules: [
    n('fa_offers_r1', 'Bids in round 1', 'How many players each team can bid on.', 3, 1, 30, 'bids'),
    n('fa_offers_r2', 'Bids in round 2', 'The same, for round 2. Round 3 always lets a team fill its open spots.', 10, 1, 30, 'bids'),
  ] },
  { title: 'Players', rules: [
    n('regression_from_season', 'Older players slip', 'The first season players 25 and up can lose stars on their birthday.', 8, 1, 99, 'season'),
    n('retire_chance_26', 'Retiring at 26', 'The chance a 26-year-old retires on his birthday.', 0, 0, 1, 'chance', { step: 0.05 }),
    n('retire_chance_27', 'Retiring at 27', 'The same at 27. Everybody retires after that.', 0.2, 0, 1, 'chance', { step: 0.05 }),
    n('trade_request_angry_pct', 'Angry players ask out', 'The chance a player asks for a trade when he gets angry.', 90, 0, 100, '%', { step: 5 }),
    n('trade_request_unhappy_pct', 'Unhappy players ask out', 'The same, when he gets unhappy.', 15, 0, 100, '%', { step: 5 }),
    n('drip_cooldown', 'Wait between gear changes', 'How long a player waits before his gear or number can change again.', 2, 0, 12, 'weeks'),
  ] },
  { title: 'Games', note: 'A game keeps the rules it kicked off with.', rules: [
    n('quarter_minutes', 'Quarter length', 'Longer quarters mean more plays and more points.', 6, 4, 8, 'minute'),
    n('ot_start', 'Overtime starts at', 'The yard line each team gets the ball on.', 30, 15, 50, 'yard', { step: 5 }),
    pick('injury_rate', 'Injuries', 'How often players get hurt.', [[0, 'Off'], [0.5, 'Fewer'], [1, 'Normal'], [2, 'More']]),
    pick('special_teams_injuries', 'Injuries on kicks', 'If players can get hurt on kickoffs, punts, returns and field goals.', [[0, 'Off'], [1, 'On']], 0),
    pick('penalty_rate', 'Penalties', 'How often the refs throw a flag.', [[0, 'Off'], [0.5, 'Fewer'], [1, 'Normal'], [1.5, 'More']]),
    pick('crowd_rate', 'Home crowd', 'How much a loud crowd gets to the visiting team.', [[0, 'Off'], [0.5, 'Less'], [1, 'Normal'], [1.5, 'More']]),
  ] },
];
export const RULES = RULE_GROUPS.flatMap((g) => g.rules), RULE_KEYS = RULES.map((r) => r.key);

// What he types <-> what's saved (cash in millions, chances in %, answers in minutes).
const SCALE = { cash: 1e-6, chance: 100, minutes: 1 / 60 };
export const shown = (r, v) => +(v * (SCALE[r.kind] || 1)).toFixed(2);
export const saved = (r, v) => +(v / (SCALE[r.kind] || 1)).toFixed(4);
export const UNITS = { cash: 'million', chance: '%', minutes: 'min', minute: 'min', stars: '★', yard: 'yard line' };
// A value in words, like "$4.00M", "Week 8", "20%" or "Normal".
export function ruleText(r, v) {
  if (r.opts) return r.opts.find(([x]) => x === v)?.[1] || String(v);
  const x = shown(r, v); if (r.kind === 'cash') return money(v); if (r.kind === 'week') return `Week ${x}`; if (r.kind === 'season') return `Season ${x}`; if (r.kind === 'chance' || r.kind === '%') return `${x}%`;
  if (r.kind === 'yard') return x === 50 ? 'Midfield' : `The ${x}`; if (r.kind === 'minutes' || r.kind === 'minute') return `${x} minute${x === 1 ? '' : 's'}`; if (r.kind === 'stars') return `${x.toFixed(1)}★`;
  return `${x} ${x === 1 ? r.kind.replace(/s$/, '') : r.kind}`;
}
// Why a value can't be saved, or ''.
export function ruleError(r, v) {
  if (r.opts) return ''; if (!Number.isFinite(v) || v < r.lo || v > r.hi) return `${ruleText(r, r.lo)} to ${ruleText(r, r.hi)}`;
  return ['chance', 'stars'].includes(r.kind) || Math.abs(v - Math.round(v)) < 1e-6 ? '' : 'Whole numbers only';
}
