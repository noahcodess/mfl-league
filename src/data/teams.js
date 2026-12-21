import { store } from './store.js';
import styles from './teamStyles.json';
import { logoFor } from './logos.js';

// Loads teams with their display colors. Reads from the store (live database copy when loaded).
const withStyle = (t) => ({ ...(styles[t.code] || { color: '#5b6478', accent: '#ffffff' }), ...t, color: t.color || styles[t.code]?.color || '#5b6478', accent: t.accent || styles[t.code]?.accent || '#ffffff', logo: t.logoUrl || logoFor(t.id) });

// Every team, A to Z by name. Lists that rank teams (standings, ratings, titles) sort themselves.
export function getTeams() {
  return store.league.teams.map(withStyle).sort((a, b) => a.name.localeCompare(b.name));
}

export function getConferences() {
  return ['Overworld', 'Nether'];
}

export function getTeam(id) {
  const t = store.league.teams.find((x) => x.id === id);
  return t ? withStyle(t) : null;
}

export function getTeamByCode(code) {
  const t = store.league.teams.find((x) => x.code === code);
  return t ? withStyle(t) : null;
}

export function capLimit() {
  return store.league.meta.capLimit;
}

export function currentSeason() {
  return store.league.meta.currentSeason;
}

// League calendar phase: 'offseason', 'regular_season' or 'playoffs'.
export function currentPhase() {
  return store.league.meta.phase || 'offseason';
}

// Game week of the regular season (0 before Week 1).
export const currentWeek = () => store.league.meta.currentWeek ?? 0;
export const awardsUntil = () => store.league.meta.awardsUntil ?? 3;   // last season's awards stay on the League tab through this week (-1: not shown)
// Test mode (the sandbox, green banner): every team is run by a bot coach and human coaches can't make moves. Leaving it ends that.
export const isTestMode = () => !!store.league.meta.testMode;

// The part of the year, shown above the week: 'Preseason' (after the draft: training camp and preseason games),
// 'Regular Season' (Weeks 1-12), 'Postseason' (Week 13 awards, 14-16 playoffs) or 'Offseason' (History updates to the draft).
export const phaseName = (week = currentWeek(), phase = currentPhase(), step = offseasonStep()) => (phase === 'offseason'
  ? (step === 4 ? 'Preseason' : 'Offseason') : week > 12 ? 'Postseason' : 'Regular Season');
// Moves 1 for every game week, award ceremony, playoff round and offseason step (injuries heal on it).
export const leagueClock = () => store.league.meta.leagueClock ?? 0;
// Any league setting by its key (cap_limit, untouchable_max...), with a fallback when it isn't set.
export const leagueSetting = (key, fallback) => store.league.meta.raw?.[key] ?? fallback;

// Which offseason step is up next (-1 = History updates, right after the Craft Bowl; 0 = Birthday & Farewell ... 4 = Training camp).
export function offseasonStep() {
  return store.league.meta.offseasonStep ?? 0;
}

// The step number is the NEXT step to run, so a window is open right after its step runs.
export const RESIGN_WINDOW = 2; // after Re-signing runs
export const FA_WINDOW = 3; // after Free agency runs
export const resignOpen = () => currentPhase() === 'offseason' && offseasonStep() === RESIGN_WINDOW;

export function leagueEvents() {
  return store.events || [];
}
