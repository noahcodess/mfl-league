// Free agency: this team's offers, a free agent's quote, making or pulling an offer, and the commissioner's round button.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { store } from './store.js';
import { FA_WINDOW } from './teams.js';

const clean = (msg = '') => (msg.includes('not allowed') ? 'Only the commissioner can do this.' : msg.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.');

export const faRound = () => Number(store.league.meta.faRound ?? 0);
export const faRounds = () => Number(store.league.meta.faRounds ?? 3);
// Open offers allowed in the round coming up: 3, then 10, then as many as you have roster spots.
export const offerLimit = () => (({ 1: 3, 2: 10 })[faRound() + 1] ?? null);
export const faOpen = () => store.league.meta.phase === 'offseason' && Number(store.league.meta.offseasonStep) === FA_WINDOW;

// Offers this person may see (own team; the commissioner and owner see all). Newest first.
export function useFaOffers(viewerKey, version) {
  const [list, setList] = useState([]);
  useEffect(() => {
    let live = true;
    if (!viewerKey || DEMO) { setList([]); return undefined; }
    db.from('fa_offers').select('*').order('created_at', { ascending: false }).limit(500)
      .then(({ data }) => { if (live) setList(data || []); });
    return () => { live = false; };
  }, [viewerKey, version]);
  return list;
}

export async function getFaQuote(playerId) {
  if (DEMO) return { ask: 85000, years: 2, max_years: 3, market: 80000, round: 0, rounds: 3, cap_room: 1500000, offers_out: 1, interest: 3, mine: null, need: [80000, 75000, 80000], type: 'ring_chaser', favorite_team: 'snm', grudge: 1, team: 74, why: [{ good: true, text: 'Thinks he can win a ring here' }, { good: true, text: 'You\'ve been winning for years' }, { good: true, text: 'Loves this roster' }, { good: false, text: 'Wasn\'t impressed by Coach Noah' }], prices: [{ text: 'Players take less to win', pct: -14 }, { text: 'You already pay a lot of stars', pct: 11 }, { text: 'Good corners are hard to find right now', pct: 6 }] };
  const { data, error } = await db.rpc('fa_quote', { p_player: playerId });
  if (error) throw new Error(clean(error.message));
  return data;
}

// p_role is not used for anything anymore, the server just still expects it. Returns { read: strong | close | low }: how he feels about it heading into the next round.
export async function makeFaOffer(playerId, years, perYear) {
  if (DEMO) return { read: perYear >= 85000 ? 'strong' : perYear >= 72000 ? 'close' : 'low' };
  const { data, error } = await db.rpc('make_fa_offer', { p_player: playerId, p_years: years, p_per_year: perYear, p_role: 'starter' });
  if (error) throw new Error(clean(error.message));
  return data;
}

export async function getFaBoard(playerId) {
  if (DEMO) return [{ team_id: 'crf', years: 2, per_year: 95000, interest: 86, mine: false }, { team_id: 'snm', years: 2, per_year: 85000, interest: 74, mine: true }, { team_id: 'pln', years: 1, per_year: 70000, interest: 51, mine: false }];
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
