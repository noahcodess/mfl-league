// The photographers and video crews working the corners of the field, on their cameras the whole game: some down on a knee with a long lens, some standing, one with a TV camera on his
// shoulder and one behind a tripod. They keep facing the field and barely move (a click, a flash after a big play). Drawn with the sidelines (sidelineCast).
import { POSES, TWO_HANDS } from './fieldPoses.js';
import { coachFigure, coachShot } from './coachFigure.js';
import { coachLooks } from './coachLooks.js';

const P = (...a) => a;
Object.assign(POSES, { lens: [P(3, 62, 142, 70, 132, 8, -2, -8, -4)], lensLow: [P(8, 58, 138, 66, 128, 84, 0, -8, -92)], shoulderCam: [P(-1, 84, 158, 34, 128, 9, -2, -10, -6)] });
for (const k of ['lens', 'lensLow', 'shoulderCam']) TWO_HANDS.add(k);
const VESTS = ['#8c9198', '#2b2e36', '#c9b27a', '#3f5570', '#e0632b', '#4a5a3a'];
// x: yard line, lat: yards from the middle. Only the corners: the end zones and the walls behind them stay clear for a celebration.
const ENDS = [[-13.6, 17.5, 'lensLow'], [-14.6, 20, 'lens'], [-13.4, 22.6, 'lensLow'], [-14.4, 25.2, 'shoulderCam'], [-13.2, 27.8, 'lensLow']], SIDES = [[4.2, 30.6, 'lensLow'], [7.4, 31, 'tripod'], [10.4, 30.4, 'lens'], [13.6, 30.7, 'lensLow']];
let crew = null;
function people() {
  if (crew) return crew; crew = [];
  for (const end of [0, 1]) for (const z of [-1, 1]) for (const [i, [x, lat, kind]] of [...ENDS, ...SIDES].entries()) {
    const id = `press-${end}-${z}-${i}`, n = end * 20 + (z + 1) * 10 + i, face = end ? -1 : 1, L = { ...coachLooks({ coach_id: id }, null), shirt: ['jacket', 'tee', 'quarterzip', 'hoodie'][n % 4], shirtColor: VESTS[(n * 5 + 2) % VESTS.length], bare: kind.startsWith('lens') };
    if ((n * 7) % 11 < 2) continue; crew.push({ x: end ? 100 - x : x, lat: z * lat, kind, face: i >= ENDS.length ? face * (n % 2 ? 1 : -1) : face, fig: coachFigure(L, id), n });
  }
  return (crew = crew.sort((a, b) => a.lat - b.lat));
}
// put, seen, shadow: the sideline's own drawing helpers. near: the ones on our side of the field, which go in front of the players. flash: seconds since something worth a picture happened.
export function drawPress(ctx, v, { put, seen, shadow }, near, t, flash) {
  for (const m of people()) {
    if (near !== m.lat > 26.7 || !seen(v, m.x, m.lat)) continue; const pose = m.kind === 'tripod' ? 'lens' : m.kind; shadow(ctx, v, m.x, m.lat, 7);
    const img = coachShot(m.fig, 'side', pose, 0, m.face), [X, Y, q] = put(ctx, v, img, m.x, m.lat), hx = X + ((img.hand[0] + img.hand2[0]) / 2) * q, hy = Y + ((img.hand[1] + img.hand2[1]) / 2) * q, u = q, f = m.face, r = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(f > 0 ? hx + x * u : hx - (x + w) * u), Math.round(hy + y * u), Math.max(1, Math.round(w * u)), Math.max(1, Math.round(h * u))); };
    if (m.kind === 'shoulderCam' || m.kind === 'tripod') { if (m.kind === 'tripod') { const g = v.sy(m.lat) - hy, n = g / u; for (const s of [-1, 1]) for (let k = 0; k < 8; k++) r(3 + s * k * 0.7, 2 + (k * n) / 8, 1.4, n / 8 + 1, '#33373f'); r(2.6, 2, 1.4, n - 2, '#4b505a'); } r(-7, -5, 15, 8, '#1b1d22'); r(-7, -5, 15, 1.4, '#4b505a'); r(8, -4, 5, 6, '#0c0d10'); r(12, -5, 2, 8, '#2b2e36'); r(-4, -8, 7, 3, '#2b2e36'); r(-6, -3, 2, 2, '#e2433b'); }
    else { r(-2, -4, 6, 7, '#16181c'); r(-1, -6, 3, 2, '#16181c'); r(4, -3, m.n % 3 ? 11 : 6, 5, m.n % 3 ? '#e6e4dc' : '#24272e'); r(m.n % 3 ? 15 : 10, -4, 3, 7, '#1b1d22'); if (flash != null && flash < 3 && Math.floor(t * 9 + m.n * 3.7) % 13 === 0) { r(0, -9, 4, 4, '#ffffff'); r(-3, -12, 10, 10, 'rgba(255,255,255,0.35)'); } }
  }
}
