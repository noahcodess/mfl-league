// The preseason's numbers for the Live tab: is the schedule out, which games are set, when Week 1 kicks off, and what the commissioner still has to do.
import { useSeasonGames, WINDOWS } from './games.js';
import { useSchedule, whenText } from './schedule.js';
import { currentSeason } from './teams.js';
import { links } from '../lib/router.js';

export const PRESEASON_MAX = 10;   // the server stops at the same number (create_preseason_game)
// Broadcast windows as our own menu wants them (Menu.jsx).
export const WINDOW_OPTIONS = [{ value: '', label: 'Any broadcast' }, ...WINDOWS.map(([value, label, net]) => ({ value, label, note: net || 'FOX or CBS' }))];

// Null while loading.
export function usePreseason(teamId) {
  const games = useSeasonGames(currentSeason()), dates = useSchedule(currentSeason());
  if (!games || !dates) return null;
  const pre = games.filter((g) => g.kind === 'preseason'), one = games.filter((g) => g.kind === 'regular' && g.week === 1), made = games.some((g) => g.kind === 'regular');
  const start = dates.find((d) => d.kind === 'season_start')?.at || one.map((g) => g.starts_at).filter(Boolean).sort()[0] || null;
  // the Week 1 game to show off: the coach's own, or the biggest one on TV
  const opener = one.find((g) => g.home === teamId || g.away === teamId) || ['sun_night', 'mon_night', 'thu_night', 'sat_night'].map((w) => one.find((g) => g.prime === w)).find(Boolean) || one[0] || null;
  const todo = [
    !made && { text: `Make the Season ${currentSeason()} schedule`, note: '96 games in one click', to: links.deskSchedule },
    made && !one.some((g) => g.prime) && { text: 'Pick who plays in prime time', note: 'One button does every week', to: links.deskSchedule },
    !start && { text: 'Put a date on Week 1', note: 'Schedule, League calendar', to: links.deskSchedule },
    { text: 'Go over the league rules and settings', note: 'Offseason tab', to: links.deals },
    { text: 'Start the season', note: made ? 'Run Training camp when you\'re ready' : 'The schedule has to be made first', to: links.deals },
  ].filter(Boolean);
  return { pre, played: pre.filter((g) => g.status === 'final').length, made, start, startText: start && whenText(start), opener, todo };
}
