// The Rulebook's season rules: the calendar, the schedule, standings and tiebreakers, the playoffs, the award ceremony,
// the offseason steps and how injuries heal. From scheduleGen, tiebreak, playoffSeeds, advance_week/advance_playoffs,
// set_draft_order and the league clock. S: leagueSetting(key, fallback). Sections: { icon, title, rules: [text] }.
import { AWARDS } from './awardRank.js';

export const seasonRules = (S) => [
  { icon: '🗓️', title: 'The Calendar', rules: [
    'Weeks 1 to 12: the regular season.',
    'Week 13: the award ceremony.',
    'Week 14: the Quarterfinals. Week 15: the Semifinals. Week 16: the Craft Bowl.',
    'Anything after Week 12 is the postseason.',
    'Then the offseason, in order: Birthday & Farewell, Re-signing, Free agency, the Draft, Training camp. Then Week 1.',
    'Every game week, the award ceremony, each playoff round and each offseason step counts as one week (for injuries, trade request countdowns and uniform changes).',
  ] },
  { icon: '📋', title: 'The Schedule', rules: [
    '16 teams in 2 conferences of 8: the Overworld and the Nether.',
    'Every team plays once a week, 12 games: 7 in its conference (everyone once) and 5 against the other conference.',
    'Exactly 6 home and 6 away games, and never more than 3 home or 3 away in a row.',
    'No team plays another twice in a season.',
    'Teams with better records last season lean slightly toward playing each other across conferences.',
    'Rivalries are never forced onto the schedule. They just make better primetime games.',
    'Next season\'s schedule can be made once the Craft Bowl is played.',
  ] },
  { icon: '🏅', title: 'Standings and Tiebreakers', rules: [
    'Teams are ranked by record. Ties are broken in this order:',
    '1. Overall record. 2. Conference record. 3. Point differential.',
    '4. Wins against common opponents in the conference. 5. Wins against common opponents from the other conference.',
    '6. Points scored. 7. Points allowed. 8. A coin flip.',
    'A tie of three or more teams is split as a group: each step peels off whoever is ahead, and the rest go on to the next step.',
  ] },
  { icon: '🏆', title: 'The Playoffs', rules: [
    'The top 4 teams in each conference make it.',
    'Quarterfinals (Week 14): 1 plays 4 and 2 plays 3. The better seed is at home.',
    'Semifinals (Week 15): the two winners in each conference play for the conference title. The better seed is at home.',
    'Craft Bowl (Week 16): the two conference champions, at a neutral site.',
    'The Craft Bowl host stadium can\'t host again within 3 seasons, and a network can\'t air the Craft Bowl two seasons in a row.',
    'Every regular-season game has to be final, and the award ceremony done, before the playoffs start. Each round has to finish before the next is set.',
  ] },
  { icon: '🎖️', title: 'Awards', rules: [
    'Awarded every season at the Week 13 ceremony:',
    ...AWARDS.map((a) => `${a.icon} ${a.name}`),
    'The numbers rank a top 5 for each award, and the top 3 are the finalists. The commissioner can reorder and add to every list, and has to confirm the finalists before the ceremony.',
    'An award needs 3 finalists or none. An award with no finalists isn\'t given that season (the commissioner gets a warning first).',
    'Once the finalists are confirmed only the order of the top 3 can change, and once the show starts the awards are set.',
  ] },
  { icon: '🔄', title: 'The Offseason', rules: [
    'Birthday & Farewell: every player turns a year older, players grow or slow down, and some retire.',
    'Re-signing: coaches can re-sign their own players whose contracts ran out.',
    `Free agency: ${S('fa_rounds', 4)} rounds of offers for everyone left unsigned.`,
    'The Draft: 3 rounds, after free agency is finished.',
    'Training camp: the last step before Week 1.',
    'The commissioner has to approve or deny every deal waiting for approval before the league moves past re-signing or free agency.',
  ] },
  { icon: '🩹', title: 'Injuries', rules: [
    'An injured player can\'t play until he heals. His best backup starts.',
    'He heals one week at a time, and every week counts: game weeks, the award ceremony, playoff rounds and offseason steps. A long injury keeps healing through the offseason (the draft counts as a week, re-signing counts as a week).',
    'Day to day: he only misses the rest of the week he got hurt.',
    'Out for the season: he\'s back once the Craft Bowl week is over.',
    'Injured players show a badge on their team\'s roster and on their player card with when they\'re back.',
  ] },
  { icon: '🎨', title: 'Specialty Games', rules: [
    'Each coach picks 2 specialty games a season for his alternate uniforms.',
    'Specialty games are regular-season or playoff home games that haven\'t started yet.',
    'Each alternate jersey can only be used in one specialty game.',
  ] },
];
