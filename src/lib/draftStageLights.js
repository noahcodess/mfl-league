// The light on the draft stage: LED towers and strips in the team's color, the beams, the glow and smoke from the tunnel, sparks, confetti, and the
// photographers' flashes. Anything that moves takes a phase that only ever adds up (draftStageView), so a change of mood never makes it skip.
import { SW, SH, LED, DOOR, FLOOR, MARK, TOWERS, LAMPS } from './draftStageArt.js';
import { mix } from './pixels.js';

export const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
export function tint(c, x, y, r, hex, a, sy = 1) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(hex, a)); g.addColorStop(1, rgba(hex, 0));
  c.save(); c.translate(x, y); c.scale(1, sy); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
}

const STEP = 24, LOOP = STEP * 2;   // the chevrons go one color, the other color: the pattern only repeats every second one
export function leds(c, F, L, A) {
  const hype = F.hype;
  TOWERS.forEach(([x, y, w, h]) => {   // chevrons climbing the towers
    c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.fillStyle = rgba(L, 0.16); c.fillRect(x, y, w, h);
    const off = F.arrows % LOOP;
    for (let k = -3; k < 6; k++) for (let i = 0; i < w; i++) { const yy = Math.round(y + h - k * STEP - off + Math.abs(i - w / 2) * 0.8); c.fillStyle = rgba(k & 1 ? A : L, 0.5 + 0.4 * hype); c.fillRect(x + i, yy, 1, 9); }
    c.restore(); tint(c, x + w / 2, y + h / 2, 70, L, 0.14 + 0.1 * hype);
  });
  for (let x = 12; x < SW - 12; x += 6) { const on = 0.35 + 0.65 * Math.max(0, Math.sin(x * 0.09 - F.strip)); c.fillStyle = rgba(L, on); c.fillRect(x, FLOOR.front + 4, 4, 2); c.fillStyle = rgba(A, on * 0.6); c.fillRect(x, FLOOR.front + 9, 4, 1); }   // the front of the stage
  c.fillStyle = rgba(L, 0.9); c.fillRect(LED.x - 4, LED.y - 3, LED.w + 8, 1); c.fillRect(LED.x - 4, LED.y + LED.h + 2, LED.w + 8, 1); c.fillRect(LED.x - 4, LED.y - 3, 1, LED.h + 6); c.fillRect(LED.x + LED.w + 3, LED.y - 3, 1, LED.h + 6);
  for (let y = FLOOR.back; y < FLOOR.front; y += 1) { const k = (y - FLOOR.back) / (FLOOR.front - FLOOR.back), wob = Math.round(Math.sin(y * 1.3 + F.t * 2) * 1.5), w = LED.w * 0.72 + 40 * k, g = c.createLinearGradient(240 - w, 0, 240 + w, 0); g.addColorStop(0, rgba(L, 0)); g.addColorStop(0.35, rgba(L, 0.3 * (1 - k))); g.addColorStop(0.65, rgba(L, 0.3 * (1 - k))); g.addColorStop(1, rgba(L, 0)); c.fillStyle = g; c.fillRect(240 - w + wob, y, w * 2, 1); }   // the wall on the glossy floor
}

export function beams(c, F, L) {
  c.save(); c.globalCompositeOperation = 'lighter';
  LAMPS.forEach((lx, i) => {
    const away = 240 + (lx - 240) * 1.1 + Math.sin(F.t * 0.55 + i * 1.7) * 62, tx = away + (MARK.x + (i - 3.5) * 3 - away) * F.focus, ty = FLOOR.front + 4, col = i % 2 ? '#ffffff' : L, w = 13 - 5 * F.focus;
    const g = c.createLinearGradient(lx, 26, tx, ty); g.addColorStop(0, rgba(col, 0.42)); g.addColorStop(0.5, rgba(col, 0.13)); g.addColorStop(1, rgba(col, 0.03));
    c.fillStyle = g; c.beginPath(); c.moveTo(lx - 1.5, 27); c.lineTo(lx + 1.5, 27); c.lineTo(tx + w, ty); c.lineTo(tx - w, ty); c.fill();
    tint(c, lx, 27, 9, col, 0.7); tint(c, tx, ty - 6, 26, col, 0.16 + F.focus * 0.05, 0.3);
  });
  c.restore();
}

