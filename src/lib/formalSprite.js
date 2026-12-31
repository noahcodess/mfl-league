// The award show's people, whole and in pixels: players in a suit with their team's color as the tie, coaches in their own clothes. Facing us (standing, a small step, the trophy
// going up) or turned to walk across the stage. Each drawing is made once and kept. Their faces and clothes come from drafteeSprite and coachDraw.
import { shade } from './pixels.js';
import { drawHair } from './portraitHair.js';
import { HEADS, drawFace, drawMouthAndBeard } from './portraitFace.js';
import { looksFor } from './portraitLooks.js';
import { suitColor } from './portraitSuit.js';
import { suitBody, closeEyes } from './drafteeSprite.js';
import { drawShirt, drawPants, drawGlasses } from './coachDraw.js';
import { drawTorso } from './formalTorso.js';
import { joint, walkPose, frontHands, WALK_CUP } from './formalPose.js';

export const FW = 56, FH = 76, OX = 12, OY = 18;   // the canvas, and where the 32x56 body sits in it (room for a trophy overhead and a long step)
const INK = '#120c0c';

// ox, oy: where its (0, 0) lands.
function grid(ox = OX, oy = OY) {
  const px = new Array(FW * FH).fill(null), at = (x, y) => (y + oy) * FW + x + ox, ok = (x, y) => x + ox >= 0 && x + ox < FW && y + oy >= 0 && y + oy < FH;
  const g = { px, set(x, y, c) { if (c && ok(x, y)) px[at(x, y)] = c; }, get(x, y) { return ok(x, y) ? px[at(x, y)] : null; }, wipe(x, y) { if (ok(x, y)) px[at(x, y)] = null; },
    row(y, a, b, c) { for (let x = a; x <= b; x++) g.set(x, y, c); }, rect(x, y, w, h, c) { for (let j = 0; j < h; j++) g.row(y + j, x, x + w - 1, c); } };
  return g;
}

// A sleeve, a trouser leg or a forearm: w wide, lit on our left. short: past this much of it, it's bare skin.
function limb(g, [ax, ay], [bx, by], w, c) {
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) * 2) || 1, hi = shade(c, 1.16), lo = shade(c, 0.7);
  for (let i = 0; i <= n; i++) { const x = Math.round(ax + (bx - ax) * i / n - w / 2), y = Math.round(ay + (by - ay) * i / n); for (let k = 0; k < w; k++) for (let j = 0; j < 2; j++) g.set(x + k, y + j, k === 0 ? hi : k === w - 1 ? lo : c); }
}
const hand = (g, [x, y], c) => { const a = Math.round(x - 1.5), b = Math.round(y - 1); g.rect(a, b, 4, 3, c); g.row(b + 2, a + 1, a + 2, shade(c, 0.82)); };

// Who he is and what he's wearing. look: a coach's look, or null for a player.
export function dress(player, team, look) {
  if (look) {
    const short = look.shirt === 'tee' || look.shirt === 'polo', dressy = look.pants === 'slacks' || look.shirt === 'suit';
    return { id: JSON.stringify(look), L: look, coach: true, kind: look.shirt, top: look.shirtColor, pants: look.pantsColor, short, shorts: look.pants === 'shorts', skin: look.skin, shoe: dressy ? '#17130f' : '#ececec', tie: '#b3261e' };
  }
  const suit = suitColor(player.id);
  return { id: `${player.id}|${team?.id}`, L: { ...looksFor(player), eyeBlack: false, headband: false, chain: false }, kind: 'suit', top: suit, pants: shade(suit, 0.88), skin: looksFor(player).skin, shoe: '#1a1411', tie: team?.color || '#8c1f2b', cuff: '#f3f0e8' };
}

function head(g, m, blink, turned) {   // turned: the same face looking to our right (his features slide over, and the far cheek goes)
  const h = turned ? grid() : g, shape = HEADS[m.L.head] || HEADS.oval;
  drawFace(h, m.L, shape); if (blink) closeEyes(h, m.L); drawMouthAndBeard(h, m.L, shape); drawHair(h, m.L, shape); if (m.coach) drawGlasses(h, m.L);
  if (!turned) return;
  for (let y = -6; y <= 23; y++) {
    let a = 99, b = -99; for (let x = -4; x < 36; x++) if (h.get(x, y)) { a = Math.min(a, x); b = Math.max(b, x); }
    const by = y >= 9 && y <= 21 ? 2 : 1;
    for (let x = a; x <= b; x++) g.set(x + 1, y + turned.rise, h.get(Math.max(a, x - by), y) || h.get(x, y));
  }
}

