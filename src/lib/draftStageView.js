// The draft stage, alive: every frame of the light, the LEDs in the team's color, the crowd, the prospects waiting, and the pick's walk from the tunnel
// to the front (suit, then his new cap, then his jersey), with sparks, confetti and camera flashes. World: 480x270.
import { podium, SW, SH, LED, DOOR, FLOOR, MARK, TOWERS, LAMPS, buildCrowd } from './draftStageArt.js';
import { draftee, DW, DH } from './drafteeSprite.js';
import { brightness, mix } from './pixels.js';

// When each thing happens in a reveal, in seconds: the tunnel lights up, he walks out, stops, puts the cap on, holds the jersey up. quick: he's already there.
export const BEATS = { full: { door: 1.7, walk: 2.4, stop: 4.6, cap: 5, on: 5.6, hold: 6.2 }, big: { door: 1.2, walk: 1.6, stop: 3.4, cap: 3.7, on: 4.2, hold: 4.6 }, quick: { door: -1, walk: -1, stop: 0, cap: 0, on: 0, hold: 0.9 } };
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const clamp = (x) => Math.min(1, Math.max(0, x)), ease = (x) => { const k = clamp(x); return k * k * (3 - 2 * k); };
// A team color bright enough to be a light.
export const lightOf = (t) => { const c = t?.color || '#4a6cff', a = t?.accent || '#ffffff', b = brightness(c); return b > 0.24 ? c : brightness(a) > 0.3 && brightness(a) < 0.9 ? a : mix(c, '#ffffff', 0.45); };

function tint(c, x, y, r, hex, a, sy = 1) {
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, rgba(hex, a)); g.addColorStop(1, rgba(hex, 0));
  c.save(); c.translate(x, y); c.scale(1, sy); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore();
}

function leds(c, t, L, A, hype) {
  TOWERS.forEach(([x, y, w, h], s) => {   // chevrons climbing the towers
    c.save(); c.beginPath(); c.rect(x + 1, y + 1, w - 2, h - 2); c.clip(); c.fillStyle = rgba(L, 0.16); c.fillRect(x, y, w, h);
    const off = (t * (14 + hype * 40)) % 24;
    for (let k = -1; k < 6; k++) for (let i = 0; i < w; i++) { const yy = Math.round(y + h - k * 24 - off + Math.abs(i - w / 2) * 0.8); c.fillStyle = rgba(k % 2 ? A : L, 0.5 + 0.4 * hype); c.fillRect(x + i, yy, 1, 9); }
    c.restore(); tint(c, x + w / 2, y + h / 2, 70, L, 0.14 + 0.1 * hype); if (s) c.globalAlpha = 1;
  });
  for (let x = 12; x < SW - 12; x += 6) { const on = 0.35 + 0.65 * Math.max(0, Math.sin(x * 0.09 - t * (2 + hype * 5))); c.fillStyle = rgba(L, on); c.fillRect(x, FLOOR.front + 4, 4, 2); c.fillStyle = rgba(A, on * 0.6); c.fillRect(x, FLOOR.front + 9, 4, 1); }   // the front of the stage
  c.fillStyle = rgba(L, 0.9); c.fillRect(LED.x - 4, LED.y - 3, LED.w + 8, 1); c.fillRect(LED.x - 4, LED.y + LED.h + 2, LED.w + 8, 1); c.fillRect(LED.x - 4, LED.y - 3, 1, LED.h + 6); c.fillRect(LED.x + LED.w + 3, LED.y - 3, 1, LED.h + 6);
  for (let y = FLOOR.back; y < FLOOR.front; y += 1) { const k = (y - FLOOR.back) / (FLOOR.front - FLOOR.back), wob = Math.round(Math.sin(y * 1.3 + t * 2) * 1.5); const w = LED.w * 0.72 + 40 * k, g = c.createLinearGradient(240 - w, 0, 240 + w, 0); g.addColorStop(0, rgba(L, 0)); g.addColorStop(0.35, rgba(L, 0.3 * (1 - k))); g.addColorStop(0.65, rgba(L, 0.3 * (1 - k))); g.addColorStop(1, rgba(L, 0)); c.fillStyle = g; c.fillRect(240 - w + wob, y, w * 2, 1); }   // the wall on the glossy floor
}