export function tunnel(c, F, L) {   // the light and smoke pouring out of it
  const k = F.glow, D = DOOR; if (k <= 0) return;
  for (let y = 0; y < D.h - 3; y++) { const v = 0.35 + 0.65 * (y / D.h); c.fillStyle = rgba(mix(L, '#ffffff', 0.55), k * v * 0.95); c.fillRect(D.x + 1, D.y + 3 + y, D.w - 2, 1); }
  c.save(); c.globalCompositeOperation = 'lighter'; tint(c, D.x + D.w / 2, D.y + D.h - 4, 80, L, 0.5 * k, 0.55); c.restore();
  for (let i = 0; i < 16; i++) { const u = (F.t * 0.35 + i / 16) % 1, x = MARK.x + Math.sin(i * 2.4) * (12 + u * 78), y = FLOOR.back + 2 + u * 14 + Math.sin(i) * 3; tint(c, x, y, 10 + u * 16, '#dfe6ff', 0.17 * k * (1 - u) * Math.min(1, u * 8), 0.5); }
}

// u: seconds since the jersey went up. big: how much confetti, 0 to 1.
export function party(c, u, L, A, big) {
  if (u < 0 || !big) return;
  if (u < 2.2) for (const sx of [150, 330]) for (let i = 0; i < 46; i++) { const life = (u * 1.3 + i / 46) % 1, vx = Math.sin(i * 7.3) * 13, h = 62 + (i % 7) * 7, y = FLOOR.front - 4 - h * (1 - (1 - life * 1.35) ** 2) * 0.95; if (y > FLOOR.front) continue; c.fillStyle = life < 0.35 ? '#fffbe0' : life < 0.7 ? '#ffd35c' : rgba('#ff8a3c', 1 - life); c.globalAlpha = Math.min(1, (2.2 - u) * 3); c.fillRect(Math.round(sx + vx * life * 1.8), Math.round(y), 1, life < 0.4 ? 3 : 2); }
  c.globalAlpha = 1;
  for (let i = 0; i < 150 * big; i++) { const d = (i % 25) * 0.05, v = u - d; if (v < 0) continue; const y = -6 + v * (34 + (i % 9) * 5), x = (i * 53.7) % SW + Math.sin(v * 2.4 + i) * 9; if (y > SH) continue; const flip = Math.sin(v * 9 + i); c.fillStyle = [L, A, '#ffffff', '#ffd35c'][i % 4]; c.fillRect(Math.round(x), Math.round(y), 3, Math.abs(flip) > 0.4 ? 2 : 1); }
}

// Camera flashes, all over the building: most from the photographers in front and at the sides (press: [x, y] of each camera), some from the seats behind them, and tiny ones far
// up in the upper deck. A few while he walks, a storm when the jersey goes up, then a trickle. fame: 1 for the first pick, close to nothing by round 3.
const dice = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const RATE = 24, TRIES = 5, LIFE = 0.17;
export function flashes(c, u, B, fame, press) {
  if (u < B.walk) return;
  const pace = (s) => fame * (s < B.stop ? 5 : s < B.hold ? 9 : s < B.hold + 1.4 ? 70 : s < B.hold + 3.4 ? 28 : 9);
  let lit = 0; const now = Math.floor(u * RATE);
  for (let s = now - Math.ceil(LIFE * RATE); s <= now; s++) for (let j = 0; j < TRIES; j++) {
    const at = s / RATE, a = 1 - (u - at) / LIFE; if (a <= 0 || a > 1 || dice(s, j) > pace(at) / (RATE * TRIES)) continue;
    const who = dice(s, j + 9), x0 = dice(s, j + 17) * SW, y0 = dice(s, j + 29), spot = who < 0.72 && press.length ? press[Math.floor(dice(s, j + 17) * press.length)] : null, far = !spot && who > 0.88;
    const [x, y] = spot || (far ? [x0 < 240 ? x0 * 0.34 : 480 - (480 - x0) * 0.34, 130 + y0 * 38] : [x0, 238 + y0 * 22]), r = far ? 1 : 3;
    lit += far ? 0.3 : 1; c.globalAlpha = Math.min(1, a * 1.4); c.fillStyle = '#ffffff'; c.fillRect(Math.round(x) - r, Math.round(y), r * 2 + 1, 1); c.fillRect(Math.round(x), Math.round(y) - r, 1, r * 2 + 1); c.globalAlpha = 1; tint(c, x, y, far ? 6 : 26, '#ffffff', a * (far ? 0.5 : 0.65));
  }
  if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; tint(c, MARK.x, 190, 46, '#ffffff', Math.min(0.2, lit * 0.045)); c.restore(); }   // all that light on him
}
