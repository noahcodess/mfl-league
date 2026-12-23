// A piece of a pixel character that can be turned around a joint: paint it by coordinate, then stamp it onto a sheet at any
// angle. Colors are kept as numbers so building a pose is fast enough to do in the middle of a play.
import { shade } from './pixels.js';

const memo = new Map(), nums = new Map();
export const num = (hex) => { let n = nums.get(hex); if (n === undefined) { const v = parseInt(hex.slice(1, 7), 16); n = (255 << 24 | (v & 255) << 16 | (v >> 8 & 255) << 8 | v >> 16) >>> 0; nums.set(hex, n); } return n; };
export const tone = (hex, f) => { const k = `${hex}${f}`; let c = memo.get(k); if (!c) { c = shade(hex, f); memo.set(k, c); } return c; };

// pivot: the joint it turns around. end: where the next piece attaches.
export function piece(pivot, end = null) {
  const px = new Map();
  return { px, pivot, end, set(x, y, c) { if (c) px.set(`${x},${y}`, c); }, get: (x, y) => px.get(`${x},${y}`), row(y, a, b, c) { for (let x = a; x <= b; x++) this.set(x, y, c); } };
}

// The same piece as a small block of numbers (made once).
function block(p) {
  if (p.block) return p.block;
  let x0 = 999, y0 = 999, x1 = -999, y1 = -999; const list = [...p.px].map(([k, c]) => { const i = k.indexOf(','), x = +k.slice(0, i), y = +k.slice(i + 1); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); return [x, y, c]; });
  const w = x1 - x0 + 1, h = y1 - y0 + 1, d = new Uint32Array(w * h); for (const [x, y, c] of list) d[(y - y0) * w + x - x0] = num(c);
  return (p.block = { x0, y0, w, h, d });
}

export const sheet = (w, h, ox, oy) => ({ w, h, ox, oy, px: new Uint32Array(w * h), tag: new Uint8Array(w * h) });
// Stamps a piece turned by `a` radians with its pivot at `at`, marking what it covers with a tag number. flat: no part of it is skipped.
export function stamp(S, p, a, at, tag) {
  const { x0, y0, w, h, d } = block(p), c = Math.cos(a), s = Math.sin(a), [px, py] = p.pivot; let X0 = 1e9, Y0 = 1e9, X1 = -1e9, Y1 = -1e9;
  for (const [x, y] of [[x0, y0], [x0 + w, y0], [x0, y0 + h], [x0 + w, y0 + h]]) { const u = x - px, v = y - py, X = at[0] + u * c - v * s, Y = at[1] + u * s + v * c; X0 = Math.min(X0, X); X1 = Math.max(X1, X); Y0 = Math.min(Y0, Y); Y1 = Math.max(Y1, Y); }
  for (let y = Math.max(-S.oy, Math.floor(Y0)); y < Math.min(S.h - S.oy, Math.ceil(Y1)); y++) for (let x = Math.max(-S.ox, Math.floor(X0)); x < Math.min(S.w - S.ox, Math.ceil(X1)); x++) {
    const rx = x + 0.5 - at[0], ry = y + 0.5 - at[1], u = Math.floor(c * rx + s * ry + px) - x0, v = Math.floor(-s * rx + c * ry + py) - y0;
    if (u < 0 || v < 0 || u >= w || v >= h) continue;
    const col = d[v * w + u]; if (col) { const i = (y + S.oy) * S.w + x + S.ox; S.px[i] = col; S.tag[i] = tag; }
  }
}
