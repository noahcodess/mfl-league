import { GROWTH_SHORT } from './growthRules.js';

// The offseason's steps, in order, with what each one does. The commissioner moves the league from one step to the next from his screen.
// The step just run is what's happening now (e.g. the re-signing window); the next one is up next.
export const OFFSEASON_STEPS = [
  ['Birthday & Farewell', GROWTH_SHORT],
  ['Re-signing', 'Expiring contracts end. Teams re-sign their own players before the market opens.'],
  ['Free agency', 'Trades open too. Anyone not re-signed is up for grabs: teams bid, players pick over 3 rounds.'],
  ['Draft', 'Rookies join the league. The draft is live on the Live tab, and you run it from the Commissioner Window.'],
  ['Training camp', 'Set depth charts before Week 1.'],
];

// The offseason's first step, right after the Craft Bowl (step -1): the season is official, then the next one starts.
export const HISTORY_STEP = ['History updates', 'The season that just ended is official: its champion, Commissioner\'s Cup, conference titles and records are saved to League History. Running it starts the next season.'];
