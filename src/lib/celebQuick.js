// The quick celebrations after a play (not a touchdown): a first down, a sack, a takeaway, a stop, a kick. Same format as
// celebMoves. Side-on moves face the way he's pointing; `aim` ones face us but point his way too (mirrored when that's left). The last
// key is him standing there again, so each one ends by itself. celebPlay.js decides who does which, and when.
import { F, S, both, UP, FLEX, PUMP } from './celebPose.js';

const TALL = { tilt: -4, nu: 40, nf: 96, fu: 8, ff: 20, nt: 6, ns: 0, ft: -6, fs: -4 };   // standing tall, the ball tucked in his near arm
const OUT = { nt: 38, ns: 6, ft: -26, fs: -30 }, POINT = { tilt: 12, nu: 40, nf: 96, fu: 92, ff: 92, ...OUT };   // a big step, his far arm thrown out toward the end zone
const AIM = { lU: 92, lF: 91, lean: 7, rU: 24, rF: -50, lT: 14, lS: 10, long: 1.5 };   // the same thing facing us
const COCK = { lU: 156, lF: 172, rU: 24, rF: -50, lean: -4, long: 1.5 }, FOLD = { rU: 8, rF: -86, lU: 8, lF: -80 };   // the arm up, ready to point; arms folded across his chest
const END = [0.24, S({ ...TALL, tilt: 0 })], DONE = [0.24, F()], hold = (k) => k.length - 1;
const seq = (keys, more = {}) => ({ keys, loop: hold(keys), ...more });

