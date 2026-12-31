// Shows a run, pass, scramble or sack exactly the way it was played on the live field (livePlay): every player is where he
// really was at every moment, smoothed between pictures, and his pose comes from what he was really doing. Nothing here
// steers anybody toward a result. The catch and the tackle get their own animations (sceneHands, sceneTackle).
import { clamp } from './sceneCore.js';
import { FORMATIONS } from './playbookFormations.js';
import { OFF } from './fieldSpots.js';
import { DOING } from './liveWorld.js';
import { stageHands } from './sceneHands.js';
import { stageEnd, stageMiss } from './sceneTackle.js';
import { grab, letGo } from './sceneLayers.js';
import { stageDive, stageLayout } from './sceneDive.js';
import { startJuke, jukeSway, JUKE_LONG } from './jukePoses.js';
import { FUMBLE_ACTS } from './sceneFumble.js';

const POSE = { block: 'block', drive: 'drive', anchor: 'anchor', driven: 'driven', swim: 'swim', rush: 'rush', breakdown: 'breakdown', stumble: 'stumble', press: 'jam', shuffle: 'shuffle', set: 'kickstep', bull: 'bull', rip: 'rip', seal: 'seal', held: 'held', heldB: 'heldB', hug: 'hug', hugB: 'hugB', hugLow: 'hugLow', trip: 'trip', jersey: 'jersey', chop: 'chop' };
export const STANCE = (k) => (/^(OT|OG|C$)/.test(k) || k === 'TE' ? 'olset' : k === 'QB' ? 'qbset' : k === 'RB' ? 'rbset' : k.startsWith('WR') ? 'wrset' : /^D/.test(k) ? 'dlset' : /^(LB|PR|BLK)/.test(k) ? 'lbset' : k.startsWith('GUN') ? 'wrset' : k.startsWith('PL') ? 'olset' : /^(K|RET)$/.test(k) ? 'stand' : 'cbset');
export const holdPose = (s, a, name, hold = 0.4) => { if (!a) return; s.setPose(a, name, hold); a.held = s.t + hold; };   // a move that beats what he's doing for a moment

// Between two pictures he moves on a smooth curve through the ones around them, never in straight jerks.
const curve = (p0, p1, p2, p3, u) => 0.5 * (2 * p1 + (p2 - p0) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (3 * p1 - p0 - 3 * p2 + p3) * u * u * u);

// kick: a kickoff or a punt (its own people, no huddle, no first-down line).
export function buildFilm(S, lineups, { kick = false } = {}) {
  const { play, T0, dir } = S, F = play.film, N = F.who.length, last = F.xy.length / (2 * N) - 1, people = {};
  for (const side of ['home', 'away']) { const L = lineups[side]; for (const p of [...(L.all || []), ...(L.bench || [])]) people[p.id] = p; for (const s of [...L.offense, ...L.defense]) if (s.player) people[s.player.id] = s.player; if (kick) for (const u of Object.values(L.kickTeams)) for (const p of u.players) if (p) people[p.id] = p; }
  const at = (k, i, c) => (k < 0 ? F.start[i * 2 + c] : F.xy[(Math.min(k, last) * N + i) * 2 + c]), spots = FORMATIONS[play.call?.form]?.spots || {}, motion = F.acts.find((x) => x.kind === 'motion');
  S.filmEnd = T0 + F.end;
  F.who.forEach(([id, key, off], i) => {
    const p = people[id]; if (!p) return;
    const [sx, sy] = motion?.id === id ? spots[key] || OFF[key] : [at(-1, i, 0), at(-1, i, 1)], a = S.add(p, off ? play.off : play.def, ...S.at(sx, sy), off ? dir : -dir, STANCE(key));
    a.key = key; a.oobOK = true; a.film = true; if (key === 'QB') a.qb = true; if (key === 'RET') a.ready = true;
    if (motion?.id === id) S.when(T0 - 1.35, () => { const [x, y] = S.at(at(-1, i, 0), at(-1, i, 1)); a.pre = { x, y, at: 0, speed: Math.hypot(x - a.x, y - a.y) / 1.3 }; a.idle = 'stand'; });
    a.roll = (s) => {
      const q = (s.t - T0) / F.dt - 1, k = Math.floor(q), u = q - k; if (q < -1) return;
      const x = curve(at(k - 1, i, 0), at(k, i, 0), at(k + 1, i, 0), at(k + 2, i, 0), u), y = curve(at(k - 1, i, 1), at(k, i, 1), at(k + 1, i, 1), at(k + 2, i, 1), u);
      a.x = S.los + dir * x; a.y = y + jukeSway(a, s.t);
      const doing = DOING[F.code[clamp(k, 0, last) * N + i]] || ''; if (doing === 'backpedal') a.backUntil = s.t + 0.08;
      if (!a.down && !(a.held > s.t)) { const p = POSE[doing] || null; if (p !== a.pose) { a.pose = p; a.poseAt = s.t; } }
    };
  });
  S.ball.x = S.los; S.ball.y = 0; S.ball.h = 0.12; if (S.T0 >= 3 && !kick) S.huddle = true;
  S.lines = kick ? null : { los: S.los, first: play.before.ballOn + play.before.toGo < 100 ? S.los + dir * play.before.toGo : null };
  if (!kick) S.when(T0, (s) => s.give(s.actors.find((a) => a.qb)));
  const ctx = { S, F, T0, dir, by: S.by, on: (x, fn, early = 0) => S.when(Math.max(T0 + 0.01, T0 + x.t - early), fn), qb: S.actors.find((a) => a.qb) };
  for (const x of F.acts) (ACT[x.kind] || FUMBLE_ACTS[x.kind] || (() => {}))(x, ctx);
  S.tEnd = S.filmEnd;
  stageHands(ctx); stageEnd(ctx);
}

