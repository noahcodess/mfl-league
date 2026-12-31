// The football: pointed ends, laces and a highlight, turned to point the way it's flying. Passes spiral (the laces flash),
// kicks tumble end over end, a batted ball twists every which way, deflections and throws made while getting hit wobble like a duck, a loose ball tumbles as it
// bounces, a shadow on the grass shows where it is over the field, and a short trail shows the path of a throw.
import { TWO_HANDS } from './fieldPoses.js';
import { ART, ballColors, ballStyle } from './ballArt.js';

const cache = new Map();

function art(spin) {
  const c = document.createElement('canvas'); c.width = 11; c.height = 7; const x = c.getContext('2d');
  ART.forEach((row, y) => [...row].forEach((ch, i) => { if (ch === '.') return; x.fillStyle = ballColors()[spin && ch === 'W' ? 'B' : ch]; x.fillRect(i, y, 1, 1); }));
  return c;
}
// The ball turned to one of 16 headings (and laces showing or not), drawn once and reused.
function turned(step, spin) {
  const k = `${ballStyle()}|${step}|${spin}`; if (cache.has(k)) return cache.get(k);
  const c = document.createElement('canvas'); c.width = 15; c.height = 15; const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
  x.translate(7.5, 7.5); x.rotate((step * Math.PI) / 8); x.drawImage(art(spin), -5.5, -3.5);
  cache.set(k, c); return c;
}
const stepOf = (ang) => ((Math.round(ang / (Math.PI / 8)) % 16) + 16) % 16;
const clamp01 = (v) => Math.max(0, Math.min(1, v));
// Where the ball meets his hands: between both of them for a two-handed catch, in his near hand otherwise.
const handsOf = (a) => (TWO_HANDS.has(a.shown) && a.hand2At ? [(a.handAt[0] + a.hand2At[0]) / 2, (a.handAt[1] + a.hand2At[1]) / 2] : a.handAt);
const along = (f, u) => [f.x0 + (f.x1 - f.x0) * u, f.y0 + (f.y1 - f.y0) * u, f.h0 + (f.h1 - f.h0) * u + f.apex * 4 * u * (1 - u)];

// S: the live scene. v: { sx, sy (yards -> screen), px (world -> screen), sp (sprite pixel on screen), yd (pixels per yard) }.
export function drawBall(ctx, S, v) {
  const b = S.ball, t = S.t, long = b.flight && !b.kick && b.flight.t1 - b.flight.t0 > 1.2, size = v.sp * (b.caught ? 1.45 : S.tCross && t > S.tKick ? 1.3 : long ? 0.95 + Math.min(0.4, b.h * 0.08) : 0.95);   // a placekick is drawn a touch bigger, so you can follow it to the posts; a deep ball grows a little as it climbs toward the camera
  const put = (img, cx, cy, flat = 1) => ctx.drawImage(img, Math.round(cx - 7.5 * size), Math.round(cy - 7.5 * size * flat), Math.round(15 * size), Math.max(1, Math.round(15 * size * flat)));   // flat: how much of it he sees as it turns over
  if (b.holder) {   // a player with the ball has it drawn right into his arms (fieldRig); this is for the moments he's showing it off or an official has it
    const a = b.holder; if (!a.handAt || a.ballIn) return; const face = a.vis?.face || a.face, [hx, hy] = handsOf(a);
    put(turned(stepOf(face > 0 ? 0 : Math.PI), false), hx, hy); return;
  }
  const gx = v.sx(b.x, b.y), gy = v.sy(b.y), lift = (h) => h * v.yd * v.px, hy = gy - lift(b.h), f = b.flight;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';                                                     // its shadow on the grass
  const sw = Math.max(3, 8 - b.h * 0.35) * v.sp; if (Math.abs(b.y) < 34 && b.x > -17 && b.x < 117) ctx.fillRect(Math.round(gx - sw / 2), Math.round(gy - v.sp), Math.round(sw), Math.round(2 * v.sp));
  if (f && !b.kick) { // a short fading trail so you can see where the throw is going
    const n = long ? 10 : 5;
    for (let k = n; k >= 1; k--) {
      const u = (t - k * 0.035 - f.t0) / (f.t1 - f.t0); if (u <= 0) continue;
      const [x, y, h] = along(f, u), r = Math.round(2 * v.sp);
      ctx.globalAlpha = (0.36 / n) * (n + 1 - k) + (long ? 0.04 : 0); ctx.fillStyle = '#fff8e6'; ctx.fillRect(Math.round(v.sx(x, y) - r / 2), Math.round(v.sy(y) - lift(h) - r / 2), r, r);
    }
    ctx.globalAlpha = 1;
  }
  let bx = gx, by = hy;
  if (f && f.to?.handAt && !f.to.down) { // the last stretch of a catchable ball: it goes right into his hands
    const u = (t - f.t0) / (f.t1 - f.t0), k = clamp01((u - 0.78) / 0.22), e = k * k * (3 - 2 * k), [hx, hy2] = handsOf(f.to);
    bx = gx + (hx - gx) * e; by = hy + (hy2 - hy) * e;
  }
  let ang = 0;
  if (b.twist && (f || b.loose?.vh !== 0)) ang = t * 17 + Math.sin(t * 9) * 1.1;             // batted: spinning, turning over and wobbling all at once
  else if (f && b.kick) ang = t * 14;                                                         // end over end
  else if (f && b.wobble) ang = t * 9 + Math.sin(t * 23) * 0.8;                          // a duck: tumbling, not a spiral
  else if (f) { const [nx, ny, nh] = along(f, Math.min(1, (t + 0.03 - f.t0) / (f.t1 - f.t0))); ang = Math.atan2(v.sy(ny) - lift(nh) - hy, v.sx(nx, ny) - gx); }
  else if (b.loose?.clean) ang = Math.atan2(v.sy(b.y + b.loose.vy) - gy - lift(b.loose.vh), v.sx(b.x + b.loose.vx, b.y + b.loose.vy) - gx);   // still flying the way it was thrown
  else if (b.loose && b.top) ang = Math.PI / 2 + Math.sin(t * 13) * 0.22;                  // spinning on its point like a top
  else if (b.loose) ang = b.loose.vh !== 0 ? t * 11 : Math.atan2(b.loose.vy, b.loose.vx || 0.01);   // tumbling while it bounces
  else if (S.tee && t < S.tee.t1 + 0.05) ang = Math.PI / 2;                              // standing up on the tee
  const over = b.twist && (f || b.loose?.vh !== 0) ? 0.5 + 0.5 * Math.abs(Math.cos(t * 12)) : 1;
  put(turned(stepOf(ang), (!!f && !b.kick && !b.wobble && Math.floor(t * 18) % 2 === 0) || (!!b.top && Math.floor(t * 24) % 2 === 0)), bx, by, over);
}
