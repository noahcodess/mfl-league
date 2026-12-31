// Decides how each player looks this frame: which way he faces (left or right, his chest always to the camera) and which pose
// he's in. It reads the live player (where he's moving and how fast, what he's doing, how he's built), so the picture always matches
// the motion. Linemen and anyone squared up to an opponent keep facing their man however they get shoved.
import { MOVES, moveAt } from './celebMoves.js';
import { FALL_FRAMES } from './fieldSprite.js';
import { frameFor, melt } from './poseTiming.js';

const SQUARE = new Set(['jam', 'shuffle', 'rocked', 'breakdown', 'olset', 'dlset', 'qbset', 'rbset', 'wrset', 'cbset', 'lbset', 'block', 'anchor', 'driven', 'drive', 'swim', 'rush', 'throw', 'pump', 'kick', 'qbready', 'dropback', 'back',
  'spikeOver', 'spikeChop', 'spikeTwo', 'spikeSide', 'spikeDrop', 'wave', 'fireout', 'kickstep', 'punch', 'seal', 'bull', 'rip', 'pancake', 'escape', 'qbpat', 'qbhitch', 'hug', 'hugB', 'hugLow', 'square', 'jersey', 'chop', 'armover', 'track', 'basket', 'faircatch', 'punthold', 'batjump', 'battwo', 'batswat', 'batreach', 'handsup']);
const start = (a) => { if (a.off01 != null) return a.off01; let h = 7; for (const ch of String(a.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return (a.off01 = (h % 97) / 97); };

// A celebrating player: the exact pose his celebration is in right now (celebMoves), drawn by actSprite.
const SWAP = { rU: 'lU', rF: 'lF', rT: 'lT', rS: 'lS', rK: 'lK', lU: 'rU', lF: 'rF', lT: 'rT', lS: 'rS', lK: 'rK' };
const mirror = (p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [SWAP[k] || k, k === 'lean' || k === 'head' || k === 'x' ? -v : v]));   // the same pose, pointing the other way
function acting(a, t) {
  const m = moveAt(a.cel.name, t - a.cel.t0), flip = !!MOVES[a.cel.name].aim && a.cel.face < 0 && m.pose.v !== 's', face0 = a.cel.face;
  a.vis = { face: face0 }; return { ...a.vis, act: flip ? mirror(m.pose) : m.pose, lift: m.lift, x: flip ? -m.x : m.x, flip };
}

// How he runs: a big man lumbers, a back with the ball stays low, a quarterback runs tall, everybody else jogs, runs or sprints.
function gait(a, speed, mine) {
  const c = mine ? 'c' : '', w = a.p?.weight || 215, pos = a.p?.pos || a.p?.position;
  if (w >= 262) return (speed > a.max * 0.84 ? 'bigfast' : 'big') + c;
  if (speed < 4.6) return `jog${c}`;
  if (a.qb) return `tall${c}`;
  if (mine && pos === 'RB' && speed < a.max * 0.93) return 'lowc';
  return (speed > a.max * 0.88 ? 'sprint' : 'run') + c;
}

// a: a live actor (sceneCore). holder: the actor with the ball, or null. Returns { face, pose, frame, from (blending out of another pose) }.
export function lookAt(a, t, S, holder) {
  const speed = Math.hypot(a.vx, a.vy), moving = speed > 0.7, mine = holder === a, back = a.backUntil && t < a.backUntil && moving;
  let face = a.vis?.face || a.face, pose;
  if (a.hurt && t >= a.hurt.at + 0.45) {   // hurt: down in one of the five hurt poses, breathing hard (slower as the seconds go by)
    const el = t - a.hurt.at; a.vis = { face: a.hurt.face };
    return { face: a.hurt.face, pose: a.hurt.pose, frame: Math.floor(el * Math.max(1.8, 3.2 - el * 0.12)) & 1 };
  }
  if (a.cel && !a.down) { a.wore = null; return acting(a, t); }
  if (a.down) {   // going down: the fall frames, then lying there (face down, on his back, or sitting where he slid)
    const f = a.fall || {}; if (f.face == null) f.face = a.vis?.face || a.face || 1;
    const k = f.t0 != null && t - f.t0 < f.dur ? Math.floor(((t - f.t0) / f.dur) * FALL_FRAMES) : FALL_FRAMES;
    face = f.face; pose = f.out && t - f.t0 < 0.42 && f.roll ? (t - f.t0 < 0.12 ? 'downR' : t - f.t0 < 0.28 ? 'down' : 'downB') : f.out ? (f.roll ? 'downB' : 'downR') : f.curl ? 'smother' : f.slide ? (k < FALL_FRAMES ? 'slide' : 'downS') : f.hug ? (k < FALL_FRAMES ? 'fallH' : 'downH') : f.over ? (k < FALL_FRAMES ? 'flatB' : 'downB') : f.low ? 'ankles' : k < FALL_FRAMES ? (f.back ? 'fallB' : 'fallF') : f.back ? 'downB' : 'down'; if (f.flat) pose = 'pancake';
    a.vis = { face }; a.shown = pose; return melt(a, { face, pose, frame: f.flat ? 0 : f.low ? Math.floor(t * 3) & 1 : Math.min(FALL_FRAMES - 1, k), ...(pose === 'slide' ? frameFor(a, pose, t, 0) : {}) }, t);
  }
  if (a.pose === 'tackle') pose = 'dive';
  else if (a.pose) pose = a.pose;
  else if (a.qb && mine && t > S.T0 + 0.1 && !a.tucked) pose = !moving ? 'qbready' : speed > 4.8 ? 'rollout' : 'dropback';   // both hands on it, in the pocket and on the move. It only goes up by his ear to throw
  else if (moving && a.plantAt != null && t - a.plantAt < a.plantDur) pose = mine ? 'plantc' : 'plant';   // planting to cut
  else if (back) pose = 'back';
  else if (moving) pose = gait(a, speed, mine);
  else pose = t < S.T0 ? a.idle : mine ? (a.ready ? 'basket' : 'glance') : a.ready ? 'track' : 'stand';
  if (moving && !SQUARE.has(pose) && pose !== 'heldB' && Math.abs(a.vx) > 0.8) face = a.vx > 0 ? 1 : -1;   // running straight across the field he keeps facing the way he was
  if (SQUARE.has(pose) || (t < S.T0 && !moving)) face = a.lookTo || a.homeFace;
  if (pose === 'spin') { const k = Math.min(3, Math.floor(((t - a.poseAt) / 0.32) * 4)); face = (k === 1 || k === 2 ? -1 : 1) * (a.vis?.face || 1); pose = k === 0 || k === 3 ? 'plantc' : 'lowc'; a.vis = { face: a.vis?.face || 1 }; return { face, pose, frame: k * 3 }; }   // all the way around
  if (a.headTurn && speed < 1.2) face = a.headTurn;   // looking around for somebody
  a.vis = { face }; a.shown = pose;
  return melt(a, { face, pose, ...frameFor(a, pose, t, start(a)) }, t);
}
