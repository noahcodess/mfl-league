// Where each name sits on its ring. A name always hugs the edge of its circle: it starts under him and can only slide around, never off it or up and down. It goes toward whatever side has
// room, so names end up as far apart as they can, and it stays right side up as much as possible (it never gets all the way upside down). At most three names show in one little area, and
// if two still can't both fit, the less important one fades out until there's room.
const TURN = 0.5, PUSH = 1.5, LIMIT = 0.62, MANY = 3, AREA = 7;   // how fast a name slides (1 = from under him to straight above him, so slow), how fast it gets going, how far around it may go, and the most names within AREA rings of each other
const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif", wide = new Map(), paths = new Map(), STEPS = 120;

export const nameOf = (a) => { const [first = '', ...rest] = (a.p?.name || '').split(' '); return `${first ? `${first[0]}. ` : ''}${a.p?.last || rest.join(' ') || first}`.toUpperCase(); };
function widths(ctx, text, size) { const k = `${text}|${size}`; if (!wide.has(k)) { if (wide.size > 400) wide.clear(); ctx.font = `800 ${size}px ${FONT}`; wide.set(k, [...text].map((ch) => ctx.measureText(ch).width + size * 0.05)); } return wide.get(k); }

// The line the middle of the letters rides on: just outside the ring all the way around, measured from under him (0) to his right. { len (all the way around), at: [x, y, angle] per step }.
function pathFor(rx, ry, size) {
  const k = `${Math.round(rx * 2)}|${Math.round(ry * 2)}|${size}`; if (paths.has(k)) return paths.get(k); if (paths.size > 60) paths.clear();
  const N = 720, pts = [], out = size * 0.5; let len = 0;
  for (let i = 0; i <= N; i++) { const p = Math.PI / 2 - (i / N) * Math.PI * 2, nx = Math.cos(p) / rx, ny = Math.sin(p) / ry, n = Math.hypot(nx, ny), x = rx * Math.cos(p) + (nx / n) * out, y = ry * Math.sin(p) + (ny / n) * out; if (i) len += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); pts.push([x, y, len, nx / n, ny / n]); }
  const at = []; let j = 0; for (let i = 0; i <= STEPS; i++) { const d = (len * i) / STEPS; while (j < N - 1 && pts[j + 1][2] < d) j++; const [a, b] = [pts[j], pts[j + 1]], u = (d - a[2]) / Math.max(1e-6, b[2] - a[2]); at.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, Math.atan2(-a[3], a[4])]); }
  const path = { len, at }; paths.set(k, path); return path;
}
function spot(path, d) { const q = ((d / path.len) % 1 + 1) % 1 * STEPS, i = Math.floor(q), u = q - i, a = path.at[i], b = path.at[Math.min(STEPS, i + 1)]; let turn = b[2] - a[2]; if (turn > Math.PI) turn -= Math.PI * 2; if (turn < -Math.PI) turn += Math.PI * 2; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + turn * u]; }
// Every letter when the middle of the name is `s` of the way around: 0 under him, 0.5 his right side, 1 straight above him, minus on his left.
function letters(ws, r, size, s) {
  const path = pathFor(r.rx, r.ry, size), all = ws.reduce((n, w) => n + w, 0); let d = (s * path.len) / 2 - all / 2;
  return ws.map((w) => { const [x, y, ang] = spot(path, d + w / 2); d += w; return [r.cx + x, r.cy + y, ang]; });
}
const touch = (A, B, near) => { let n = 0; for (const a of A) for (const b of B) { const dx = a[0] - b[0], dy = a[1] - b[1]; if (dx < near && dx > -near && dy < near && dy > -near) { n++; break; } } return n / A.length; };   // how much of one name is on another
const onRing = (A, r, m) => { let n = 0; for (const [x, y] of A) { const d = Math.hypot((x - r.cx) / (r.rx + m), (y - r.cy) / (r.ry + m)); if (d < 1) n++; } return n / A.length; };
const onBody = (A, r) => { let n = 0; for (const [x, y] of A) if (Math.abs(x - r.cx) < r.rx * 0.5 && y < r.cy && y > r.cy - r.rx * 2) n++; return n / A.length; };
const middle = (A) => A[A.length >> 1];

