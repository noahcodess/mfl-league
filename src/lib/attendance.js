// How full the stadium is for a game, and how many of the people in it came for the other team. Fan support does most of the work. On top of it: how good the visitors are, how big the place is
// (a huge one is harder to fill), how the season's going this late in the year, and the occasion. Floors: a rivalry draws at least ~47%, a special event (a whiteout-style alternate with the
// fans dressed) ~58%, primetime ~88% (most sell out), a playoff game ~85%, and a rivalry special event ~86%. Anything that reaches 95% is a sellout: nobody leaves a few hundred seats empty.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hash = (n) => { let x = (Number(n) || 1) * 2654435761 % 4294967296; x ^= x >>> 13; x = x * 1274126177 % 4294967296; return (x >>> 0) / 4294967296; };
export const MOST_VISITORS = 0.4, WORST_CASE = 0.45;   // the most seats visiting fans ever take, and the very most when the home team's fans have given up and the place is half empty

// The share of the crowd that came for the visitors. A town that believes in its team buys its own tickets, so there's hardly any left. The worse the support, the more seats open up, and
// the better the visitors' own support the more of them make the trip. A rivalry brings more of them, a special event keeps them out. The Craft Bowl belongs to nobody.
export function visitorShare({ fan, oppFan, pct, rivalry, special, playoff, final, gameId }) {
  const home = clamp((fan ?? 50) / 100, 0.01, 1), opp = clamp((oppFan ?? 50) / 100, 0.01, 1), luck = (hash((Number(gameId) || 1) * 13 + 5) - 0.5) * 0.03;
  if (final) return clamp(0.38 + (opp - home) * 0.15 + luck, 0.3, WORST_CASE);
  let v = 0.03 + 0.4 * (1 - home) ** 1.35 * (0.45 + 0.85 * opp) + (rivalry ? 0.045 : 0) + (playoff ? 0.015 : 0) - (special ? 0.05 : 0) + luck;
  v += 0.06 * clamp((0.62 - pct) / 0.42, 0, 1) * opp;                                                 // empty seats are cheap seats
  const awful = home < 0.25 && pct < 0.5;
  return clamp(v, 0.02, awful ? WORST_CASE : MOST_VISITORS);
}

// o: { fan (home fan support 1-100), oppFan, capacity, rivalry, special (fans dressed for an alternate), alternate (any specialty jersey), prime, playoff, final (the Craft Bowl), week,
// streak (the home team's: +3 = won 3 straight), gameId }. Returns { count, pct (0-1), soldOut, visitors (0-0.45), why }.
export function gameAttendance(o) {
  const f = clamp((o.fan ?? 50) / 100, 0.01, 1), opp = clamp((o.oppFan ?? 50) / 100, 0, 1);
  let pct = 0.2 + 0.8 * f ** 0.8;                                  // 1% fan support → about 20% full
  pct += (opp - 0.5) * 0.12;                                        // a good opponent draws a few more
  pct -= clamp(((o.capacity || 65000) - 65000) / 32000, -0.3, 1) * 0.05 * (1 - f);   // a giant stadium shows its empty seats, unless everybody wants in
  if ((o.week || 0) >= 8) pct += f >= 0.6 ? 0.03 : f < 0.35 ? -0.04 : 0;             // late in the year: a race fills it up, a lost season empties it
  pct += clamp(o.streak || 0, -4, 4) * 0.006;
  pct += (hash(o.gameId) - 0.5) * 0.07;                             // every game is a little different
  const floors = [], bump = (on, add, floor, why) => { if (!on) return; pct += add; floors.push([floor, why]); };
  bump(o.rivalry, 0.06, 0.47, 'Rivalry');
  bump(o.special, 0.09, 0.58, 'Special event');
  bump(o.alternate && !o.special, 0.03, 0, 'Alternate jerseys');
  bump(o.prime, 0.28, 0.88, 'Primetime');
  bump(o.playoff, 0.2, 0.85, 'Playoffs');
  if (o.rivalry && o.special) floors.push([0.86, 'Rivalry special event']);
  floors.forEach(([fl]) => { pct = Math.max(pct, fl + hash((o.gameId || 1) * 7) * 0.03); });
  if (o.final) pct = 1;
  const soldOut = pct >= 0.95;
  pct = soldOut ? 1 : clamp(pct, 0.2, 0.94);
  const cap = o.capacity || 60000, count = soldOut ? cap : Math.round(cap * pct / 10) * 10;
  return { count, pct: count / cap, soldOut, visitors: visitorShare({ ...o, pct }), why: floors.map(([, w]) => w) };
}
