// Reads the film of one play for its replay: where a player was the whole way, the cut that shook his man, when he came open, and every tackle he broke.
// All times are the scene's (S.T0 is the snap).
const cache = new WeakMap();

// One player's whole route: { t: [], x: [], y: [], gap: [] (yards to the nearest man on the other team) }, or null if he isn't on film.
export function pathOf(S, id) {
  const F = S.play.film, n = F?.who.findIndex(([who]) => who === id) ?? -1; if (n < 0) return null;
  if (!cache.has(S)) cache.set(S, {}); const saved = cache.get(S); if (saved[id]) return saved[id];
  const N = F.who.length, last = F.xy.length / (2 * N), off = F.who[n][2], P = { t: [], x: [], y: [], gap: [], who: [] };
  for (let k = 0; k < last; k++) {
    const x = F.xy[(k * N + n) * 2], y = F.xy[(k * N + n) * 2 + 1]; let gap = 99, by = null;
    for (let i = 0; i < N; i++) if (F.who[i][2] !== off) { const d = Math.hypot(F.xy[(k * N + i) * 2] - x, F.xy[(k * N + i) * 2 + 1] - y); if (d < gap) { gap = d; by = F.who[i][0]; } }
    P.t.push(S.T0 + (k + 1) * F.dt); P.x.push(x); P.y.push(y); P.gap.push(gap); P.who.push(by);
  }
  return (saved[id] = P);
}
export const at = (P, t) => { const n = P.t.length, k = Math.round((t - P.t[0]) / ((P.t[n - 1] - P.t[0]) / Math.max(1, n - 1))); return Math.max(0, Math.min(n - 1, k)); };

// His sharpest cut between two times: { t, turn (degrees) }, or null if he never really changed direction. late: among good cuts, the later one wins (the one that got him open).
export function cutOf(P, t0, t1, late = 0) {
  let best = null;
  for (let k = at(P, t0); k <= at(P, t1); k++) {
    const a = at(P, P.t[k] - 0.28), b = at(P, P.t[k] + 0.34), ux = P.x[k] - P.x[a], uy = P.y[k] - P.y[a], vx = P.x[b] - P.x[k], vy = P.y[b] - P.y[k], u = Math.hypot(ux, uy), v = Math.hypot(vx, vy);
    if (u < 0.6 || v < 0.6) continue;
    const turn = (Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy) / (u * v)))) * 180) / Math.PI, score = turn + late * (P.t[k] - t0) * 12;
    if (turn > 28 && (!best || score > best.score)) best = { t: P.t[k], turn, score };
  }
  return best;
}
// When he came open for good (at least `room` yards from everybody) before time t, or null if somebody was on him at t.
export function openSince(P, t, room = 2.2) {
  let k = at(P, t); if (P.gap[k] < room) return null;
  while (k > 0 && P.gap[k - 1] >= room) k--;
  return P.t[k];
}
// The times his film says something happened: 'broken' (tackles he broke), 'dive', and so on.
export const actsOf = (S, id, kind) => (S.play.film?.acts || []).filter((x) => x.kind === kind && (x.id === id || x.d === id)).map((x) => S.T0 + x.t);
