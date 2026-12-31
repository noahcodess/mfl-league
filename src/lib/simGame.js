// Plays a whole game. Give it two game-day lineups and a seed and it runs every snap (regulation, then college overtime if
// tied). createGame + stepGame run it one snap at a time (a live broadcast); playGame runs it all at once (Quick Sim, the
// Sim Lab). The same seed always plays the exact same game. Nothing here draws anything.
import { dice, other, val, mix } from './simCore.js';
import { scrimmage, doKickoff, doPat } from './simDrive.js';
import { crowdEnergy } from './stadiumPulse.js';
import { injuryReturns } from './simInjury.js';
import { momentumStart, cool } from './momentum.js';
import { tempo, gear, PLAY_CLOCK } from './simClock.js';
import { clockStop, canKneel, iceKicker } from './clockStop.js';
import { makePlan } from './coachPlan.js';
import { halftimeTalk } from './coachEyes.js';
import { starTruth } from './starTruth.js';
import { overtime } from './simOvertime.js';
import { tally } from './simStats.js';
import { applyInputs } from './simInputs.js';

export const QUARTER_SECONDS = 360;
const dummy = (side, key) => ({ id: `${side}-sub-${key}`, name: 'Emergency Sub', last: 'Sub', pos: key.replace(/\d/, ''), r: {}, mood: 'normal', side, stars: 1 });

// The soft spot for upsets: on Sundays the best and the worst are a touch closer than their stars say (about 2 points for every star away from an average player, out of 13). The same for every player on every team.
const close = (p) => (p.stars == null || p.pos === 'K' ? 0 : (3.4 - p.stars) * 2.1);
// What a coach is worth to each of his players: his Offense and Defense ratings move everybody on that side a little (about a point at the very most).
const taught = (coach, p) => { const v = coach?.ratings?.[DEF_POS.has(p.pos) ? 'defense' : 'offense']; return v == null || p.pos === 'K' ? 0 : Math.max(-1.1, Math.min(1.1, (v - 64) * 0.036)); };
const DEF_POS = new Set(['DE', 'DT', 'DL', 'LB', 'CB', 'SS']);

function team(lineup, side, R) {
  const tag = (p) => ({ ...p, side, tune: starTruth(p) + close(p) + taught(lineup.coach, p), form: R.gauss(0, 3.8) + (R.chance(0.08) ? (R.chance(0.5) ? 1 : -1) * R.int(5, 9) : 0) }), seen = {}, one = (p) => (seen[p.id] ||= tag(p));   // every player has his own day
  const slots = (list) => Object.fromEntries(list.map(({ key, player }) => [key, player ? one(player) : dummy(side, key)]));
  const O = slots(lineup.offense), D = slots(lineup.defense), G0 = { mom: 0 };
  const kick = Object.fromEntries(Object.entries(lineup.kickTeams).map(([k, u]) => [k, { ...u, players: u.players.map(one), kicker: u.kicker && one(u.kicker), punter: u.punter && one(u.punter), returner: u.returner && one(u.returner), holder: u.holder && one(u.holder) }]));
  const wr = (p) => mix(G0, p, { route_running: 0.4, speed: 0.3, catching: 0.3 }, 50);
  O.star = wr(O.WR1) >= wr(O.WR2) ? 'WR1' : 'WR2';
  // an offense with a better passer than runner throws a little more, and the other way round
  O.passEdge = Math.max(-0.13, Math.min(0.13, ((O.QB.r.short_acc ?? 55) - (O.RB.r.vision ?? 55)) / 260));
  return { id: lineup.teamId, O, D, kick, bench: lineup.bench.map(one) };
}

function endQuarter(G) {
  const s = G.s; s.running = false; cool(G, s.quarter === 2 ? 0.35 : 0.85); if (s.quarter === 2) { halftimeTalk(G.teams.home.plan); halftimeTalk(G.teams.away.plan); }
  if (s.quarter === 2) { s.quarter = 3; s.clock = s.qlen; s.to = { home: 3, away: 3 }; s.phase = 'kickoff'; s.kicker = G.openingReceiver; s.freeKick = false; }
  else if (s.quarter >= 4) { if (s.score.home === s.score.away) overtime(G); s.over = true; }
  else { s.quarter += 1; s.clock = s.qlen; }
}