export const QUICK = {
  // first downs, the everyday ones
  fdPoint: seq([[0.16, F()], [0.18, F({ ...COCK, lean: -8 })], [0.1, F(AIM)], [0.8, F({ ...AIM, lean: 10 })], DONE], { label: 'Points', aim: 1 }),
  fdBall: seq([[0.18, S(TALL)], [0.14, S({ ...TALL, tilt: -6, nu: -20, nf: 40 })], [0.12, S({ ...POINT, nu: 94, nf: 92, fu: -34, ff: -20 })], [0.7, S({ ...POINT, tilt: 15, nu: 96, nf: 94, fu: -34, ff: -20 })], END], { label: 'Ball out front' }),
  fdHelmet: seq([[0.16, F()], ...[0, 1].flatMap(() => [[0.12, F({ lU: 112, lF: 208, head: 3 })], [0.08, F({ lU: 100, lF: 232, head: -5, lean: -2 })]]), [0.1, F({ lU: 130, lF: 160, lean: -4 })], [0.12, F(AIM)], [0.7, F({ ...AIM, lean: 9 })], DONE], { label: 'Bangs his helmet twice, then points', aim: 1 }),
  fdChop: seq([[0.16, F()], ...[0, 1, 2].flatMap(() => [[0.15, F(COCK)], [0.09, F(AIM)]]), [0.5, F({ ...AIM, lean: 9 })], DONE], { label: 'The chop', aim: 1 }),
  fdDust: seq([[0.18, F()], [0.16, F({ rU: 34, rF: -108, head: 8 })], ...[0, 1].flatMap(() => [[0.1, F({ rU: 48, rF: -84, head: 8 })], [0.1, F({ rU: 34, rF: -112, head: 8 })]]), [0.14, F(AIM)], [0.65, F({ ...AIM, lean: 9 })], DONE], { label: 'Dusts off his shoulder, then points', aim: 1 }),
  fdCool: seq([[0.2, F(FOLD)], [0.24, F({ ...FOLD, head: -7 })], [0.2, F({ ...FOLD, head: 2 })], [0.24, F({ ...FOLD, head: -7 })], [0.45, F({ ...FOLD, head: 3, lean: -3 })], DONE], { label: 'Arms folded, a nod' }),
  five: seq([[0.18, S({ tilt: 0, nu: 60, nf: 110, fu: 10, ff: 30 })], [0.14, S({ tilt: -6, nu: 150, nf: 172, fu: 10, ff: 30 })], [0.1, S({ tilt: 8, nu: 122, nf: 122, fu: -14, ff: 10, nt: 16, ns: 0, ft: -14, fs: -16 })], [0.24, S({ tilt: 6, nu: 126, nf: 132, fu: -10, ff: 14 })], END], { label: 'High five' }),   // two of them, then he points
  // first downs that mean more
  fdFlex: seq([[0.18, both(92, 92)], [0.14, F(FLEX)], [0.5, F({ ...FLEX, rK: 2, lK: 2, head: -6 })], [0.16, F({ lU: 158, lF: 172, rU: 30, rF: -30, lean: -6, long: 1.5 })], [0.12, F({ ...AIM, lift: 4 })], [0.8, F({ ...AIM, lean: 10 })], DONE], { label: 'Flexes, then points', aim: 1 }),
  fdRoar: seq([[0.18, both(70, 60, { lean: 0 })], [0.14, both(50, 26, { rK: 3, lK: 3, head: -7 })], [0.14, both(56, 34, { rK: 3, lK: 3, head: 7 })], [0.14, both(50, 26, { rK: 4, lK: 4, head: -7 })], [0.14, both(56, 34, { rK: 3, lK: 3, head: 7 })], [0.14, F({ lU: 158, lF: 172, rU: 30, rF: -30, lean: -6, long: 1.5 })], [0.12, F(AIM)], [0.7, F({ ...AIM, lean: 10 })], DONE], { label: 'Lets out a roar, then points', aim: 1 }),
  fdJump: seq([[0.18, F({ rK: 5, lK: 5, rU: 20, rF: -10, lU: 20, lF: -10 })], [0.22, F({ lU: 162, lF: 176, rU: 34, rF: -40, lift: 20, rK: 3, long: 1.6 })], [0.2, F({ lU: 96, lF: 190, rU: 34, rF: -40, rK: 2, lK: 2 })], [0.14, F(AIM)], [0.7, F({ ...AIM, lean: 9 })], DONE], { label: 'Leaps with a fist pump, then points', aim: 1 }),
  // takeaways
  ballUp: { label: 'Holds the ball up', loop: 2, keys: [[0.2, F({ rU: 60, rF: 100, lU: 30, lF: 10 })], [0.16, F({ rU: 160, rF: 176, lU: 74, lF: 82, long: 1.6 })], [0.2, F({ rU: 162, rF: 178, lU: 74, lF: 84, long: 1.6, lift: 6, rK: 3, lK: 3 })], [0.17, F({ rU: 160, rF: 172, lU: 78, lF: 88, long: 1.6, lean: -4 })], [0.2, F({ rU: 162, rF: 178, lU: 74, lF: 84, long: 1.6, lift: 6, rK: 3, lK: 3 })], [0.17, F({ rU: 160, rF: 172, lU: 70, lF: 78, long: 1.6, lean: 4 })]] },
  cradle: { label: 'Rocks it like a baby', loop: 1, keys: [[0.24, both(4, -84)], [0.42, both(4, -84, { lean: 10, head: 7, x: 4 })], [0.42, both(4, -84, { lean: -10, head: -7, x: -4 })]] },
  bow: { label: 'Takes a bow', loop: 4, keys: [[0.24, S({ ...TALL, tilt: -2 })], [0.4, S({ tilt: 62, nu: 20, nf: -30, fu: -60, ff: -50, nt: 4, ns: 0, ft: -4, fs: 0 })], [0.42, S({ tilt: 64, nu: 20, nf: -30, fu: -60, ff: -50, nt: 4, ns: 0, ft: -4, fs: 0 })], [0.3, S({ ...TALL, tilt: -6 })], ...PUMP] },
  ourBall: { label: 'Our ball!', loop: 1, aim: 1, keys: [[0.2, F()], [0.18, F(COCK)], [0.1, F(AIM)], [0.34, F({ ...AIM, lean: 9 })]] },
  // sacks
  stomp: { label: 'Stomps around, roaring', loop: 0, keys: [[0.16, both(62, 104, { rK: 8, lean: 5 })], [0.12, both(54, 90, { lean: 2, head: -5 })], [0.16, both(62, 104, { lK: 8, lean: -5 })], [0.12, both(54, 90, { lean: -2, head: 5 })]] },
  crab: { label: 'Flexes over him', loop: 2, keys: [[0.2, both(80, 86)], [0.18, both(48, -46, { rK: 3, lK: 3 })], [0.22, both(44, -56, { rK: 4, lK: 4, head: 6 })], [0.22, both(48, -46, { rK: 3, lK: 3, head: -6 })]] },
  nightNight: { label: 'Night night', loop: 1, keys: [[0.28, both(64, 236, { lean: 8, head: 14 })], [0.6, both(64, 238, { lean: 11, head: 18 })], [0.6, both(64, 236, { lean: 8, head: 13 })]] },
  hammer: { label: 'Brings the hammer down', loop: 5, keys: [[0.22, S({ tilt: -14, nu: 160, nf: 178, fu: 154, ff: 172, nt: 14, ns: -8, ft: -16, fs: -14 })], [0.1, S({ tilt: 34, nu: 54, nf: 40, fu: 48, ff: 36, nt: 56, ns: -10, ft: -20, fs: -46 })], [0.3, S({ tilt: 32, nu: 54, nf: 40, fu: 48, ff: 36, nt: 56, ns: -10, ft: -20, fs: -46 })], [0.2, both(70, 60)], [0.16, F(FLEX)], [0.3, F({ ...FLEX, head: 8 })], [0.3, F({ ...FLEX, head: -8 })]] },
  // stops, breakups, a safety
  noGood: seq([[0.18, both(60, 40)], ...[0, 1, 2].flatMap(() => [[0.15, both(34, -52, { rK: 2, lK: 2 })], [0.15, both(74, 78, { rK: 1, lK: 1 })]]), [0.2, both(80, 84)], DONE], { label: 'Waves it off' }),
  wag: seq([[0.2, F({ lU: 74, lF: 168, rU: 18, rF: -40 })], ...[0, 1, 2].flatMap(() => [[0.13, F({ lU: 74, lF: 150, rU: 18, rF: -40, head: 5 })], [0.13, F({ lU: 74, lF: 188, rU: 18, rF: -40, head: -5 })]]), DONE], { label: 'Wags his finger', aim: 1 }),
  safety: { label: 'Safety!', loop: 1, keys: [[0.22, both(150, 214, { long: 1.5 })], [0.3, both(152, 216, { long: 1.5, lift: 5, rK: 2, lK: 2 })], [0.2, both(150, 214, { long: 1.5 })]] },
  // kickers
  kickPump: seq([[0.3, S({ ...TALL, nu: 6, nf: 14 })], [0.2, S({ tilt: -8, nu: 60, nf: 150, fu: 10, ff: 30, nt: 50, ns: -40, ft: -6, fs: -8 })], [0.12, S({ tilt: 16, nu: 40, nf: 70, fu: -20, ff: 10, ...OUT })], [0.16, S({ tilt: -4, nu: 66, nf: 156, fu: 10, ff: 30, nt: 20, ns: -8, ft: -10, fs: -12 })], [0.12, S({ tilt: 14, nu: 40, nf: 70, fu: -20, ff: 10, ...OUT })], [0.2, F(UP)], [0.6, F({ ...UP, lean: 3 })], DONE], { label: 'Fist pumps' }),
};
