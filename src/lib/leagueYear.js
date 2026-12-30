// The league year as one line, and where the league is on it. at: the one that's on now (-1 and .5s: between two), next: the one after.
import { currentPhase, currentWeek, offseasonStep } from '../data/teams.js';

export const YEAR = ['Birthdays', 'Re-signing', 'Free agency', 'Draft', 'Preseason', 'Season', 'Awards', 'Quarterfinals', 'Semifinals', 'Craft Bowl', 'History'];

// The offseason step counts the next one to run, so the one that's on is the one before it (-1: the season just ended, only History is left; 4: the draft is over, so it's the preseason).
export function yearNow(week = 0) {
  const step = offseasonStep(), w = week || currentWeek() || 1, off = currentPhase() === 'offseason';
  const at = off ? (step === -1 ? 9.5 : step === 4 ? 4 : step - 1) : w <= 12 ? 5 : w - 7;
  return { at, next: Math.floor(at) + 1, week: w };
}