// Runs the next thing that happens (a snap, a kickoff, a try, or the end of a quarter).
export function stepGame(G) {
  const s = G.s;
  if (s.over) return null;
  injuryReturns(G);   // a player back from a cramp or a stinger takes his spot back
  applyInputs(G);   // a timeout someone called
  if (s.clock <= 0 && s.phase !== 'pat') return endQuarter(G);
  if (s.phase === 'kickoff') return doKickoff(G);
  if (s.phase === 'pat') return doPat(G);
  s.rush = 0;   // how they got to the line: 2 no huddle, 1 a quick one (simClock)
  if (s.running) { // the clock runs between plays until somebody stops it (clockStop)
    const stop = clockStop(G), g = gear(G), hurried = g.goal === 'stop';
    if (stop?.kind === 'timeout') { s.clock -= stop.burn || 0; s.to[stop.side] -= 1; cool(G, 0.88); s.snapClock = G.R.int(10, 16); G.timeouts.push({ n: G.plays.length + 1, side: stop.side, quarter: s.quarter, clock: s.clock }); }
    else {
      let run = stop ? Math.min(Math.max(6, s.clock - 3), stop.burn || G.R.int(6, 8)) : canKneel(G) ? PLAY_CLOCK - 1 : tempo(G), warn = false; const spotted = G.plays[G.plays.length - 1]?.result?.oob && !stop && run >= 8 ? 3 : 0; run -= spotted;   // out of bounds earlier in the half: the clock waits while they spot the ball, then it starts back up
      if (hurried && run >= s.clock && s.clock >= 6) run = s.clock - 1;                 // out of time: everybody sprints and it's snapped with a second left
      if ((s.quarter === 2 || s.quarter === 4) && s.clock > 120 && s.clock - run <= 120) { run = s.clock - 120; warn = true; }   // the clock stops at 2:00: the two-minute warning (the snap starts it again)
      s.snapClock = warn ? G.R.int(8, 13) : Math.max(1, PLAY_CLOCK - run - spotted); if (warn) G.tmw = true; if (run >= s.clock) { s.clock = 0; return endQuarter(G); } s.clock -= run;
      if (!warn) { s.rush = stop ? (run < 10 ? 2 : 0) : g.rush; G.spikeNow = !!stop; const last = G.plays[G.plays.length - 1]; if (s.rush && last) last.hurry = s.rush; }   // hurry: the play before a no-huddle snap ends in a hurry too
    }
  } else s.snapClock = G.R.int(8, 13);   // after a stoppage the 24 starts fresh and most snaps come with about 10 left
  const ice = iceKicker(G); if (ice && !G.timeouts.some((x) => x.n === G.plays.length + 1)) { s.to[ice] -= 1; s.snapClock = G.R.int(10, 16); G.timeouts.push({ n: G.plays.length + 1, side: ice, quarter: s.quarter, clock: s.clock }); }
  return scrimmage(G);
}

// home, away: lineups from loadLineups. seed: any whole number.
// opts: { quarterSeconds, rivalry, receiver ('home' | 'away', from the real coin flip),
//   inputs: [{ n, kind, ... }] things people did live (simInputs) }.
// A team's day: usually close to normal, but about 1 game in 9 a team comes out flat or plays out of its mind. Both teams draw from the same small spread, and it's
// kept small on purpose: it moves every player at once, so a wild one is a blowout nobody's ratings or coaching earned.
const teamDay = (R) => R.gauss(0, 2.2) + (R.chance(0.11) ? (R.chance(0.5) ? 1 : -1) * (2.6 + R.r() * 2) : 0);

export function createGame(home, away, seed, opts = {}) {
  const R = dice(seed), flip = R.chance(0.5) ? 'home' : 'away', receiver = opts.receiver || flip, qlen = opts.quarterSeconds || QUARTER_SECONDS;
  const G = { R, opts, seed, mom: 0, crowdE: crowdEnergy(opts.crowd), form: { home: teamDay(R), away: teamDay(R) },   // some days a team has it, some days it doesn't
    teams: { home: team(home, 'home', R), away: team(away, 'away', R) }, plays: [], scoring: [], timeouts: [], injuries: [], out: new Set(), openingReceiver: receiver };
  G.teams.home.plan = makePlan(home, away, home.coach); G.teams.away.plan = makePlan(away, home, away.coach);   // each coach's game plan
  G.mom = momentumStart(G);   // the home team starts with a little momentum
  G.s = { quarter: 1, clock: qlen, qlen, poss: receiver, down: 1, toGo: 10, ballOn: 25, score: { home: 0, away: 0 }, to: { home: 3, away: 3 }, phase: 'kickoff', kicker: other(receiver), running: false, ot: 0, over: false };
  return G;
}
export const gameResult = (G) => ({ seed: G.seed, home: G.teams.home.id, away: G.teams.away.id, score: G.s.score, overtimes: G.s.ot, plays: G.plays, scoring: G.scoring,
  timeouts: G.timeouts, injuries: G.injuries, form: G.form, receiver: G.openingReceiver, ...tally(G.plays) });
export function playGame(home, away, seed, opts = {}) {
  const G = createGame(home, away, seed, opts);
  for (let i = 0; i < 900 && !G.s.over; i++) stepGame(G);
  return gameResult(G);
}
