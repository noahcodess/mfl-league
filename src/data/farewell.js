// Birthday & Farewell for one season: when it ran, whether it ran on its countdown, and everyone who retired
// (with what the portraits need), best players first.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { toPlayer } from './loadLeague.js';
import { getAllPlayers } from './players.js';
import { careerGrades, topCareers } from '../lib/farewellRank.js';

const demo = () => ({
  at: new Date().toISOString(), auto: true,
  retired: getAllPlayers().filter((p) => p.teamId && p.age >= (/bday=1\d\d/.test(window.location.search) ? 26 : 27)).sort((a, b) => b.stars - a.stars).slice(0, Number(new URLSearchParams(window.location.search).get('bday')) > 1 ? Number(new URLSearchParams(window.location.search).get('bday')) : 40)
    .map((p) => ({ ...p, status: 'retired', teamId: null, lastTeamId: p.teamId, retiredAge: p.age })),
});

// Null while loading; { at: null } if it hasn't run this season.
export function useFarewell(season, version = 0) {
  const [data, setData] = useState(null);
  useEffect(() => {
    let live = true;
    if (DEMO) { setData(new URLSearchParams(window.location.search).get('bday') ? demo() : { at: null, retired: [] }); return undefined; }
    (async () => {
      const [bday, sched, evs] = await Promise.all([
        db.from('league_events').select('created_at').eq('kind', 'birthday').eq('season', season).order('id', { ascending: false }).limit(1).maybeSingle(),
        db.from('league_schedule').select('auto_ran_at').eq('season', season).eq('kind', 'birthday').maybeSingle(),
        db.from('league_events').select('player_id, team_id, data').eq('kind', 'retired').eq('season', season),
      ]);
      const rows = evs.data || [];
      const ids = rows.map((r) => r.player_id).filter(Boolean);
      const { data: players } = ids.length ? await db.from('players').select('*').in('id', ids) : { data: [] };
      const byId = Object.fromEntries((players || []).map((p) => [p.id, toPlayer(p)]));
      const retired = rows.filter((r) => byId[r.player_id])
        .map((r) => ({ ...byId[r.player_id], lastTeamId: r.team_id, retiredAge: r.data?.age ?? byId[r.player_id].age }))
        .sort((a, b) => (b.stars || 0) - (a.stars || 0) || a.name.localeCompare(b.name));
      if (live) setData({ at: bday.data?.created_at || null, auto: !!sched.data?.auto_ran_at, retired });
    })();
    return () => { live = false; };
  }, [season, version]);
  return data;
}

// dev only: made-up season lines, so the show can be seen offline
const demoRows = (retired) => retired.flatMap((p, i) => [6, 7, 8].slice(i % 3 ? 0 : 1).map((season) => { const k = season === 7 ? 1.15 : 0.9, v = (x) => Math.max(0, Math.round((x - i) * k)); return { id: p.id, season, pos: p.position, games: 12, s: { QB: { pyds: v(3100), ptd: v(28), int: 8, att: 400, cmp: 264, ryds: v(210) }, RB: { ryds: v(1040), car: 212, rtd: v(14), recyds: v(260), rec: 30, tgt: 36, brk: v(40) }, WR: { rec: v(88), recyds: v(1240), rectd: v(12), tgt: 130 }, TE: { rec: v(60), recyds: v(700), rectd: v(8), tgt: 80 }, OT: { sa: i % 4, pa: 9 + (i % 8) }, OG: { sa: i % 5, pa: 12 }, C: { sa: 1, pa: 8 } }[p.position] || { tkl: 70 + (i % 20), tfl: 6 + (i % 5), sacks: i % 9, dint: i % 4, pd: i % 12, pres: i % 40, ff: i % 3 } }; }));

// The five retiring players with the best careers by their stats, best first, each with career: { line, from, to } (null while
// loading). If the stats can't be read it's the five highest rated.
export function useTributes(retired, season) {
  const [top, setTop] = useState(null);
  useEffect(() => {
    let live = true;
    (async () => {
      let rows = [];
      if (DEMO) rows = demoRows(retired);
      else if (retired.length) rows = (await db.rpc('farewell_stats', { p_season: season })).data || [];
      if (live) setTop(topCareers(retired, rows.length ? careerGrades(rows, retired) : {}));
    })().catch(() => { if (live) setTop(topCareers(retired)); });
    return () => { live = false; };
  }, [season, retired.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return top;
}
