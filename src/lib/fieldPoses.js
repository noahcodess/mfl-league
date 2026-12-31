// The book of poses: how far every joint is bent in each one. fieldRig bends the player art to match. Angles are in degrees: the
// body tilts forward when positive; a limb hanging straight down is 0 and swings forward (toward where he faces) when positive.
// [tilt, near upper arm, near forearm, far upper arm, far forearm, near thigh, near shin, far thigh, far shin, lift, ext (reaching up over his head)]
// Running is made from a real stride (footstrike, push, toe off, heel to the hip, knee drive), 16 pictures to a cycle, and
// different men run differently: a back stays low and churns, a big man lumbers, a quarterback runs tall, receivers stride out.
import { CONTACT } from './contactPoses.js';
import { JUKES } from './jukePoses.js';

const P = (...a) => a;
const LEG = [[38, 12], [25, -12], [4, -16], [-22, -36], [-38, -68], [-14, -100], [30, -72], [55, -14]];   // one leg through a whole stride
const TAU = Math.PI * 2, mixAt = (i) => { const n = LEG.length, k = Math.floor(i), u = i - k, q = (j, c) => LEG[((k + j) % n + n) % n][c]; return [0, 1].map((c) => 0.5 * (2 * q(0, c) + (q(1, c) - q(-1, c)) * u + (2 * q(-1, c) - 5 * q(0, c) + 4 * q(1, c) - q(2, c)) * u * u + (3 * q(0, c) - q(-1, c) - 3 * q(1, c) + q(2, c)) * u ** 3)); };
export const CYCLE = 16;
// tilt: how far he leans. amp: how long the stride is. knee: how high the heel comes. arm: how hard he pumps. bend: his elbows. hop: air under him.
function stride({ tilt = 12, amp = 1, knee = 1, arm = 1, bend = 58, hop = 0, bob = 2, ball = null }) {
  return Array.from({ length: CYCLE }, (_, i) => {
    const ph = (i / CYCLE) * 8, [nt, ns] = mixAt(ph), [ft, fs] = mixAt(ph + 4), sw = Math.cos((i / CYCLE) * TAU - 0.35), leg = (t, s) => [t * amp + 3, (s > 0 ? s : s * (s < -60 ? knee : 1)) * (0.4 + 0.6 * amp)];
    const nu = -36 - 25 * sw * arm, fu = 8 + 38 * sw * arm, air = hop * Math.max(0, Math.cos((i / CYCLE) * 2 * TAU + 0.9));
    const arms = ball === 'both' ? [58 + sw * 3, 116 + sw * 3, 42 + sw * 3, 122 + sw * 3] : ball ? [nu - 2, nu + bend * 0.62, 20 + sw * 5, 122 + sw * 5] : [nu, nu + bend * 0.68, fu, fu + bend];
    return P(tilt + bob * Math.cos((i / CYCLE) * 2 * TAU), ...arms, ...leg(nt, ns), ...leg(ft, fs), air);
  });
}
const RUN8 = [P(12, -46, -8, 48, 104, 52, 4, -36, -84), P(14, -18, 22, 20, 74, 20, -48, 4, -14), P(12, 8, 34, -34, 20, -36, -84, 52, 4), P(14, -14, 20, 12, 70, 4, -14, 20, -48)];   // the officials' stride (refSprite)
const tuck = (f) => [f[0], f[1], f[2], 22, 122, ...f.slice(5)];                  // ball tucked high in the front arm, his number clear
const hold = (f, k = 0) => [f[0], 56 + k, 112 + k, 18 + k, 192 - k, ...f.slice(5)];   // the quarterback: two hands on it, up by his front shoulder
const GAITS = { jog: { tilt: 5, amp: 0.62, knee: 0.8, arm: 0.6 }, run: { tilt: 12, hop: 1 }, sprint: { tilt: 19, amp: 1.14, knee: 1.12, arm: 1.2, hop: 2 },
  low: { tilt: 25, amp: 0.94, knee: 1.1, hop: 0.6 }, big: { tilt: 9, amp: 0.7, knee: 0.7, arm: 0.62, bend: 76, bob: 4 }, bigfast: { tilt: 17, amp: 0.84, knee: 0.8, arm: 0.8, bend: 70, bob: 4 }, tall: { tilt: 7, amp: 1.02, arm: 1.1, hop: 1 } };
