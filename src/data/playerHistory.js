// Everything the league has logged about one player: his deals, trades (including the ones from before the site), draft, growth, awards, records and big injuries.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { contractOf } from './contracts.js';
import { currentSeason } from './teams.js';

const LOG = ['developed', 'regressed', 'free_agent', 'talks_ended', 'trade_request', 'holdout', 'record', 'retired', 'hall_of_fame'], day = (d) => new Date(Date.now() - d * 864e5).toISOString();

function demo(player) {   // a made-up career for his current team
  const c = contractOf(player), s = currentSeason(), old = player.age >= 24;
  return { deals: player.teamId ? [{ teamId: player.teamId, source: 'import', perYear: 40000, firstSeason: 7, lastSeason: 7, at: day(300) }, c && { teamId: player.teamId, source: 'resign', perYear: c.perYear, firstSeason: s, lastSeason: c.lastSeason, at: day(60) }].filter(Boolean) : [],
    moves: old && player.teamId && player.teamId !== 'wrf' ? [{ id: 1, from: 'wrf', to: player.teamId, at: day(500), season: 5, note: 'Traded for DT Christopher Diaz and a Season 6 2nd-round pick' }] : [],
    log: [{ kind: 'developed', season: s, summary: 'He made a big jump: 3.0 to 4.0 stars', at: day(80) }], awards: player.stars >= 4.5 ? [{ season: 7, award: 'opoy', t: Date.now() - 100 * 864e5 }] : [], hurt: [{ season: 7, weeks: 3, label: 'Hamstring strain', at: day(200) }] };
}

async function load(player) {
  const mine = (table, cols) => db.from(table).select(cols).eq('player_id', player.id);
  const [deals, moves, log, hurt, won] = await Promise.all([
    mine('contracts', 'team_id, source, per_year, first_season, last_season, created_at'), mine('player_moves', '*').eq('kind', 'trade'),
    mine('league_events', 'kind, season, summary, data, created_at').in('kind', LOG).order('id'), mine('player_injuries', 'season, weeks, label, created_at').gte('weeks', 3), db.rpc('award_winners'),
  ]);
  const last = (s) => Math.max(0, ...(log.data || []).filter((e) => e.season === s).map((e) => Date.parse(e.created_at)), ...(hurt.data || []).filter((e) => e.season === s).map((e) => Date.parse(e.created_at)));
  const next = (s) => Math.min(Date.now(), ...(deals.data || []).filter((d) => d.first_season > s).map((d) => Date.parse(d.created_at)), ...(log.data || []).filter((e) => e.season > s).map((e) => Date.parse(e.created_at)));
  return {
    deals: (deals.data || []).map((c) => ({ teamId: c.team_id, source: c.source, perYear: c.per_year, firstSeason: c.first_season, lastSeason: c.last_season, at: c.created_at })),
    moves: (moves.data || []).map((m) => ({ id: m.id, from: m.from_team, to: m.to_team, at: m.happened_at, season: m.season, note: m.note })),
    log: (log.data || []).map((e) => ({ kind: e.kind, season: e.season, summary: e.summary, data: e.data, at: e.created_at })),
    hurt: (hurt.data || []).map((r) => ({ season: r.season, weeks: r.weeks, label: r.label, at: r.created_at })),
    awards: (won.data || []).filter((a) => a.id === player.id).map((a) => ({ season: a.season, award: a.award, t: Math.max(last(a.season), next(a.season) - 1) })),   // an award has no date: it goes at the end of its season
  };
}

// Returns null while loading, then { deals, moves, log, hurt, awards } for playerStory.
export function usePlayerHistory(player) {
  const [history, setHistory] = useState(null);
  useEffect(() => {
    let live = true; setHistory(null);
    if (DEMO) { setHistory(demo(player)); return undefined; }
    load(player).then((h) => { if (live) setHistory(h); }).catch(() => { if (live) setHistory({ deals: [], moves: [], log: [], hurt: [], awards: [] }); });
    return () => { live = false; };
  }, [player.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return history;
}
