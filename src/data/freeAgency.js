// Free agency: a free agent's quote, bidding on him or pulling the bid, his bidding board, and the commissioner's round button. The whole market: faMarket.
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { store } from './store.js';
import { FA_WINDOW } from './teams.js';

const clean = (msg = '') => (msg.includes('not allowed') ? 'Only the commissioner can do this.' : msg.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.');

export const faRound = () => Number(store.league.meta.faRound ?? 0);
export const faRounds = () => Number(store.league.meta.faRounds ?? 3);
export const faOpen = () => store.league.meta.phase === 'offseason' && Number(store.league.meta.offseasonStep) === FA_WINDOW;

export async function getFaQuote(playerId) {
  if (DEMO) return { ...(window.location.search.includes('late') ? { late: true, lead: [105000, 100000, 105000] } : {}), ask: 85000, years: 2, max_years: 3, market: 80000, round: 0, rounds: 3, cap_room: 1500000, offers_out: 1, interest: 3, mine: null, need: [80000, 75000, 80000], beat: [100000, 95000, 100000], type: 'ring_chaser', wait: 0.36, offers_max: 3, favorite_team: 'snm', grudge: 1, team: 74, why: [{ good: true, text: 'Wants a ring, and you can win one' }, { good: false, text: 'You already have a lot of stars' }, { good: false, text: 'Not a fan of Coach Noah' }], prices: [{ text: 'Players take less to win with you', pct: -14 }, { text: 'You already have a lot of stars', pct: 11 }, { text: 'Good corners are hard to find', pct: 6 }] };
  const { data, error } = await db.rpc('fa_quote', { p_player: playerId });
  if (error) throw new Error(clean(error.message));
  return data;
}

// Returns { read: strong | close | low, raised: [team ids that answered with more money] }.
export async function makeFaOffer(playerId, years, perYear) {
  if (DEMO) return { read: 'strong', raised: perYear >= 85000 ? ['crf'] : [] };
  const { data, error } = await db.rpc('make_fa_offer', { p_player: playerId, p_years: years, p_per_year: perYear });
  if (error) throw new Error(clean(error.message));
  return data;
}

export async function getFaBoard(playerId) {
  if (DEMO) return [{ team_id: 'crf', years: 2, per_year: 95000, interest: 86, mine: false }, { team_id: 'snm', years: 2, per_year: 85000, interest: 74, mine: true }, { team_id: 'pln', years: 1, per_year: 70000, interest: 51, mine: false }, { team_id: 'ocn', years: 2, per_year: 65000, interest: 44, mine: false }, { team_id: 'lsc', years: 1, per_year: 60000, interest: 38, mine: false }];
  const { data, error } = await db.rpc('fa_board', { p_player: playerId });
  if (error) throw new Error(clean(error.message));
  return data || [];
}

export async function withdrawFaOffer(playerId) {
  const { error } = await db.rpc('withdraw_fa_offer', { p_player: playerId });
  if (error) throw new Error(clean(error.message));
}

export async function runFaRound() {
  const { data, error } = await db.rpc('run_fa_round');
  if (error) throw new Error(clean(error.message));
  return data;
}
