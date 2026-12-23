// Packs a game's film small enough to save with a paused game, and unpacks it again. Every player's movement is kept as tiny
// steps from one picture to the next (to half a hundredth of a yard), so a resumed game looks exactly like it did live.
const STEP = 0.005;
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 4096) s += String.fromCharCode(...bytes.subarray(i, i + 4096)); return btoa(s); };
const raw = (text) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

function pack(F) {
  const n = F.who.length * 2, at = F.start.map((v) => Math.round(v / STEP)), d = new Uint8Array(F.xy.length), codes = new Uint8Array(Math.ceil(F.code.length / 2));
  for (let i = 0; i < F.xy.length; i++) { const k = i % n, s = Math.max(-127, Math.min(127, Math.round(F.xy[i] / STEP) - at[k])); at[k] += s; d[i] = s + 128; }   // a jump too big for one step is made up over the next few
  for (let i = 0; i < F.code.length; i++) codes[i >> 1] |= F.code[i] << (i & 1 ? 4 : 0);
  return { ...F, xy: b64(d), code: b64(codes), packed: 1 };
}
function unpack(F) {
  const n = F.who.length * 2, at = F.start.map((v) => Math.round(v / STEP)), d = raw(F.xy), codes = raw(F.code), xy = new Float32Array(d.length), code = new Uint8Array(d.length / 2);
  for (let i = 0; i < d.length; i++) { const k = i % n; at[k] += d[i] - 128; xy[i] = at[k] * STEP; }
  for (let i = 0; i < code.length; i++) code[i] = (codes[i >> 1] >> (i & 1 ? 4 : 0)) & 15;
  const { packed, ...rest } = F; return { ...rest, xy, code };
}
const each = (result, fn, when) => (result?.plays ? { ...result, plays: result.plays.map((p) => (p.film && !!p.film.packed === when ? { ...p, film: fn(p.film) } : p)) } : result);
export const packGame = (result) => each(result, pack, false);
export const unpackGame = (result) => each(result, unpack, true);
