import { store } from './store.js';
import { currentSeason, currentPhase, offseasonStep, getTeamByCode } from './teams.js';
import { DEMO } from './demo.js';

// The next draft: this season's until it's held in the offseason, then next season's.
export const nextDraftSeason = () => (currentPhase() === 'offseason' && offseasonStep() <= 3 ? currentSeason() : currentSeason() + 1);

// Loads the draft picks a team owns, oldest season first. Spent picks (drafts already held) drop off; every team gets a
// new 1st, 2nd and 3rd each season.
export function getPicks(teamId) {
  const from = nextDraftSeason();
  return store.league.picks
    .filter((p) => p.ownerId === teamId && p.season >= from)
    .sort((a, b) => a.season - b.season || a.round - b.round);
}

// A pick's real number in the draft (1 to 48) once it's decided: after Week 12 for teams that missed the playoffs, after the Craft Bowl for everybody else. null until then.
export function pickNumber(pick) {
  const team = getTeamByCode(pick.originalCode), slot = DEMO && pick.season === nextDraftSeason() ? (team?.id.charCodeAt(0) * 7 + team?.id.charCodeAt(1)) % 16 + 1 : store.league.pickOrder?.[`${pick.season}-${team?.id}`];
  return slot ? (pick.round - 1) * 16 + slot : null;
}
