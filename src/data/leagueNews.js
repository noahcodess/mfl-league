// What the League tab loads once: last season's final standings, everybody's place in the league rankings, and who's available right now (the trade block and
// players who asked for a trade).
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { getAllPlayers } from './players.js';
import { getTeams } from './teams.js';

const demo = () => {
  const players = getAllPlayers().filter((p) => p.teamId).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name));
  return {
    season: 7, ranks: Object.fromEntries(players.map((p, i) => [p.id, i + 1])),
    last: getTeams().map((t, i) => ({ id: t.id, w: 12 - (i % 9), l: 2 + (i % 9), pf: 320 - i * 9, pa: 180 + i * 7, playoff: i === 0 ? 'champion' : i === 1 ? 'craft_bowl_loss' : i < 6 ? 'divisional' : 'missed' })),
    available: [...players.slice(20, 25).map((p) => ({ p, how: 'block' })), { p: players[60], how: 'wants_out' }, { p: players[90], how: 'holdout' }],
  };
};

async function load() {
  if (DEMO) return demo();
  const latest = await db.from('team_seasons').select('season').order('season', { ascending: false }).limit(1).maybeSingle(), season = latest.data?.season ?? null;
  const [res, ranks, block, asks] = await Promise.all([
    season ? db.from('team_seasons').select('*').eq('season', season) : { data: [] },
    db.from('player_ranks').select('player_id, overall_rank').order('overall_rank').limit(1000),
    db.from('trade_block').select('player_id, added_at').order('added_at', { ascending: false }),
    db.from('trade_requests').select('player_id, holdout, created_at').eq('status', 'open').order('created_at', { ascending: false }),
  ]);
  const byId = Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), seen = new Set(), available = [];
  const add = (id, how) => { if (byId[id]?.teamId && !seen.has(id)) { seen.add(id); available.push({ p: byId[id], how }); } };
  (asks.data || []).forEach((r) => add(r.player_id, r.holdout ? 'holdout' : 'wants_out')); (block.data || []).forEach((r) => add(r.player_id, 'block'));   // asking out puts him on the block too: show the bigger news
  return {
    season, available, ranks: Object.fromEntries((ranks.data || []).map((r) => [r.player_id, r.overall_rank])),
    last: (res.data || []).map((r) => ({ id: r.team_id, w: r.wins, l: r.losses, pf: r.points_for, pa: r.points_against, playoff: r.playoff })),
  };
}

export function useLeagueNews() {
  const [news, setNews] = useState(null);
  useEffect(() => { let live = true; load().then((n) => { if (live) setNews(n); }).catch(() => { if (live) setNews({ season: null, ranks: {}, last: [], available: [] }); }); return () => { live = false; }; }, []);
  return news;
}
