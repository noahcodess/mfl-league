// Cutting a player and the money that stays behind ("dead money"): half his yearly pay this season and a quarter next season if his deal ran longer, nothing on deals of $30K a year or less. The
// database does the real thing with the same numbers (dead_money, cut_player).
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { store } from './store.js';

const r5 = (n) => Math.max(5000, Math.round(n / 5000) * 5000);
export const deadMoney = (perYear, left) => (perYear <= 30000 || !left ? [0, 0] : [r5(perYear * 0.5), left > 1 ? r5(perYear * 0.25) : 0]);

// What a team is still paying players it cut, in a season (this one if not given).
export const deadCap = (teamId, season = store.league.meta.currentSeason) => (store.league.deadCap || []).filter((d) => d.team_id === teamId && d.season === season).reduce((n, d) => n + d.amount, 0);

export async function cutPlayer(id) {
  if (DEMO) { const p = store.league.players.find((x) => x.id === id); p.status = 'free_agent'; p.previousTeamId = p.teamId; p.teamId = null; } else {
    const { error } = await db.rpc('cut_player', { p_player: id });
    if (error) throw new Error(error.message.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.');
  }
  window.dispatchEvent(new CustomEvent('mfl-league-changed'));
}
