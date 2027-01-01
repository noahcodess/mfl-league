// One snap at a time: runs a scrimmage play, a kickoff or the try after a touchdown, then settles what it did to the game
// (yards, downs, points, who has the ball, the clock). Regulation and overtime both run on these.
import { newPlay } from './simReport.js';
import { clamp, other, stat } from './simCore.js';
import { runPlay } from './simRun.js';
import { passPlay } from './simPass.js';
import { fumbleText } from './liveFumble.js';
import { kickoff, punt, fieldGoal, extraPoint } from './simKicks.js';
import { onsideKick } from './simOnside.js';
import { offenseCall } from './simCalls.js';
import { goForTwo, wantOnside } from './scoreCalls.js';
import { defenseCall } from './defenseBrain.js';
import { defCallByKey } from './keyPlaysDefense.js';
import { remember, pickPlay, callByKey } from './simPlaybook.js';
import { scout } from './coachPlan.js';
import { preSnapFlag, postPlayFlag, delayOfGame } from './simFlags.js';
import { PLAY_CLOCK } from './simClock.js';
import { pulseNow, stampPulse } from './stadiumPulse.js';
import { feel } from './momentum.js';
import { keyMoment } from './keyMoment.js';
import { injuryCheck } from './simInjury.js';

export function sides(G) { const s = G.s; G.defSide = other(s.poss); G.O = G.teams[s.poss].O; G.D = G.teams[G.defSide].D; }
const start = (G) => { const p = newPlay({ ...G.s, hash: 'middle' }, G.plays.length + 1); p.stats = []; if (G.s.rush) p.rush = G.s.rush; if (G.tmw) { p.tmwBefore = true; G.tmw = false; } return p; };   // tmwBefore: the clock ran down to 2:00 before this snap. rush: no huddle (2) or a quick one (1)
function log(G, play, secs) {
  const s = G.s, was = s.clock; play.clock.seconds = s.ot ? 0 : Math.min(Math.round(secs), s.clock);
  if (!s.ot) s.clock -= play.clock.seconds;
  if (!s.ot && (s.quarter === 2 || s.quarter === 4) && was > 120 && s.clock <= 120) { s.running = false; play.twoMinute = true; }   // two-minute warning
  feel(G, play);   // momentum: judged once, now that the play has settled
  play.after = { score: { ...s.score }, poss: s.poss, ballOn: s.ballOn, down: s.down, toGo: s.toGo, quarter: s.quarter, clock: s.clock, mom: Math.round(G.mom * 100) / 100 };
  injuryCheck(G, play); G.plays.push(play);   // anyone hurt on it (and the clock stops for him)
  if (play.events.some((e) => e.type === 'injury')) s.running = false;
  return play;
}
export function score(G, play, side, pts, how) {
  G.s.score[side] += pts; play.result.points = { side, pts, how }; G.scoring.push({ n: G.plays.length + 1, side, pts, how, quarter: G.s.quarter, clock: G.s.clock });
}
const give = (G, side, ballOn) => { const s = G.s; s.poss = side; s.ballOn = clamp(Math.round(ballOn), 1, 99); s.down = 1; s.toGo = Math.min(10, 100 - s.ballOn); s.running = false; s.phase = 'play'; };

export function doKickoff(G) {
  const s = G.s; s.rush = 0; const play = start(G), rcv = other(s.kicker); play.off = s.kicker; play.def = rcv;
  if (wantOnside(G)) {
    const o = onsideKick(G, play, s.kicker, s.freeKick ? 20 : 35); s.freeKick = false;
    give(G, o.side, o.ballOn); return log(G, play, o.time);
  }
  const out = kickoff(G, play, s.kicker, s.freeKick ? 20 : 35); s.freeKick = false;
  if (out.td) { score(G, play, rcv, 6, 'kick return'); play.result.td = true; s.poss = rcv; s.phase = 'pat'; s.patSide = rcv; } else give(G, rcv, out.ballOn);
  return log(G, play, out.time);
}

// A two-point try from the 3. Returns true if it's good.
// A run or catch that reached the end zone on the spot math (not a called touchdown): credit the scorer (and the passer).
function creditTd(play) {
  if (play.noStats) return;
  const id = (k) => play.stats.find(([, key]) => key === k)?.[0], rec = id('rec'), car = id('car'), qb = id('cmp');
  if (rec) { play.stats.push([rec, 'rectd', 1]); if (qb) play.stats.push([qb, 'ptd', 1]); } else if (car) play.stats.push([car, 'rtd', 1]);
}

