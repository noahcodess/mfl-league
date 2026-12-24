// The run half of the playbook: every run concept in every formation it can come out of (about 130 runs), all drawn up
// for a QB, RB, TE, 2 WRs and 5 linemen. A concept sets
// the gap (inside/outside/sneak), its feel (yds: a small head start, var: boom-or-bust, fool: how much it freezes the
// linebackers) and when coaches love it (tags). The formation adds its own small push. Ratings still decide the play.
import { FORMATIONS } from './playbookFormations.js';

const UNDER = ['singleback', 'tight', 'twins', 'hback', 'pistol'];
const GUN = ['shotgun', 'gun_wing', 'gun_trips', 'gun_bunch'];
const FB = ['hback', 'gun_wing'];   // the tight end leads the way, like a fullback would
// [name, sub, tags, { yds, var, fool, vsRush, option }, formations, scheme fit]
// tags: short (short yardage), red (red zone), goal (goal line), clock (killing clock), long (passing downs), hurry
const CONCEPTS = [
  ['Inside Zone', 'inside', '', { var: 1 }, [...UNDER, 'shotgun', 'gun_trips', 'gun_bunch'], { zone_run: 1.5, balanced: 1.1 }],
  ['Split Zone', 'inside', 'clock', { yds: 0.1, var: 0.95 }, ['singleback', 'twins', 'pistol', 'shotgun'], { zone_run: 1.6 }],
  ['Outside Zone', 'outside', '', { var: 1.15 }, [...UNDER, 'shotgun'], { zone_run: 2 }],
  ['Stretch', 'outside', 'clock', { yds: -0.1, var: 1.2 }, UNDER, { zone_run: 1.7, balanced: 1.1 }],
  ['Duo', 'inside', 'clock short', { yds: 0.25, var: 0.8 }, ['singleback', 'twins', 'hback', 'tight', 'pistol'], { ground_pound: 1.7, balanced: 1.1 }],
  ['Power O', 'inside', 'short red clock goal', { yds: 0.35, var: 0.85 }, [...FB, 'singleback', 'pistol', 'jumbo'], { ground_pound: 2 }],
  ['Counter', 'inside', 'red', { yds: -0.1, var: 1.3, fool: 0.6 }, ['singleback', 'hback', 'pistol', 'shotgun', 'twins'], { ground_pound: 1.4, balanced: 1.2 }],
  ['Iso', 'inside', 'short goal', { yds: 0.3, var: 0.75 }, [...FB, 'jumbo'], { ground_pound: 1.6 }],
  ['Dive', 'inside', 'short goal', { yds: 0.1, var: 0.6 }, [...UNDER, 'jumbo'], { ground_pound: 1.3 }],
  ['Trap', 'inside', '', { var: 1.25, fool: 0.4 }, ['singleback', 'hback', 'shotgun', 'pistol'], { balanced: 1.2, west_coast: 1.1 }],
  ['Draw', 'inside', 'long', { yds: -0.2, var: 1.35, vsRush: 0.9 }, [...GUN, 'singleback'], { air_raid: 1.6, west_coast: 1.3, vertical: 1.2 }],
  ['Delay', 'inside', 'long', { yds: -0.2, var: 1.3, vsRush: 0.7 }, ['shotgun', 'gun_trips', 'gun_bunch'], { air_raid: 1.5 }],
  ['Toss Sweep', 'outside', 'red', { yds: 0.05, var: 1.4 }, [...FB, 'singleback', 'twins'], { balanced: 1.2, ground_pound: 1.2 }],
  ['Lead Toss', 'outside', 'red goal', { yds: 0.15, var: 1.25 }, [...FB, 'jumbo'], { ground_pound: 1.5 }],
  ['Pitch', 'outside', '', { var: 1.5 }, ['singleback', 'twins', 'hback', 'pistol', 'shotgun'], { zone_run: 1.4, balanced: 1.1 }],
  ['Read Option', 'inside', 'red', { var: 1.3, fool: 0.5, option: true }, ['shotgun', 'pistol', 'gun_trips'], { zone_run: 1.4, vertical: 1.2, air_raid: 1.1 }],
  ['Speed Option', 'outside', '', { var: 1.5, option: true }, ['shotgun', 'pistol'], { zone_run: 1.3 }],
  ['Wham', 'inside', '', { yds: 0.15, var: 1, fool: 0.3 }, ['singleback', 'twins', 'hback'], { ground_pound: 1.3, zone_run: 1.2 }],
  ['Buck Sweep', 'outside', 'red', { yds: 0.1, var: 1.25 }, ['pistol', 'shotgun', 'singleback', 'gun_wing'], { ground_pound: 1.4, zone_run: 1.2 }],
  ['Pin and Pull', 'outside', 'clock', { yds: 0.1, var: 1.2 }, ['singleback', 'tight', 'pistol', 'shotgun'], { zone_run: 1.6 }],
  ['Zone Counter', 'inside', '', { yds: -0.05, var: 1.25, fool: 0.5 }, ['pistol', 'shotgun', 'gun_trips'], { zone_run: 1.4 }],
  ['Belly', 'inside', 'short', { yds: 0.15, var: 0.85 }, ['singleback', 'hback', 'pistol', 'tight'], { ground_pound: 1.4, balanced: 1.1 }],
  ['Sprint Draw', 'outside', 'long', { yds: -0.1, var: 1.35, vsRush: 0.7 }, ['singleback', 'pistol', 'twins'], { west_coast: 1.2, vertical: 1.2 }],
  ['Crunch', 'inside', 'short goal', { yds: 0.25, var: 0.8, fool: 0.2 }, ['hback', 'tight', 'singleback', 'jumbo'], { ground_pound: 1.6 }],
  ['Dart', 'inside', '', { yds: 0.05, var: 1.15, fool: 0.3 }, ['shotgun', 'pistol', 'gun_trips', 'gun_wing'], { air_raid: 1.3, zone_run: 1.2, balanced: 1.1 }],
  ['Power Read', 'outside', 'red', { yds: 0.05, var: 1.35, fool: 0.4, option: true }, ['shotgun', 'pistol', 'gun_wing'], { zone_run: 1.5, ground_pound: 1.2 }],
  // the quarterback carries it (qb) or a receiver does, coming across in motion before the snap (carrier): a change-up, not a staple
  ['QB Draw', 'inside', 'long', { yds: -0.1, var: 1.35, vsRush: 0.9, qb: true }, ['shotgun', 'gun_trips', 'gun_bunch'], { air_raid: 1.3 }],
  ['QB Power', 'inside', 'short red goal', { yds: 0.15, var: 0.95, qb: true }, ['shotgun', 'gun_wing', 'pistol'], { ground_pound: 1.2 }],
  ['QB Sweep', 'outside', 'red', { var: 1.4, qb: true }, ['shotgun', 'gun_wing', 'gun_trips'], { zone_run: 1.2 }],
  ['Jet Sweep', 'outside', '', { yds: 0.1, var: 1.5, fool: 0.4, carrier: 'WR2' }, ['shotgun', 'pistol', 'gun_wing', 'singleback'], { zone_run: 1.4, air_raid: 1.2 }],
  ['End Around', 'outside', '', { yds: -0.2, var: 1.7, fool: 0.7, carrier: 'WR1' }, ['shotgun', 'singleback', 'pistol'], { balanced: 1.1, vertical: 1.2 }],
  ['Crack Toss', 'outside', '', { var: 1.45 }, ['gun_trips', 'gun_bunch', 'twins', 'shotgun'], { air_raid: 1.2, vertical: 1.2 }],
];

export const RUNS = [
  { name: 'QB Sneak', sub: 'sneak', tags: ['short', 'goal'], form: 'jumbo', formName: '', mods: { yds: 0, var: 0.6 }, fit: {} },
  ...CONCEPTS.flatMap(([name, sub, tags, mods, forms, fit]) => [...new Set(forms)].filter((f) => FORMATIONS[f] && FORMATIONS[f].run > -5).map((f) => ({
    name: `${FORMATIONS[f].name} ${name}`, concept: name, sub, tags: tags ? tags.split(' ') : [], form: f, mods, fit,
  }))),
];
