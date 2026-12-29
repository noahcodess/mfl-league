// Which league moment the Live tab shows right now, from the phase, the offseason step and the draft room.
// Offseason steps: -1 = History updates (the season just ended), 0 = Birthday & Farewell is next, 1 = it just happened, 2 = re-signing, 3 = free agency (draft night
// happens in here), 4 = draft done, training camp is next.

export const STAGES = {
  history: { icon: '📜', title: 'History updates', next: 'birthday' },
  birthday_soon: { icon: '🎂', title: 'Birthday & Farewell is coming', next: 'birthday' },
  birthday: { icon: '🎂', title: 'Birthday & Farewell', next: 'resign' },
  resign: { icon: '✍️', title: 'Re-signing', next: 'resign_close' },
  fa: { icon: '💰', title: 'Free agency', next: 'draft' },
  draft: { icon: '🏈', title: 'Draft night', next: 'camp' },
  camp: { icon: '🏟️', title: 'Preseason', next: 'season_start' },
  season: { icon: '🏟️', title: 'Regular season', next: 'trade_deadline' },
  awards: { icon: '🏅', title: 'Award Ceremony', next: 'playoffs' },
  playoffs: { icon: '🏆', title: 'Playoffs', next: null },
};

// draft = what useDraftLive says (the server decides when it's on). week: the league's saved week (13 = the award ceremony, its own moment; 14-16 = the playoffs).
export function liveStage({ phase, step, draft, week = 0 }) {
  if (draft?.open) return 'draft';
  if (phase === 'regular_season') return week >= 14 ? 'playoffs' : week > 12 ? 'awards' : 'season';
  return { '-1': 'history', 0: 'birthday_soon', 1: 'birthday', 2: 'resign', 3: 'fa' }[step] || 'camp';
}
