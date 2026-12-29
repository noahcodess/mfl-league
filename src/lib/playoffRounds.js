// The playoff rounds after the award ceremony (Week 13): which week each round is, its game kind and its name.
export const ROUNDS = [
  { week: 14, kind: 'quarterfinal', name: 'Quarterfinals', one: 'Quarterfinal', icon: '🏈' },
  { week: 15, kind: 'semifinal', name: 'Semifinals', one: 'Semifinal', icon: '🔥' },
  { week: 16, kind: 'craft_bowl', name: 'Craft Bowl', one: 'Craft Bowl', icon: '🏆' },
];
export const PLAYOFF_KINDS = ROUNDS.map((r) => r.kind);
export const isPlayoffGame = (g) => PLAYOFF_KINDS.includes(g?.kind);
export const roundOfWeek = (week) => ROUNDS.find((r) => r.week === week) || null;
export const roundOfGame = (g) => ROUNDS.find((r) => r.kind === g?.kind) || null;

// "Week 6" for a regular-season game, "Week 14 · Quarterfinal" for a playoff game (anything after Week 12 is the postseason).
export const gameWhen = (g) => { const r = roundOfGame(g); if (g?.kind === 'preseason') return 'Preseason'; return r ? `Week ${r.week} · ${r.one}` : `Week ${g?.week}`; };
// The short one for tight spots (broadcast intros): "Week 6" or "Quarterfinal".
export const gameWhenShort = (g) => (g?.kind === 'preseason' ? 'Preseason' : roundOfGame(g)?.one) || `Week ${g?.week}`;
// A week's full name: "Week 6", "Week 13 · Awards", "Week 14 · Quarterfinals", "Week 16 · Craft Bowl".
export const weekLabel = (week) => (week === 13 ? 'Week 13 · Awards' : roundOfWeek(week) ? `Week ${week} · ${roundOfWeek(week).name}` : `Week ${week}`);