export function twoPoint(G, side) {
  const s = G.s; s.poss = side; s.ballOn = 97; s.down = 1; s.toGo = 3; sides(G);
  const play = start(G); play.noStats = true;
  const ctx = { short: true, red: true, goal: true }, call = G.R.chance(0.55) ? pickPlay(G, 'pass', G.R.chance(0.6) ? 'quick' : 'short', ctx) : pickPlay(G, 'run', 'any', ctx), def = defenseCall(G, call);
  play.call = call; play.defCall = def;
  const res = call.type === 'pass' ? passPlay(G, play, call.sub, def, call) : runPlay(G, play, call.sub, call, def);
  const touch = play.foul?.kind === 'touch', good = !touch && !res.turnover && !res.fumble && !res.incomplete && (res.td || res.gain >= 3);
  play.kind = 'two'; play.text = `Two-point try: ${play.text} ${touch ? 'He was out of bounds first: illegal touching. ' : ''}${good ? 'GOOD!' : 'No good.'}`; play.headline = good ? '2-PT GOOD' : '2-PT FAILED';
  if (good) score(G, play, side, 2, 'two-point try');
  log(G, play, 0); return good;
}
export function doPat(G) {
  const s = G.s; s.rush = 0; const side = s.patSide, diff = s.score[side] - s.score[other(side)];
  if (goForTwo(G, diff)) twoPoint(G, side);
  else { const play = start(G); play.off = side; play.def = other(side); if (extraPoint(G, play, side).good) score(G, play, side, 1, 'extra point'); log(G, play, 0); }
  s.phase = 'kickoff'; s.kicker = side;
}

