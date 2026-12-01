// Games played and snaps for a saved game: every starter gets the game and his side's plays (offense: his team's plays,
// defense: the other team's), so League History counts linemen who never allowed a sack and anyone else without a stat.
// players: { id: stats } from the engine; lineups: { home, away }; teams: the engine's team totals ({ home: { plays } }).
export function withSnaps(players, lineups, teams) {
  const out = Object.fromEntries(Object.entries(players || {}).map(([id, s]) => [id, { ...s, gp: 1 }]));
  for (const side of ['home', 'away']) {
    const other = side === 'home' ? 'away' : 'home', l = lineups?.[side];
    const give = (slots, plays) => (slots || []).forEach(({ player }) => {
      if (!player) return;
      const row = (out[player.id] ||= { gp: 1 });
      row.snaps = (row.snaps || 0) + (plays || 0);
    });
    give(l?.offense, teams?.[side]?.plays);
    give(l?.defense, teams?.[other]?.plays);
  }
  return out;
}