const ACT = {
  give: (x, c) => c.on(x, (s) => s.give(c.by[x.id])),
  snap: (x, c) => { const P = c.by[x.id]; c.on(x, (s) => s.throwBall(P.x, P.y, 0.62, x.dur, 0.3, null, { to: P })); c.on({ t: x.dur - 0.2 }, (s) => holdPose(s, P, 'punthold', 0.7)); c.on({ t: c.F.tKick - 0.5 }, (s) => holdPose(s, P, 'approach', 0.32)); c.on({ t: c.F.tKick - 0.17 }, (s) => holdPose(s, P, 'kick', 0.62)); },
  boot: (x, c) => { const [tx, ty] = c.S.at(x.x, 0), R = c.S.actors.find((a) => a.key === 'RET'), y = x.y, tL = x.t + x.dur;   // the kick, and the man waiting under it
    c.on(x, (s) => s.throwBall(tx, y, x.h, x.dur, x.apex, (ss) => { if (x.dead) ss.loose(c.dir * 1.7 * (x.roll ?? 1.5), 0, 3.2); }, { kick: true, to: x.dead ? null : R }));
    if (x.dead) c.on({ t: tL }, () => { if (R) R.ready = false; }); else c.on({ t: tL - 0.32 }, (s) => { holdPose(s, R, 'basket', 0.44); s.when(s.t + 0.32, () => { R.ready = false; }); }); },
  wave: (x, c) => c.on(x, (s) => holdPose(s, c.by[x.id], 'faircatch', 0.5)),
  waveoff: (x, c) => c.on(x, (s) => { const a = c.by[x.id]; if (a) a.ready = false; holdPose(s, a, 'waveoff', 1.9); }),   // let it go, let it go
  stepout: (x, c) => c.on(x, (s) => { s.hat = { x: s.at(x.x, 0)[0], y: Math.sign(x.y) * 25.7, t: s.t + 0.3 }; }),
  downed: (x, c) => c.on(x, (s) => { holdPose(s, c.by[x.id], 'scoop', 0.7); if (s.ball.loose) s.loose(0, 0, 0); }, 0.05),
  pose: (x, c) => (x.name === 'handsup' || x.name === 'batreach') && c.F.acts.some((b) => b.kind === 'bat' && b.id === x.id) ? null : c.on(x, (s) => holdPose(s, c.by[x.id], x.name, x.hold)),
  plant: (x, c) => c.on(x, (s) => { const a = c.by[x.id]; if (a) { a.plantAt = s.t; a.plantDur = x.dur; a.plantFoot = x.foot * c.dir; } }),
  juke: (x, c) => { c.on(x, (s) => { const a = c.by[x.id]; if (a) holdPose(s, a, startJuke(a, x.how, x.go, s.t), JUKE_LONG[x.how]); }, 0.09); if (x.bites) c.on(x, (s) => holdPose(s, c.by[x.d], 'stumble', 0.26)); },   // a move in the open field
  jolt: (x, c) => c.on(x, (s) => { s.hit = { t: s.t, amp: x.amp }; }),
  windup: (x, c) => c.on(x, (s) => holdPose(s, c.qb, 'throw', 0.6), 0.09),
  pump: (x, c) => { c.S.pumpAt = c.T0 + x.t; c.on(x, (s) => holdPose(s, c.qb, 'pump', 0.4)); },
  handoff: (x, c) => c.on(x, (s) => holdPose(s, c.by[x.qb], 'reach', 0.34), 0.14),
  fake: (x, c) => c.on(x, (s) => { holdPose(s, c.qb, 'reach', 0.34); const rb = c.by[x.id]; if (rb) holdPose(s, rb, 'truck', 0.45); }, 0.12),
  fall: (x, c) => { if (x.dive) return; c.on(x, (s) => { const a = c.by[x.id]; if (a) { s.knock(a, x.up, { back: !!x.back || !!x.over, over: !!x.over, low: !!x.low, out: !!x.lay && !x.ball, curl: !!x.ball, dur: x.lay ? 0.08 : x.over ? 0.3 : x.whiff ? 0.22 : 0.32 }); if (x.lay) a.laid = null; a.fall.flat = !!x.flat; } }); },
  tuck: (x, c) => c.on(x, (s) => { const a = c.by[x.id]; if (a) a.tucked = true; }),
  broken: (x, c) => stageMiss(x, c),
  dive: (x, c) => stageDive(x, c),
  layout: (x, c) => stageLayout(x, c),
  grab: (x, c) => { const d = c.by[x.d], a = c.by[x.id]; if (!a || !d) return; c.on(x, (s) => holdPose(s, d, x.how === 'low' ? 'spear' : 'square', 0.15), 0.14); c.on(x, (s) => { if (d.held < s.t + 0.05) d.held = 0; grab(s, a, d, x.how); }); },   // his arms go around him
  jam: (x, c) => c.on(x, (s) => { const d = c.by[x.d], a = c.by[x.id]; if (a && d) grab(s, a, d, 'jam'); }),   // a fistful of jersey
  letgo: (x, c) => c.on(x, (s) => { if (c.by[x.d]) letGo(s, c.by[x.d]); }),
};

// The whistle: everyone lets up from however fast he was going, instead of stopping dead.
export function coast(a) { let vx = a.vx || 0, vy = a.vy || 0; a.roll = null; a.pose = null; a.brain = (me, dt) => { const k = Math.max(0, 1 - 2.6 * dt); vx *= k; vy *= k; me.x += vx * dt; me.y = clamp(me.y + vy * dt, -27.5, 27.5); }; }