function sleeve(g, m, shoulder, elbow, end, far) {   // one arm, and the hand on the end of it
  const c = far ? shade(m.top, 0.74) : m.top, skin = far ? shade(m.skin, 0.84) : m.skin;
  limb(g, elbow, end, 4, m.short ? skin : c); limb(g, shoulder, elbow, 4, m.short ? skin : c);
  if (m.short) limb(g, shoulder, [(shoulder[0] + elbow[0]) / 2, (shoulder[1] + elbow[1]) / 2 + 1], 4, c);
  else if (m.cuff) limb(g, [end[0] * 0.92 + elbow[0] * 0.08, end[1] * 0.92 + elbow[1] * 0.08], end, 4, m.cuff);
  hand(g, end, skin);
}

function leg(g, m, l, far) {
  const c = far ? shade(m.pants, 0.66) : m.pants, skin = far ? shade(m.skin, 0.8) : m.skin, shoe = far ? shade(m.shoe, 0.75) : m.shoe, [x, y] = [Math.round(l.foot[0]), Math.round(l.foot[1])];
  limb(g, l.knee, l.ankle, m.shorts ? 4 : 5, m.shorts ? skin : c); limb(g, l.hip, l.knee, 6, c);
  if (m.shorts) limb(g, [l.ankle[0], l.ankle[1] - 1.5], l.ankle, 4, '#e9e9e9');
  g.rect(x - 3, y, 7, 2, shoe); g.row(y, x - 2, x + 1, shade(shoe, 1.5)); g.row(y + 1, x - 3, x + 4, shade(shoe, 0.7));   // the shoe, toe to the right
  if (l.tip < 0) { g.set(x + 4, y - 1, shoe); g.set(x + 3, y - 1, shoe); g.wipe(x + 4, y + 1); g.wipe(x + 3, y + 1); }   // landing on the heel
  if (l.tip > 0) { g.rect(x - 4, y - 1, 3, 2, shoe); g.wipe(x - 3, y + 1); g.wipe(x - 2, y + 1); }   // pushing off the toe
}

function side(g, m, o) {
  const p = walkPose(o.frame || 0, o.size ?? 1), r = p.rise;
  const fs = [21, 27.5 + r], fh = [WALK_CUP[0], WALK_CUP[1] + r], fe = joint(...fs, ...fh, 6, 6, -1);
  leg(g, m, p.far, true); sleeve(g, m, fs, fe, fh, true); leg(g, m, p.near); drawTorso(g, m, r); head(g, m, o.blink, { rise: r }); hand(g, fh, shade(m.skin, 0.9)); sleeve(g, m, p.arm.shoulder, p.arm.elbow, p.arm.hand);
}

function front(g, m, o) {
  const h = frontHands(o.up || 0);
  if (m.coach) { drawShirt(g, m.L); drawPants(g, m.L); } else suitBody(g, 'bare', 0, { suit: m.top, hi: shade(m.top, 1.18), lo: shade(m.top, 0.68), pants: m.pants, skin: m.skin, tie: m.tie });
  for (let y = 25; y <= 41; y++) [0, 1, 2, 3, 4, 5, 6, 25, 26, 27, 28, 29, 30, 31].forEach((x) => g.wipe(x, y));   // his arms are drawn fresh, wherever they are
  for (let y = 26; y <= 40; y++) { g.set(7, y, shade(m.top, 0.78)); g.set(24, y, shade(m.top, 0.62)); }
  if (o.step) { const n = 3, a = o.step === 1 ? 7 : 16; for (let y = 46; y <= 55; y++) for (let x = a; x < a + 9; x++) { const c = g.get(x, y + n); if (y + n <= 55 && c) g.set(x, y, c); else if (y > 55 - n) g.wipe(x, y); } }   // a foot off the floor
  const wide = 0.8 + 4 * Math.sin(Math.min(1, o.up || 0) * Math.PI);   // his elbows come out as the trophy goes up
  const arms = () => [[[5.5, 27.5], h.left, -1], [[26, 27.5], h.right, 1]].forEach(([s, to, out]) => sleeve(g, m, s, [(s[0] + to[0]) / 2 + out * wide, (s[1] + to[1]) / 2 + 1], to));
  const over = o.up > 0.35; if (!over) arms(); head(g, m, o.blink); if (over) arms();
}

const cache = new Map();
// o: { pose: 'front' | 'side', up 0..1, step 0|1|2, frame, size, blink }. Always turned to our right: the stage flips it.
export function formal(m, o = {}) {
  const key = `${m.id}|${o.pose}|${o.up || 0}|${o.step || 0}|${o.frame || 0}|${o.size ?? 1}|${!!o.blink}`; if (cache.has(key)) return cache.get(key);
  const g = grid(0, 0), body = grid(); (o.pose === 'side' ? side : front)(body, m, o);
  body.px.forEach((c, i) => { if (c) { g.px[i] = c; return; } const x = i % FW, y = Math.floor(i / FW); if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < FW && body.px[(y + b) * FW + x + a])) g.px[i] = INK; });
  const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; const ctx = cv.getContext('2d');
  g.px.forEach((c, i) => { if (c) { ctx.fillStyle = c; ctx.fillRect(i % FW, Math.floor(i / FW), 1, 1); } });
  cache.set(key, cv); return cv;
}
