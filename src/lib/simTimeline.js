// Every spot the league can be in, in order, for "Sim to" in TEST mode: the offseason, 12 weeks, the award show, the playoffs, then History updates. rank() puts any two of them in order, across seasons.
export const SPOTS = [
  ['bday', 'Birthday & Farewell'], ['resign', 'Re-signing'], ['fa', 'Free agency'], ['draft', 'The draft'], ['camp', 'Preseason'],
  ...Array.from({ length: 12 }, (_, i) => [`w${i + 1}`, `Week ${i + 1}`]), ['w13', 'Award show'], ['w14', 'Quarterfinals'], ['w15', 'Semifinals'], ['w16', 'Craft Bowl'], ['over', 'History updates'],
];
const at = Object.fromEntries(SPOTS.map(([k], i) => [k, i]));
export const spotName = (key) => SPOTS[at[key]]?.[1] || key;
export const rank = (season, key) => season * 100 + at[key];

// Where the league is right now, from its settings. Step 1 (the birthday just happened) counts as still being there, and once every free agency round is done the draft is up.
export function spotOf({ phase, step, week, season, faRound, faRounds }) {
  if (phase === 'regular_season') return { season, key: `w${Math.min(16, Math.max(1, week || 1))}` };
  const key = step === -1 ? 'over' : step <= 1 ? 'bday' : step === 2 ? 'resign' : step === 3 ? (faRound >= faRounds ? 'draft' : 'fa') : 'camp';
  return { season, key };
}
// Everywhere you can still go in a season, given where it is now.
export const ahead = (now, season) => SPOTS.filter(([k]) => rank(season, k) > rank(now.season, now.key));