// tags: every ring being drawn, most important first, each { a, k, r, soon (where his ring is headed), size, ... }. dt: how much of the play went by. Leaves s (where the name is) and seen (0 to 1) on each.
export function placeNames(ctx, tags, dt, W, H) {
  const set = [];
  tags.forEach((g, i) => {
    const size = g.size, ws = widths(ctx, nameOf(g.a), size), others = tags.filter((o) => o !== g && Math.hypot(o.r.cx - g.r.cx, (o.r.cy - g.r.cy) * 1.4) < g.r.rx * 6);
    const cost = (s) => {   // how bad a spot is, now and in a moment
      const over = Math.max(0, Math.abs(s) - 0.4); let n = Math.abs(s) * (i ? 0.3 : 0.7) + over * over * (i ? 6 : 12);
      for (const [when, share] of [['r', 0.6], ['soon', 0.4]]) {
        const A = letters(ws, g[when], size, s), mid = middle(A); n += share * 1.3 * onBody(A, g[when]);
        for (const o of others) {
          n += share * o.want * (1.3 * onRing(A, o[when], size * 0.4) + (o === tags[0] ? 2.4 : 0.8) * onBody(A, o[when]));
          if (o.goal != null && set.includes(o)) { const B = letters(o.ws, o[when], o.size, o.goal), m = middle(B); n += share * o.want * (4 * touch(A, B, size * 0.95) + 0.45 * Math.max(0, 1 - Math.hypot(m[0] - mid[0], m[1] - mid[1]) / (g.r.rx * 4))); }
        }
        if (A.some(([x, y]) => x < 6 || x > W - 6 || y > H - 6)) n += share * 1.5;
      }
      return n;
    };
    let best = g.goal ?? 0, low = cost(best) - 0.1;   // he only moves it for a spot that's clearly better
    for (let s = -LIMIT; s <= LIMIT + 0.001; s += LIMIT / 8) { const c = cost(s) + 0.12 * Math.abs(s - (g.s ?? s)); if (c < low) { low = c; best = s; } }
    g.goal = best; g.ws = ws;
    if (g.s == null || g.seen <= 0) { g.s = best; g.v = 0; }   // nobody sees it yet, so it starts in the right place
    else { const want = Math.max(-TURN, Math.min(TURN, (best - g.s) * 3)); g.v += Math.max(-PUSH * dt, Math.min(PUSH * dt, want - g.v)); g.s = Math.max(-LIMIT, Math.min(LIMIT, g.s + g.v * dt)); }
    g.at = letters(ws, g.r, size, g.s);
    const shown = set.filter((o) => o.show), clash = Math.max(0, ...shown.map((o) => touch(g.at, o.at, size * 0.85))), close = shown.filter((o) => Math.hypot(o.r.cx - g.r.cx, o.r.cy - g.r.cy) < g.r.rx * AREA).length;
    const over = i ? onBody(g.at, tags[0].r) : 0;   // never across the man with the ball
    g.show = close < MANY && clash <= (g.show ? 0.12 : 0) && over <= (g.show ? 0.35 : 0.12); g.seen = Math.max(0, Math.min(1, (g.seen || 0) + (g.show ? 4 : -10) * dt)); set.push(g);
  });
}

export function drawName(ctx, g) {
  const k = Math.min(g.k, g.seen); if (!(k > 0) || !g.at) return;
  ctx.save(); ctx.globalAlpha = k; ctx.font = `800 ${g.size}px ${FONT}`; ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, g.size * 0.22); ctx.strokeStyle = 'rgba(8,10,14,0.9)'; ctx.fillStyle = '#ffffff';
  const text = [...nameOf(g.a)]; for (const pen of ['strokeText', 'fillText']) g.at.forEach(([x, y, ang], i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx[pen](text[i], 0, 0); ctx.restore(); });
  ctx.restore();
}