function beams(c, t, L, focus) {
  c.save(); c.globalCompositeOperation = 'lighter';
  LAMPS.forEach((lx, i) => {
    const away = 240 + (lx - 240) * 1.1 + Math.sin(t * 0.55 + i * 1.7) * 62, tx = away + (MARK.x + (i - 3.5) * 3 - away) * focus, ty = FLOOR.front + 4, col = i % 2 ? '#ffffff' : L, w = 13 - 5 * focus;
    const g = c.createLinearGradient(lx, 26, tx, ty); g.addColorStop(0, rgba(col, 0.42)); g.addColorStop(0.5, rgba(col, 0.13)); g.addColorStop(1, rgba(col, 0.03));
    c.fillStyle = g; c.beginPath(); c.moveTo(lx - 1.5, 27); c.lineTo(lx + 1.5, 27); c.lineTo(tx + w, ty); c.lineTo(tx - w, ty); c.fill();
    tint(c, lx, 27, 9, col, 0.7); tint(c, tx, ty - 6, 26, col, 0.16 + focus * 0.05, 0.3);
  });
  c.restore();
}

function tunnel(c, t, L, k) {   // the light and smoke pouring out of it
  if (k <= 0) return; const D = DOOR;
  for (let y = 0; y < D.h - 3; y++) { const v = 0.35 + 0.65 * (y / D.h); c.fillStyle = rgba(mix(L, '#ffffff', 0.55), k * v * 0.95); c.fillRect(D.x + 1, D.y + 3 + y, D.w - 2, 1); }
  c.save(); c.globalCompositeOperation = 'lighter'; tint(c, D.x + D.w / 2, D.y + D.h - 4, 80, L, 0.5 * k, 0.55); c.restore();
  for (let i = 0; i < 16; i++) { const u = (t * 0.35 + i / 16) % 1, x = MARK.x + Math.sin(i * 2.4) * (12 + u * 78), y = FLOOR.back + 2 + u * 14 + Math.sin(i) * 3; tint(c, x, y, 10 + u * 16, '#dfe6ff', 0.17 * k * (1 - u), 0.5); }
}

function person(c, img, x, foot, s = 1) { const w = Math.round(DW * s), h = Math.round(DH * s); c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(x, foot, w * 0.42, 2.4 * s, 0, 0, 7); c.fill(); c.drawImage(img, Math.round(x - w / 2), Math.round(foot - h + 1), w, h); }

// The pick at time u of his reveal.
function pickWalk(c, pick, team, u, B) {
  if (u < B.walk) return;
  const k = clamp((u - B.walk) / Math.max(0.01, B.stop - B.walk)), foot = MARK.back + (MARK.front - MARK.back) * k, s = 0.72 + 0.28 * k, step = Math.floor(u * 7) % 4;
  const pose = u < B.stop ? ['walk', { step, dark: k < 0.18 }] : u < B.cap ? ['stand', {}] : u < B.on ? ['cap', { cap: u > B.cap + 0.15 }] : u < B.hold ? ['stand', { cap: true }] : ['hold', { cap: true, number: pick.player.number }];
  const bob = u < B.stop && step % 2 ? 1 : u > B.hold && u < B.hold + 0.25 ? 2 : 0;
  person(c, draftee(pick.player, team, pose[0], pose[1]), MARK.x, foot - bob, s);
}

function party(c, u, L, A, big) {   // sparks from both sides, then confetti
  if (u < 0) return;
  if (u < 2.2) for (const sx of [150, 330]) for (let i = 0; i < 46; i++) { const life = (u * 1.3 + i / 46) % 1, vx = Math.sin(i * 7.3) * 13, h = 62 + (i % 7) * 7, y = FLOOR.front - 4 - h * (1 - (1 - life * 1.35) ** 2) * 0.95; if (y > FLOOR.front) continue; c.fillStyle = life < 0.35 ? '#fffbe0' : life < 0.7 ? '#ffd35c' : rgba('#ff8a3c', 1 - life); c.globalAlpha = Math.min(1, (2.2 - u) * 3); c.fillRect(Math.round(sx + vx * life * 1.8), Math.round(y), 1, life < 0.4 ? 3 : 2); }
  c.globalAlpha = 1; if (!big) return;
  for (let i = 0; i < 150; i++) { const d = (i % 25) * 0.05, v = u - d; if (v < 0) continue; const y = -6 + v * (34 + (i % 9) * 5), x = (i * 53.7) % SW + Math.sin(v * 2.4 + i) * 9; if (y > SH) continue; const flip = Math.sin(v * 9 + i); c.fillStyle = [L, A, '#ffffff', '#ffd35c'][i % 4]; c.fillRect(Math.round(x), Math.round(y), 3, Math.abs(flip) > 0.4 ? 2 : 1); }
}

