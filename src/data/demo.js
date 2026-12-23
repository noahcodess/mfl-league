// Test-only fake logins for screenshots (?demo=coach|commish|change|setup|unlock, &team=edc picks the coach's team). Switched off in the real site build.
import { store } from './store.js';

const params = import.meta.env.DEV ? new URLSearchParams(window.location.search) : null;
export const DEMO = params ? params.get('demo') : null;
// Test-only: ?step=3 pretends the league is at that offseason step (&round=N for free agency). Re-applied after live data loads.
export function applyDemoOverrides() {
  if (!DEMO) return;
  if (params.get('step')) store.league.meta.offseasonStep = Number(params.get('step'));
  if (params.get('round')) store.league.meta.faRound = Number(params.get('round'));
  if (params.get('sandbox')) store.league.meta.sandbox = true;
  if (params.get('demoplay')) { store.league.meta.phase = 'regular_season'; store.league.meta.currentWeek = Number(params.get('demoplay')); }   // the playoff preview
}
applyDemoOverrides();

const coach = { user_id: 'd1', username: 'noah', role: 'coach', team_id: params?.get('team') || 'snm', display_name: 'Noah', must_change_password: false };
const commish = { user_id: 'd0', username: 'commish', role: 'commissioner', team_id: null, display_name: 'Commissioner', must_change_password: false };

export function demoSession() {
  const base = { status: 'in', user: { id: 'demo' }, keyStatus: 'set', unlocked: true, refresh: async () => {} };
  if (DEMO === 'visitor') return { ...base, status: 'out', user: null, profile: null };
  if (DEMO === 'coach') return { ...base, profile: coach };
  if (DEMO === 'owner') return { ...base, profile: { ...coach, site_owner: true } };
  if (DEMO === 'change') return { ...base, profile: { ...coach, must_change_password: true } };
  if (DEMO === 'setup') return { ...base, profile: commish, keyStatus: 'unset', unlocked: false };
  if (DEMO === 'unlock') return { ...base, profile: commish, unlocked: false };
  return { ...base, profile: commish };
}

export const demoAccounts = [
  { ...commish, last_sign_in_at: '2026-11-09T21:40:00Z', created_at: '2026-11-09T20:00:00Z' },
  { ...coach, last_sign_in_at: '2026-11-09T22:05:00Z' },
  { user_id: 'd2', username: 'blaze_gm', role: 'coach', team_id: 'crf', display_name: 'Blaze', must_change_password: true, last_sign_in_at: null },
  { user_id: 'd3', username: 'tidecaller', role: 'coach', team_id: 'ocn', display_name: null, must_change_password: false, last_sign_in_at: '2026-11-08T01:12:00Z' },
];

// Test-only potentials for the demo coach's team (the real ones live in the database).
export function demoPotentials() {
  return { 'snm-01': 4.5, 'snm-02': 5.0, 'snm-04': 4.5, 'snm-06': 4.5 };
}

// Test-only negotiation stand-ins (the real answers come from the server).
const talk = { left: 3 };
export const demoQuote = () => ({ angle: 'run_it_back', rookies: 120000, ask: 155000 + (3 - talk.left) * 5000, years: 3, max_years: 3, market: 140000, cap_room: 1480000, asks: [168000, 161000, 155000].map((x) => x + (3 - talk.left) * 5000), team: Math.round((82 * talk.left) / 3), patience: talk.left, patience_max: 3,
  why: [{ good: true, text: 'Team is built to win' }, { good: true, text: 'Loves it here' }, { good: false, text: 'Sat on the bench all last season' }, { good: true, text: 'Wants to keep playing with Kovacic' }, { good: false, text: 'Feels underpaid' }],
  prices: [{ text: 'You already pay a lot of stars', pct: 18 }, { text: 'Players take less to win', pct: -14 }, { text: 'Good ends are hard to find right now', pct: 9 }, { text: 'He drives a hard bargain', pct: 8 }], open_line: 'We were good. Why break it up?' });
// Demo: each expiring player's odds of staying and what he wants, so the list has something to show.
export const demoBoardRow = (p, i) => ({ id: p.id, stay: [86, 71, 58, 44, 27, 63][i % 6], holdout: i === 4, ask: 40000 + Math.round((p.stars || 2) * 21) * 1000, years: 3 });
export function demoReply(perYear) {
  if (perYear >= 150000) return { result: 'accepted', line: 'Same jersey, same goal.', patience: talk.left, team: 82, counter: null };
  talk.left -= 1; const team = Math.round((82 * talk.left) / 3);
  if (talk.left <= 0) return { result: 'walked', line: 'We\'re going in circles. I\'m going to test the market.', patience: 0, team: 0, counter: null };
  if (perYear >= 125000) return { result: 'countered', line: 'I want to win here again. $150K for 3 years and I\'m back.', patience: talk.left, team, counter: { years: 3, per_year: 150000 } };
  return { result: 'rejected', line: 'We win because of guys like me. Pay us.', patience: talk.left, team, counter: null };
}