const cycles = {}; for (const [k, g] of Object.entries(GAITS)) { cycles[k] = stride(g); cycles[`${k}c`] = stride({ ...g, ball: 'tuck' }); }
cycles.rollout = stride({ tilt: 6, amp: 0.8, knee: 0.85, ball: 'both' });   // a quarterback on the move: both hands on it, eyes downfield
cycles.dropback = stride({ tilt: 3, amp: 0.6, knee: 0.7 }).map((f, i) => hold(f, 3 * Math.sin((i / CYCLE) * TAU))).reverse();   // dropping back, two hands on it
cycles.back = stride({ tilt: 20, amp: 0.55, knee: 0.75, arm: 0.45 }).reverse();   // a corner's backpedal
export const STRIDES = new Set(Object.keys(cycles));   // the running cycles
// ---- everything else he does ----
export const POSES = {
  refrun8: RUN8,
  stand: [P(2, -14, 2, 8, 20, 5, 0, -5, -2)],
  olset: [P(56, -46, 14, 8, 4, 84, -20, 50, -45)],          // 3-point stance: hand down, back flat
  dlset: [P(60, -66, -20, 4, 0, 80, -30, 40, -55)],
  qbset: [P(14, 48, 84, 20, 84, 25, -20, 10, -20)],          // hands ready for the snap
  rbset: [P(30, -30, 14, 26, 0, 50, -28, 34, -30)],          // hands on his knees
  wrset: [P(20, -34, 16, 24, 80, 42, -14, -30, -44)],       // staggered, ready to release
  cbset: [P(18, -34, 16, 26, 70, 40, -28, 16, -36)],
  lbset: [P(24, -34, 16, 30, 50, 46, -28, 26, -34)],
  qbready: [hold(P(5, 0, 0, 0, 0, 18, -10, -16, -20)), hold(P(8, 0, 0, 0, 0, 24, -18, -12, -24), 5)],       // on his toes, the ball never quite still
  qbpat: [hold(P(5, 0, 0, 0, 0, 20, -10, -16, -20), 2), P(3, 48, 128, 34, 150, 22, -12, -16, -22), hold(P(6, 0, 0, 0, 0, 18, -10, -16, -20))],   // patting it, looking somebody else up
  qbhitch: [hold(P(4, 0, 0, 0, 0, 26, -20, -14, -22)), P(-3, -70, 168, 40, 128, 28, -8, -22, -26), hold(P(8, 0, 0, 0, 0, 20, -12, -18, -24), 4)],   // starts to bring it up, pulls it back down
  throw: [P(-8, -120, 190, 70, 80, 30, 0, -30, -30), P(20, 150, 120, 20, 30, 20, -10, -40, -60), P(28, 76, 40, -10, 30, 15, -15, -45, -70)],
  block: [P(28, 75, 80, 70, 85, 40, -20, -10, -40), P(32, 85, 88, 80, 85, 35, -25, -15, -35)],
  anchor: [P(8, 76, 84, 60, 80, 25, -5, -30, -35), P(10, 70, 80, 64, 78, 28, -8, -26, -38)],
  driven: [P(-12, 74, 108, 50, 90, -10, -20, 30, 5), P(-16, 70, 112, 46, 95, -14, -24, 26, 0)],
  drive: [P(45, 90, 92, 85, 90, 55, -15, -35, -70), P(48, 92, 90, 88, 92, 40, -25, -20, -60)],
  swim: [P(30, 165, 200, 80, 95, 50, -15, -30, -60), P(34, 120, 60, 60, 90, 40, -20, -35, -65)],
  rush: [P(40, 85, 90, 80, 92, 45, -10, -35, -65), P(38, 88, 92, 84, 90, 30, -25, -15, -40)],
  catch: [P(0, 150, 165, 145, 160, 15, -5, -10, -25, 1)],
  reach: [P(10, 80, 100, 75, 95, 30, -5, -20, -40)],
  drop: [P(-4, 84, 70, 50, 30, 15, -5, -10, -25), P(-6, 165, 250, 160, 245, 5, 0, -5, -2)],
  cut: [P(24, -46, 0, 54, 96, 62, 22, -44, -62)],
  stiff: [P(16, -44, -12, 94, 94, 52, 4, -36, -80)],
  kneel: [P(5, -26, 10, 20, 70, 90, 0, 0, -90)],
  refback2: [P(14, -20, 40, 26, 76, 40, -14, -8, -40), P(14, -8, 50, 18, 66, -8, -40, 40, -14)],
  cheer: [P(-4, 170, 175, 165, 170, 5, 0, -5, -2), P(-6, 160, 185, 175, 165, 10, -5, -10, -20, 3)],
  tackle: [P(40, 90, 95, 85, 90, 50, -10, -30, -70)],
  wrap: [P(32, 70, 140, 66, 135, 45, -10, -20, -55)],                      // arms around the carrier, driving through
  layout: [P(20, 100, 95, 95, 92, -20, -30, -45, -40)],                     // a full-out dive (drawn tipped forward)
  stumble: [P(38, 125, 60, -45, -15, 65, 35, -50, -85), P(44, 140, 80, -30, -5, 55, 20, -60, -95)],   // tripped up, arms out for balance
  pump: [P(-6, -110, 185, 60, 75, 28, 0, -28, -30), P(8, 70, 110, 40, 60, 24, -5, -32, -40)],         // the pump fake: cocks it, starts forward, holds
  // catches: the hands go where the ball is (sceneBall puts the ball between them)
  hands: [P(8, 80, 130, 74, 124, 45, 5, -30, -75), P(10, 80, 130, 74, 124, -30, -75, 45, 5)],         // in stride, hands out in front of his face
  shoulder: [P(14, 192, 212, 186, 206, 45, 5, -30, -75), P(14, 192, 212, 186, 206, -30, -75, 45, 5)], // over the shoulder: running away, hands up and back
  highpoint: [P(-6, 132, 150, 126, 144, 60, -35, 20, -60)],                                       // up in the air, both hands up (the jump itself is the scene's hop)
  onehand: [P(-2, 118, 132, -20, 12, 50, -25, 10, -45)],                                           // reaching up with one hand
  scoop: [P(40, 32, 16, 26, 12, 62, -10, -35, -70)],                                                  // a low ball, scooped off his shoe tops
  contest: [P(0, 138, 156, 70, 92, 45, -25, 5, -40)],                                              // a defender going up with him, arm in
  swat: [P(-2, 140, 162, 60, 80, 42, -25, 5, -40, 3), P(14, 92, 48, 60, 80, 42, -25, 5, -40, 2)],      // knocking it away: arm up, then chopping down through it
  // a pass batted at the line: sinks and goes up with one hand, goes up with both, winds up and chops down through it, or just sticks an arm up. handsup: in the way, hoping
  batjump: [P(20, 20, 96, 34, 96, 58, -44, 34, -58), P(-4, 158, 166, 44, 74, 34, -44, 4, -62, 2, 10), P(12, 104, 66, 40, 72, 38, -28, 0, -44)],
  battwo: [P(20, 30, 110, 26, 106, 58, -44, 34, -58), P(-6, 164, 172, 146, 156, 26, -34, -2, -54, 2, 9), P(12, 104, 88, 98, 82, 40, -30, 2, -42)],
  batswat: [P(-8, 196, 214, 62, 92, 46, -34, 4, -44, 0, 6), P(6, 146, 140, 40, 70, 34, -40, -4, -56, 2, 9), P(36, 56, 24, -26, 14, 52, -28, -12, -52)],
  batreach: [P(12, 152, 162, 26, 84, 48, -14, -26, -46, 0, 9), P(8, 158, 168, 26, 84, 44, -14, -24, -44, 0, 10), P(14, 124, 104, 30, 86, 40, -18, -20, -44)],
  handsup: [P(6, 160, 170, 142, 154, 44, -20, -20, -48, 0, 7), P(6, 166, 174, 148, 160, 22, -44, 14, -30, 0, 7)],
  stretch: [P(55, 96, 92, 40, 70, 70, 20, -40, -70)],
  // diving (drawn tipped forward, liveDive): the ball out in both hands, in one hand, a lunge off one foot, and up over the pile. Then a receiver laid out with one hand, or down on his knees to scoop it
  superman: [P(12, 172, 178, 164, 172, -16, -34, -32, -58, 0, 9)],
  divearm: [P(12, 160, 170, 34, 88, -12, -30, -36, -66, 0, 10)],
  lunge: [P(48, 104, 96, 30, 74, 72, 24, -46, -72)],
  overtop: [P(26, -34, 18, 22, 122, 92, -30, 62, -58), P(18, 152, 160, 144, 154, 10, -60, -24, -76, 0, 8), P(16, 156, 164, 148, 158, -20, -44, -36, -62, 0, 9)],
  layone: [P(12, 164, 172, 46, 70, -14, -34, -36, -62, 0, 11)],
  lowscoop: [P(38, 46, 28, 40, 22, 84, -64, 58, -78)],
  // a cut: the near foot (frame 0) or the far foot (frame 1) planted wide out in front, body sunk and leaning into it
  plant: [P(-10, -50, -6, 40, 88, 60, 40, -30, -70), P(20, -20, 30, 50, 90, -44, -60, 60, 34)],                                                 // going down, the ball stretched out over the line
};
POSES.breakdown = [P(28, -46, 10, 56, 92, 62, -40, 24, -55), P(30, -40, 14, 60, 94, 48, -45, 40, -50)];   // a tackler's ready stance: hips sunk, arms out, choppy feet
POSES.stutter = [P(14, 0, 0, 30, 60, 40, -30, 20, -40), P(16, 0, 0, 30, 60, 20, -40, 40, -30)].map(tuck);   // the runner's stutter steps, ball tucked
POSES.shuffle = [P(20, -40, 14, 34, 76, 48, -30, 22, -38), P(20, -34, 18, 38, 80, 22, -38, 50, -28)];                    // low, feet moving, reading it
POSES.deadleg = [tuck(P(4, 0, 0, 55, 80, 70, -20, -20, -70)), tuck(P(10, 0, 0, 60, 85, 20, -80, 10, -10))];             // shows him a leg and takes it away
POSES.hurdle = [tuck(P(14, -40, 10, 60, 60, 84, 20, -30, -100)), tuck(P(22, -54, 0, 70, 50, 62, -10, -10, -96))];                 // up and over him
Object.assign(POSES, cycles, CONTACT, JUKES, {
  // the quarterback: getting down feet first, and picking his way out
  slide: [tuck(P(-14, -50, 10, 0, 0, 62, 20, 20, -70)), tuck(P(-42, -76, -34, 0, 0, 82, 62, 58, -62)), tuck(P(-56, -86, -52, 0, 0, 88, 78, 64, -58))],
  escape: [hold(P(16, 0, 0, 0, 0, 56, 0, -34, -70)), hold(P(10, 0, 0, 0, 0, 10, -60, 24, -10))],
  // the back: a jump cut (both feet, sunk low, then out the other way), high knees through trash, and leaving a leg behind
  jumpcut: [tuck(P(30, -44, 6, 0, 0, 62, -52, 44, -58)), tuck(P(-12, -64, -30, 0, 0, 50, 26, 34, 4, 2)), tuck(P(18, -30, 24, 0, 0, 58, 8, -40, -76))],
  highstep: [tuck(P(14, -42, 14, 0, 0, 92, -14, -8, -20)), tuck(P(14, -16, 40, 0, 0, -8, -20, 92, -14))],
  rockstep: [tuck(P(-14, -48, -10, 0, 0, 58, 40, -20, -52)), tuck(P(24, -30, 20, 0, 0, 26, -44, 52, -10))],
  stiffrun: [P(16, -46, -14, 96, 96, 52, 4, -36, -80), P(18, -40, -8, 90, 98, 10, -50, 22, -10), P(16, -34, 0, 98, 94, -36, -80, 52, 4), P(18, -40, -8, 92, 98, 22, -10, 10, -50)],
  // the big men: out of the stance, a kick step back, the punch, sealing his man off, and finishing one on the ground
  fireout: [P(58, -62, -20, 10, 30, 74, -30, 30, -56), P(46, 40, 92, 34, 90, 62, -6, -24, -66), P(36, 78, 90, 72, 92, 44, -22, -22, -58)],
  kickstep: [P(16, 64, 104, 30, 102, 52, -34, 10, -40), P(14, 68, 106, 34, 104, 24, -24, 40, -46)],
  punch: [P(14, 10, 118, 6, 122, 44, -28, 8, -42), P(24, 86, 92, 82, 94, 46, -26, -14, -46)],
  seal: [P(20, 60, 108, 96, 86, 60, -14, -34, -60), P(24, 64, 110, 98, 84, 50, -24, -22, -66)],
  pancake: [P(62, 96, 96, 92, 98, -6, -40, -26, -60), P(66, 100, 98, 96, 100, -2, -34, -30, -56)],
  bull: [P(40, 78, 98, 74, 100, 62, -10, -34, -70), P(44, 82, 96, 78, 98, 20, -50, 16, -24)],
  rip: [P(38, -50, 20, 60, 92, 56, -8, -34, -66), P(30, 96, 158, 50, 88, 34, -28, -16, -56), P(34, 120, 176, 44, 84, 52, 0, -36, -74)],
  // the kicking game
  approach: [P(16, -40, 0, 30, 70, 46, 10, -30, -60), P(6, -60, -30, 60, 80, -30, -80, 26, 6)],
  kick: [P(-4, -58, -36, 74, 92, -44, -104, 16, 2), P(-12, -46, -30, 84, 100, 30, -34, 6, -4), P(-20, -36, -18, 70, 104, 96, 88, 2, -8), P(-14, -24, 0, 50, 92, 78, 48, -4, -14, 3)],
  punthold: [P(16, 62, 74, 58, 72, 22, -20, -10, -30)],
  track: [P(-8, 62, 116, 22, 92, 18, -18, -6, -30), P(-8, 66, 120, 26, 96, 14, -20, -2, -32)],
  basket: [P(16, 66, 112, 40, 110, 32, -30, 8, -40)],
  faircatch: [P(-4, 176, 160, 20, 60, 10, -8, -6, -16), P(-4, 160, 196, 20, 60, 10, -8, -6, -16)],
  // spiking it to stop the clock (sceneSpike), and the quarterback waving everybody up to the line
  spikeOver: [P(-12, 172, 196, 60, 96, 34, 0, -26, -34), P(24, 104, 74, 30, 60, 44, -16, -26, -56), P(48, 26, 8, -20, 10, 56, -24, -20, -66)],
  spikeChop: [P(4, 118, 166, 30, 80, 26, -14, -12, -30), P(26, 58, 40, 20, 60, 34, -22, -16, -42), P(30, 14, 4, 10, 46, 32, -22, -16, -42)],
  spikeTwo: [P(-14, 170, 190, 164, 186, 30, -6, -22, -34), P(28, 98, 76, 92, 72, 46, -20, -22, -54), P(52, 34, 14, 28, 10, 58, -30, -14, -64)],
  spikeSide: [P(-4, -70, -30, 50, 96, 30, -10, -24, -36), P(20, 30, 60, 30, 80, 40, -20, -22, -46), P(30, 66, 30, 10, 50, 44, -24, -20, -48)],
  spikeDrop: [P(10, 58, 96, 40, 90, 14, -8, -8, -16), P(18, 44, 40, 26, 70, 18, -12, -10, -20), P(6, 0, 12, 14, 40, 8, -4, -8, -8)],
  wave: [P(-2, 168, 186, 20, 60, 14, -6, -12, -18), P(2, 128, 176, 24, 66, 14, -6, -12, -18)],
  // the little things
  glance: [P(0, 4, 18, 20, 118, 6, 0, -8, -4)],
  tossref: [P(10, -30, 10, 14, 40, 14, -6, -16, -22), P(-2, 6, 14, 62, 88, 16, -4, -18, -24), P(-2, 6, 14, 84, 104, 12, -4, -14, -18)],
});
for (const k of ['plant']) POSES[`${k}c`] = POSES[k].map(tuck);   // the same cut with the ball tucked
export const TUCKED = new Set([...STRIDES].filter((k) => k.endsWith('c')).concat(['plantc', 'stutter', 'truck', 'deadleg', 'hurdle', 'slide', 'held', 'heldB', 'trip', 'shed', 'jumpcut', 'highstep', 'rockstep', 'glance', 'tossref', 'stiffrun', ...Object.keys(JUKES)]));   // the ball is in his front arm
export const GROUND_HANDS = new Set(['olset', 'dlset']), SEATED = new Set(['slide', 'lowscoop']);   // hands down, or his seat on the grass
// How he carries the ball in each pose: both hands on it, in his near hand (throwing), or tucked in his near arm because the far one is busy. Everything else: tucked in his front arm.
export const TWO_HANDS = new Set(['battwo', 'hands', 'shoulder', 'highpoint', 'scoop', 'catch', 'rollout', 'basket', 'punthold', 'qbready', 'qbpat', 'dropback', 'escape', 'reach', 'stretch', 'superman', 'layout', 'lowscoop']);
const NEAR_HAND = new Set(['throw', 'pump', 'qbhitch', 'onehand', 'spikeOver', 'spikeChop', 'spikeTwo', 'spikeSide', 'spikeDrop', 'divearm', 'lunge', 'layone']), NEAR_ARM = new Set(['stiff', 'stiffrun']);
export const carryOf = (pose) => (TWO_HANDS.has(pose) ? 'two' : NEAR_HAND.has(pose) ? 'hand' : NEAR_ARM.has(pose) ? 'near' : 'tuck');
