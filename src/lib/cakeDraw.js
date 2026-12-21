// The birthday cake in pixel art (96 x 92 pixels): three pink and cream tiers on a silver plate, dripping frosting, sprinkles, a
// ring of little footballs, and five candles whose flames flicker, light up and blow out into smoke. PixelCake shows it.
export const CAKE_W = 96, CAKE_H = 92, CANDLES = [0, 1, 2, 3, 4].map((i) => 34 + i * 7);   // each candle's middle
const K = '#1a0a12', TIERS = [{ x: 8, y: 62, w: 80, h: 24 }, { x: 20, y: 43, w: 56, h: 20 }, { x: 30, y: 28, w: 36, h: 16 }];
const SPRINKLE = ['#ffd23f', '#6ec6ff', '#a5ec85', '#ffffff', '#c98bff'];
const hash = (a, b) => { let x = (a * 374761393 + b * 668265263) >>> 0; x = ((x ^ (x >>> 13)) * 1274126177) >>> 0; return x / 4294967296; };

let body = null;
function drawBody() {
  if (body) return body;
  body = document.createElement('canvas'); body.width = CAKE_W; body.height = CAKE_H;
  const c = body.getContext('2d'), r = (col, x, y, w = 1, h = 1) => { c.fillStyle = col; c.fillRect(x, y, w, h); };
  r(K, 1, 85, 94, 6); r('#eef2f7', 2, 86, 92, 2); r('#aab4c2', 2, 88, 92, 2); r('#ffffff', 6, 86, 18, 1);   // the plate
  TIERS.forEach((t, n) => {
    r(K, t.x - 1, t.y - 1, t.w + 2, t.h + 1);
    for (let i = 0; i < t.w; i++) r(i < 3 ? '#fff3f9' : i > t.w - 5 ? '#d9a5c1' : i % 8 < 4 ? '#fbe3ef' : '#f3d0e1', t.x + i, t.y, 1, t.h - 1);   // cream, lit from the left
    r('#d9a5c1', t.x, t.y + t.h - 3, t.w, 2);
    for (let i = 0; i < t.w; i++) {   // pink frosting with drips of different lengths
      const d = Math.floor(i / 4), len = 5 + Math.round(hash(d, n * 7 + 1) * 5), edge = i % 4 === 0 || i % 4 === 3, h = len - (edge ? 1 : 0);
      r('#ff7fbf', t.x + i, t.y, 1, h); r('#d9558f', t.x + i, t.y + h - 1, 1, 1); r('#ffb3d9', t.x + i, t.y, 1, i % 4 === 1 ? 3 : 1);
    }
    r('#ffd9ec', t.x + 1, t.y, Math.round(t.w * 0.4), 1);
    for (let i = 0; i < t.w / 5; i++) r(SPRINKLE[Math.floor(hash(i, n + 3) * 5)], t.x + 2 + Math.floor(hash(i, n + 9) * (t.w - 5)), t.y + 1 + Math.floor(hash(i, n + 20) * 3), 2, 1);
    r('#ffffff', t.x + 2, t.y + t.h - 6, 1, 3);
  });
  [26, 38, 50, 62].forEach((x) => { r(K, x, 55, 9, 5); r(K, x + 1, 54, 7, 7); r('#97491f', x + 1, 55, 7, 5); r('#c9793f', x + 2, 55, 4, 1); r('#5e2a10', x + 2, 59, 6, 1); r('#ffffff', x + 3, 57, 3, 1); r('#ffffff', x + 4, 56, 1, 3); });   // footballs around the middle tier
  [14, 26, 38, 50, 62, 74].forEach((x, i) => { const col = SPRINKLE[i % 5]; r(K, x, 76, 8, 6); r(col, x + 1, 77, 6, 4); r('#ffffff', x + 1, 77, 2, 1); });   // candy buttons around the bottom
  CANDLES.forEach((x, i) => { r(K, x - 2, 17, 4, 11); for (let y = 0; y < 10; y++) r((y + i) % 4 < 2 ? '#6ec6ff' : '#ffffff', x - 1, 18 + y, 2, 1); r('#3c82d6', x, 18, 1, 10); r(K, x - 1, 15, 1, 2); });
  return body;
}

// t: seconds. lit: how bright each candle is (0 out, 1 burning). smoke: seconds since they were blown out (null = not yet).
export function drawCake(ctx, t, lit, smoke = null) {
  ctx.clearRect(0, 0, CAKE_W, CAKE_H);
  const r = (col, x, y, w = 1, h = 1) => { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  CANDLES.forEach((x, i) => { if (!lit[i]) return; const p = 1 + 0.12 * Math.sin(t * 9 + i * 2); [[10, 0.05], [7, 0.08], [5, 0.12], [3, 0.2]].forEach(([q, a]) => { const s = Math.round(q * p); ctx.fillStyle = `rgba(255,190,70,${a})`; for (let y = -s; y <= s; y++) { const w = Math.round(Math.sqrt(s * s - y * y)); if (w) ctx.fillRect(x - w, 12 + y, w * 2, 1); } }); });   // the glow
  ctx.drawImage(drawBody(), 0, 0);
  CANDLES.forEach((x, i) => {
    if (lit[i]) {
      const f = Math.floor(t * 8 + i * 1.7) % 4, lean = f === 1 ? 1 : f === 3 ? -1 : 0, tall = f % 2;
      r('#ee8429', x - 2, 11, 4, 4); r('#ee8429', x - 1 + lean * 0.5, 9 - tall, 2, 2 + tall); r('#ffd23f', x - 1, 11, 2, 4); r('#ffd23f', x - 1 + (lean > 0 ? 1 : 0), 10 - tall, 1, 2); r('#fff6c8', x - 1, 13, 2, 2);
    } else if (smoke != null && smoke < 3) for (let k = 0; k < 6; k++) {   // a curl of smoke off the wick
      const a = smoke - k * 0.18; if (a < 0 || a > 1.9) continue;
      ctx.globalAlpha = Math.max(0, 0.75 - a * 0.4); r('#cfc6d6', x - 1 + Math.sin(a * 5 + i + k) * (1 + a * 1.6), 14 - a * 9, a > 1 ? 3 : 2, a > 1 ? 3 : 2); ctx.globalAlpha = 1;
    }
  });
}
