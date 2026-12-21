// The team records in League History: which ones there are ([key, name]) and how each number reads.
export const TEAM_GAME = [['pts', 'Most points in a game'], ['margin', 'Biggest win'], ['yds', 'Most total yards in a game'], ['pyds', 'Most passing yards in a game'], ['ryds', 'Most rushing yards in a game']];
export const TEAM_SEASON = [['wins', 'Most wins in a season'], ['pf', 'Most points in a season'], ['pa', 'Fewest points allowed in a season'], ['diff', 'Best point differential'],
  ['yds', 'Most total yards in a season'], ['sackrate', 'Fewest sacks allowed per play']];

export function teamRecordValue(key, r, scope) {
  if (key === 'sackrate') return `${Number(r.v).toFixed(2)}%`;
  if (key === 'margin') return `+${r.v}`;
  if (key === 'diff') return `${r.v > 0 ? '+' : ''}${r.v}`;
  return Number(r.v).toLocaleString() + (scope === 'game' && key !== 'pts' ? ' yds' : '');
}
