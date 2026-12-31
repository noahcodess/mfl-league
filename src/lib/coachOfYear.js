// Coach of the Year: whose team did the most with what it had while its coach kept working at it. Winning, and beating
// what the team was expected to do (its preseason rank), its point differential, his moves (how many counts a little; whether
// they helped and how fair his trades were counts more: trades are judged like the bot GMs judge them, and never losing one
// is a bonus), how the key plays he called himself worked out (keyPlayGrade), how the team is set up for the future (draft picks, young talent), and being on the site (being on a lot
// barely helps, hardly ever being on hurts). A coach who made no moves at all can still win, but it's rare.
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));

// How good his trades were, 0-1 (0.5 when he made none): an even trade is 0.6, getting 50% more is 1, giving 40% more is 0.
export function tradeGrade(tr) {
  if (!tr?.trades) return 0.5;
  const r = tr.ratio ?? 1, fair = clamp(0.6 + (r >= 1 ? (r - 1) * 0.8 : (r - 1) * 1.5));
  return clamp(fair + (tr.lost ? -0.1 * tr.lost : 0.15));   // never on the wrong end of one: a bonus
}

// Being on the site: regular is enough (0.85-1), rarely being on falls off fast.
export function activeGrade(days, seasonDays) {
  const a = clamp(days / Math.max(14, (seasonDays || 60) * 0.6));
  return a >= 0.6 ? 0.85 + 0.15 * clamp((a - 0.6) / 0.4) : 0.85 * (a / 0.6) ** 1.6;
}

// t: { winPct, rank (preseason overall rank, 1 = best), pd (point differential per game), moves: { trades, signings, resigns,
// draft }, helped (0-1: how much of the team's value came from players he brought in), trades: { trades, ratio, lost } (from
// coach_trade_fairness), keys (0-1: his key plays; nothing if he called none), picks (draft picks owned for the next two drafts), youth (0-1: young talent), activity: { days,
// minutes }, seasonDays }. Returns { score, parts: { success, diff, moves, future, active, keys }, count }.
const NO_KEYS = 0.4;   // a coach who never calls his own (every bot): a little under an average caller, so calling them well is an edge and calling them badly isn't
export function coachScore(t) {
  const expect = 0.75 - ((clamp(t.rank ?? 8, 1, 16) - 1) / 15) * 0.5;
  const success = 0.55 * t.winPct + 0.45 * clamp(0.5 + (t.winPct - expect) * 1.6);
  const diff = clamp(0.5 + (t.pd || 0) / 40);
  const m = t.moves || {}, count = (m.trades || 0) * 1.2 + (m.signings || 0) + (m.resigns || 0) * 0.6 + (m.draft || 0) * 0.3;
  const moves = 0.25 * (1 - Math.exp(-count / 3)) + 0.35 * clamp(t.helped || 0) + 0.4 * tradeGrade(t.trades);
  const future = clamp(0.5 * clamp((t.picks || 0) / 8) + 0.5 * clamp(t.youth || 0));
  const active = activeGrade(t.activity?.days || 0, t.seasonDays);
  const keys = clamp(t.keys ?? NO_KEYS);
  const raw = 0.3 * success + 0.08 * diff + 0.2 * moves + 0.16 * keys + 0.11 * future + 0.15 * active;
  return { score: Math.round(raw * (count === 0 ? 0.6 : 1) * 1000) / 10, parts: { success, diff, moves, future, active, keys }, count };
}
