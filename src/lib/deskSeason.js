// The Commissioner's Desk changes a little with the time of year: what two of its sections are called, and what opens first. Only a few spots on purpose, and the
// sections never move, so he always finds them in the same place.
import { currentPhase, currentWeek, offseasonStep, RESIGN_WINDOW, FA_WINDOW } from '../data/teams.js';

// games / trades: the section's name. opens: the tab Games starts on. signings: signings come before trades. settings: the tab Settings starts on.
export function deskSeason() {
  const base = { games: 'Games', opens: 'games', trades: 'Trades', signings: false, settings: 'rules' };
  if (currentPhase() === 'regular_season') return currentWeek() > 12 ? { ...base, games: 'Playoffs', opens: 'playoffs' } : base;
  const step = offseasonStep();
  if (step === 4) return { ...base, games: 'Preseason', opens: 'preseason' };
  const off = { ...base, games: 'Offseason schedule', opens: 'dates' };
  if (step === RESIGN_WINDOW) return { ...off, trades: 'Re-signings', signings: true };
  if (step === FA_WINDOW) return { ...off, trades: 'Signings & trades', signings: true, settings: 'draft' };
  return off;
}

// The league dates that already happened this season (rounds: free agency rounds run so far), so the list can start at what's next.
export function datesDone(rounds) {
  const step = offseasonStep(), season = currentPhase() === 'regular_season', at = season ? 9 : step === -1 ? 10 : step;
  return [at >= 1 && 'birthday', at >= 2 && 'resign', at >= 3 && 'resign_close', at >= 3 && 'fa_open', ...[1, 2, 3].map((n) => (at > 3 || (at === 3 && rounds >= n)) && `fa_round_${n}`),
    at >= 4 && 'draft', at >= 9 && 'camp', at >= 9 && 'season_start', (at === 10 || (season && currentWeek() > 8)) && 'trade_deadline', at === 10 && 'craft_bowl'].filter(Boolean);
}