const HOST = { id: 'mfl-commissioner', nationality: 'USA' };   // the man at the podium
const crowd = { list: null };
function audience(c, t, L, A, hype) {
  crowd.list ||= buildCrowd();
  crowd.list.forEach((p) => {
    const jump = Math.round(Math.max(0, Math.sin(t * p.v * (1 + hype * 2.4) + p.p)) * (hype * 5 + 0.7)), r = Math.round(p.r), x = p.x, y = p.y - jump, [head, coat] = [['#1b1f33', '#121524'], ['#131627', '#0b0d19'], ['#090b15', '#05060d']][p.row];
    if (hype > 0.4 && (p.arm || p.p > 3)) { const ax = x + r + 2, up = 9 + p.row * 4; c.fillStyle = coat; c.fillRect(ax, y - up, 3 + p.row, up + 8); c.fillStyle = head; c.fillRect(ax, y - up - 2, 3 + p.row, 3); if (p.phone) { c.fillStyle = '#cfe0ff'; c.fillRect(ax - 1, y - up - 7, 5, 6); } }
    c.fillStyle = coat; c.fillRect(x - r - 4, y + r + 2, r * 2 + 8, 40); c.fillRect(x - r - 2, y + r + 1, r * 2 + 4, 1);
    c.fillStyle = rgba(L, 0.35); c.fillRect(x - r - 3, y + r + 2, r * 2 + 6, 1);
    c.fillStyle = head; c.fillRect(x - r, y - r + 2, r * 2, r * 2); c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, 1); c.fillRect(x - r + 2, y - r, r * 2 - 4, 1); c.fillRect(x - 2, y + r, 4, 3);
    if (p.cap) { c.fillStyle = rgba(p.team ? L : A, p.team ? 0.4 : 0.22); c.fillRect(x - r + 1, y - r + 1, r * 2 - 2, Math.round(r * 0.9)); }
    c.fillStyle = rgba(L, 0.5); c.fillRect(x - r + 2, y - r, r * 2 - 4, 1);   // the stage light on their heads
  });
}

// st: { team, mode: 'idle' | 'wait' | 'reveal', pick, u (seconds into the reveal), variant, waiting: [players], hype }
export function renderDraftStage(c, still, t, st) {
  const L = lightOf(st.team), A = st.team?.accent || '#ffffff', B = BEATS[st.variant] || BEATS.full, on = st.mode === 'reveal', u = on ? st.u : -1, landed = on && u >= B.stop;
  const focus = on ? ease((u - B.door) / 0.9) : 0, hype = on ? (landed ? 1 - 0.55 * clamp((u - B.hold - 3) / 4) : 0.35) : st.hype || 0;
  c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.drawImage(still, 0, 0);
  tint(c, 240, 150, 260, L, 0.16, 0.6); leds(c, t, L, A, hype); tunnel(c, t, L, on ? ease((u - B.door) / 0.5) * (1 - 0.6 * clamp((u - B.stop) / 1.5)) : 0.22);
  beams(c, t, L, focus);
  if (!on) (st.waiting || []).forEach((p, i, l) => person(c, draftee(p, null, 'stand'), 240 + (i - (l.length - 1) / 2) * 36, 212 - (Math.sin(t * 1.5 + i) > 0.96 ? 1 : 0)));
  person(c, draftee(HOST, null, 'stand'), 346, 197 + (Math.sin(t * 0.9) > 0.97 ? 1 : 0), 0.96); podium(c);
  if (on && st.pick?.player) pickWalk(c, st.pick, st.team, u, B);
  if (landed) { const f = u - B.hold; for (let i = 0; i < 7; i++) if (f > 0 && f < 3.5 && Math.sin(f * 11 + i * 9.1) > 0.9) { const x = (i * 71 + Math.floor(f * 4) * 37) % SW, y = 226 + ((i * 13) % 26); c.fillStyle = '#fff'; c.fillRect(x - 3, y, 7, 1); c.fillRect(x, y - 3, 1, 7); tint(c, x, y, 18, '#ffffff', 0.7); } }
  party(c, on ? u - B.hold : -1, L, A, st.variant !== 'quick'); audience(c, t, L, A, hype);
  const v = c.createRadialGradient(240, 130, 120, 240, 130, 300); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); c.fillStyle = v; c.fillRect(0, 0, SW, SH);
}