// Runs the next scrimmage play. Returns the report; play.ended says how the possession ended (or null if it goes on).
export function scrimmage(G) {
  sides(G);
  const s = G.s, o = s.poss, d = G.defSide, play = start(G), R = G.R;
  const big = keyMoment(G); play.keyPlay = big.key; play.stakes = Math.round(big.stakes * 1000) / 1000; if (big.advice) play.advice = big.advice;   // how much rides on it, and what his staff would do
  // on a key play the coach's own call runs (a live input, simInputs); otherwise the AI coach calls it. The defense sees the formation first
  const mine = G.opts.inputs?.findLast((x) => (x.kind === 'call' || x.kind === 'delay') && x.n === play.n && x.side === o), called = mine?.play && callByKey(G, mine.play);
  const call = called || offenseCall(G), bot = defenseCall(G, call), dc = ['run', 'pass'].includes(call.type) && defCallByKey(G.opts.inputs?.findLast((x) => x.kind === 'def' && x.n === play.n && x.side === d)?.play), def = dc ? { ...bot, ...dc } : bot; if (called) play.coachCall = true; if (dc) play.defCoachCall = true;
  const pul = G.pul = pulseNow(G, call);   // how loud the house is for this snap (Stadium Pulse): the crowd sees the punt team coming on
  if (mine?.kind === 'delay') play.coachDelay = true;   // the play clock ran out on the coach's key play: 5 yards, and the bot calls the next snap
  const pre = play.coachDelay ? delayOfGame(G, play, false) : preSnapFlag(G, play, !!mine?.play);
  if (pre) { // five yards and replay the down
    if (pre.off) { s.ballOn -= pre.yards; s.toGo += pre.yards; } else { s.ballOn += pre.yards; s.toGo -= pre.yards; if (s.toGo <= 0) { s.down = 1; s.toGo = Math.min(10, 100 - s.ballOn); play.result.firstDown = true; } }
    s.running = false; play.result.endOn = s.ballOn; stampPulse(G, play, pul); return log(G, play, 0);
  }
  play.call = call; play.defCall = def; play.clock.playClockAtSnap = s.snapClock ?? PLAY_CLOCK;
  let res, ended = null, secs = 5, moving = false;
  const touchdown = (side, how) => { score(G, play, side, 6, how); play.result.td = true; play.headline = play.headline || 'TOUCHDOWN'; s.poss = side; s.phase = 'pat'; s.patSide = side; ended = side === o ? 'td' : 'defTd'; };
  if (call.type === 'fg') {
    res = fieldGoal(G, play); secs = res.time;
    if (res.good) { score(G, play, o, 3, 'field goal'); s.phase = 'kickoff'; s.kicker = o; ended = 'fg'; } else { give(G, d, Math.max(20, 100 - (s.ballOn - 7))); ended = 'miss'; }
  } else if (call.type === 'punt') {
    res = punt(G, play); secs = res.time; ended = 'punt';
    if (res.td) touchdown(d, 'punt return'); else give(G, d, res.ballOn);
  } else if (call.type === 'spike') {
    play.kind = 'spike'; play.text = `${G.O.QB.last} spikes it to stop the clock.`; stat(play, G.O.QB, 'att');
    play.result.gain = 0; play.result.incomplete = true; s.down += 1; secs = 1;
  } else if (call.type === 'kneel') {
    play.kind = 'kneel'; play.text = `${G.O.QB.last} takes a knee.`; stat(play, G.O.QB, 'car'); stat(play, G.O.QB, 'ryds', -1);
    play.result.gain = -1; s.ballOn = Math.max(1, s.ballOn - 1); s.down += 1; s.toGo += 1; secs = 2; moving = true;
    if (s.down > 4) { give(G, d, 100 - s.ballOn); ended = 'downs'; moving = false; }
  } else {
    res = call.type === 'run' ? runPlay(G, play, call.sub, call, def) : passPlay(G, play, call.sub, def, call);
    if (play.events.some((e) => e.type === 'snap' && e.bad)) play.text = `Bad snap. ${play.text}`;
    scout(G, o, call, def, res, play); remember(G, o, call, play, res);
    secs = res.time; play.result.gain = res.gain; play.result.oob = !!res.oob; if (res.incomplete) play.result.incomplete = true; if (res.forced) play.result.forced = true;
    const fum = res.fumble; if (fum) { play.text += ` ${fumbleText(fum)}`; if (!fum.lost) { res.gain = Math.round(fum.at); res.td = false; res.oob = fum.oob; play.result.gain = res.gain; play.result.oob = !!fum.oob; play.headline = 'FUMBLE'; } }   // his team got it back: the ball is wherever that was
    const flag = postPlayFlag(G, play, res, call), spot = s.ballOn + res.gain;
    if (flag) { // the play doesn't count
      play.result.played = res.gain;   // what the play gained before the flag (the broadcast shows the play as it happened)
      if (flag.lossDown) { play.result.gain = 0; s.down += 1; if (s.down > 4) { give(G, d, 100 - s.ballOn); play.result.turnover = 'downs'; ended = 'downs'; } }
      else if (flag.off) { s.ballOn -= flag.yards; s.toGo += flag.yards; play.result.gain = -flag.yards; }
      else { s.ballOn += flag.yards; s.down = 1; s.toGo = Math.min(10, 100 - s.ballOn); play.result.gain = flag.yards; play.result.firstDown = true; }
    } else if (res.turnover === 'int') {
      play.result.turnover = 'int'; ended = 'int';
      const at = Math.round(100 - (s.ballOn + res.retEnd)), ret = Math.max(0, Math.round(res.gain - res.retEnd)); if (ret) stat(play, res.by, 'intyds', ret);   // he ran it back as far as he really got
      if (res.retTd) { touchdown(d, 'interception return'); play.headline = 'PICK SIX'; stat(play, res.by, 'dtd'); } else give(G, d, at <= 0 ? 20 : at);
    } else if (res.fumble?.lost) {
      play.result.turnover = 'fumble'; play.headline = 'FUMBLE'; ended = 'fumble';
      if (fum.td) { stat(play, fum.recoveredBy, 'dtd'); play.headline = fum.ran ? 'SCOOP AND SCORE' : 'FUMBLE'; touchdown(d, 'fumble return'); } else give(G, d, fum.touchback ? 20 : 100 - clamp(Math.round(s.ballOn + fum.at), 1, 99));
    } else if (res.td || spot >= 100) { play.result.gain = 100 - s.ballOn; if (!res.td && !fum) creditTd(play); touchdown(o, fum ? 'fumble recovery' : call.type === 'run' || play.scramble ? 'run' : 'pass'); }
    else if (spot <= 0) { score(G, play, d, 2, 'safety'); play.result.safety = true; play.headline = 'SAFETY'; s.phase = 'kickoff'; s.kicker = o; s.freeKick = true; ended = 'safety'; }
    else {
      s.ballOn = spot;
      if (res.gain >= s.toGo) { play.result.firstDown = true; s.down = 1; s.toGo = Math.min(10, 100 - spot); if (res.gain >= 20) play.big = true; }
      else { s.down += 1; s.toGo -= res.gain; }
      if (s.down > 4) { give(G, d, 100 - spot); play.result.turnover = 'downs'; play.headline = 'TURNOVER ON DOWNS'; ended = 'downs'; }
      else moving = !res.incomplete && !(res.oob && (s.quarter === 2 || s.quarter === 4) && s.clock < 120);
    }
  }
  play.result.endOn = s.ballOn; play.ended = ended; s.running = moving && !ended;
  stampPulse(G, play, pul);
  return log(G, play, secs);
}
