// Where each name sits on its ring. It starts under him, bent along the ring. When it would run into another name or another ring it slides around his circle toward the side with
// room, straightening out as it goes, always slowly and smoothly. Two names that still can't both fit (a pile-up): the less important one fades out until there's room.
const TURN = 0.62, PUSH = 1.9;   // how fast a name may slide (1 = from under him to his side, so about a second and a half at best), and how fast it gets going
const smooth = (x) => { const k = Math.min(1, Math.max(0, x)); return k * k * (3 - 2 * k); };
const FONT = "'Barlow Condensed', 'Arial Narrow', sans-serif", wide = new Map();

export const nameOf = (a) => { const [first = '', ...rest] = (a.p?.name || '').split(' '); return `${first ? `${first[0]}. ` : ''}${a.p?.last || rest.join(' ') || first}`.toUpperCase(); };
function widths(ctx, text, size) { const k = `${text}|${size}`; if (!wide.has(k)) { if (wide.size > 400) wide.clear(); ctx.font = `800 ${size}px ${FONT}`; wide.set(k, [...text].map((ch) => ctx.measureText(ch).width + size * 0.04)); } return wide.get(k); }

// Every letter of a name when it's `s` of the way around: -1 his left side, 0 under him, 1 his right side. r: his ring { cx, cy, rx, ry } with the room around it.
function letters(ws, r, size, s) {
  const { cx, cy, rx, ry } = r, all = ws.reduce((n, w) => n + w, 0), flat = smooth((Math.abs(s) - 0.1) / 0.75), turn = (s * Math.PI) / 2;
  const arc = (p) => Math.hypot(rx * Math.sin(p), ry * Math.cos(p)), X = cx + Math.sin(turn) * (rx + all / 2) - all / 2, Y = cy + Math.cos(turn) * ry - Math.abs(Math.sin(turn)) * size * 0.5;
  let phi = Math.PI / 2 - s * 0.9 + all / 2 / arc(Math.PI / 2), run = 0;
  return ws.map((w) => {
    phi -= w / 2 / arc(phi); const x = cx + rx * Math.cos(phi), y = cy + ry * Math.sin(phi), ang = Math.atan2(-ry * Math.cos(phi), rx * Math.sin(phi)); phi -= w / 2 / arc(phi);
    const q = [x + (X + run + w / 2 - x) * flat, y + (Y - y) * flat, ang * (1 - flat)]; run += w; return q;
  });
}
const boxOf = (ls, size) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of ls) { a = Math.min(a, x); b = Math.max(b, x); c = Math.min(c, y); d = Math.max(d, y); } const p = size * 0.3; return [a - p, c - 1, b + p, d + size]; };
const hit = (a, b, gap = 0) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + gap) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1]) + gap) / ((a[2] - a[0]) * (a[3] - a[1]));

// tags: every ring being drawn, most important first, each { a, k, r, soon (where his ring is headed), size, ... }. dt: how much of the play went by. Leaves s (where the name is) and seen (0 to 1) on each.
export function placeNames(ctx, tags, dt, W, H) {
  const set = [];
  tags.forEach((g, i) => {
    const ws = widths(ctx, nameOf(g.a), g.size), others = tags.filter((o) => o !== g), size = g.size, ringBox = (r) => [r.cx - r.rx, r.cy - r.ry, r.cx + r.rx, r.cy + r.ry], body = (r) => [r.cx - r.rx * 0.6, r.cy - r.rx * 2.1, r.cx + r.rx * 0.6, r.cy];
    const cost = (s) => {   // how bad a spot is, now and in a moment
      let n = Math.abs(s) * (i ? 0.16 : 0.3);
      for (const [when, share] of [['r', 0.6], ['soon', 0.4]]) {
        const box = boxOf(letters(ws, g[when], size, s), size);
        for (const o of others) n += share * o.want * (2 * hit(box, ringBox(o[when]), 2) + 0.5 * hit(box, body(o[when])));
        for (const o of set) n += share * 3.5 * o.want * hit(box, boxOf(letters(o.ws, o[when], o.size, o.goal), o.size), 3);
        if (box[0] < 4 || box[2] > W - 4 || box[3] > H - 4) n += share * 2;
      }
      return n;
    };
    let best = g.goal ?? 0, low = cost(best) - 0.09;   // he only moves it for a spot that's clearly better
    for (let s = -1; s <= 1.001; s += 0.125) { const c = cost(s) + 0.07 * Math.abs(s - (g.s ?? s)); if (c < low) { low = c; best = s; } }
    g.goal = best; g.ws = ws;
    if (g.s == null || g.seen <= 0) { g.s = best; g.v = 0; }   // nobody sees it yet, so it starts in the right place
    else { const want = Math.max(-TURN, Math.min(TURN, (best - g.s) * 3.2)); g.v += Math.max(-PUSH * dt, Math.min(PUSH * dt, want - g.v)); g.s = Math.max(-1, Math.min(1, g.s + g.v * dt)); }
    g.at = letters(ws, g.r, size, g.s); g.box = boxOf(g.at, size);
    const clash = Math.max(0, ...set.map((o) => (o.seen > 0.05 || o.show ? hit(g.box, o.box) : 0)));
    g.show = clash < (g.show ? 0.03 : 0.001); g.seen = Math.max(0, Math.min(1, (g.seen || 0) + (g.show ? 4 : -9) * dt)); set.push(g);
  });
}

export function drawName(ctx, g) {
  const k = Math.min(g.k, g.seen); if (!(k > 0) || !g.at) return;
  ctx.save(); ctx.globalAlpha = k; ctx.font = `800 ${g.size}px ${FONT}`; ctx.textBaseline = 'top'; ctx.textAlign = 'center';
  ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(2, g.size * 0.22); ctx.strokeStyle = 'rgba(8,10,14,0.9)'; ctx.fillStyle = '#ffffff';
  const text = [...nameOf(g.a)]; for (const pen of ['strokeText', 'fillText']) g.at.forEach(([x, y, ang], i) => { ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx[pen](text[i], 0, 0); ctx.restore(); });
  ctx.restore();
}
