// The Hall of Fame: everyone inducted, best first within each class. Inductions are 'hall_of_fame' entries in the league log (hof_induct,
// migration 150), each with his whole résumé: { founder, score, seasons, games, from, to, stats, best, top3, before, awards, rings, teams, number, age, peak }.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { toPlayer } from './loadLeague.js';
import { getAllPlayers } from './players.js';

// dev only: a made-up Hall, so the pages can be seen offline
function demo() {
  const line = { QB: { pyds: 14210, ptd: 118, int: 31, att: 1890, cmp: 1266, ryds: 940 }, RB: { ryds: 5120, car: 1010, rtd: 52, recyds: 1100, rec: 130, brk: 190 }, WR: { rec: 402, recyds: 5880, rectd: 49, tgt: 590 }, TE: { rec: 240, recyds: 2900, rectd: 26, tgt: 330 }, OT: { sa: 7, pa: 61 }, OG: { sa: 6, pa: 58 }, C: { sa: 4, pa: 44 }, K: { fgm: 96, fga: 108, fglong: 66, xpm: 140 } }, def = { tkl: 412, tfl: 38, sacks: 33, dint: 11, pd: 41, pres: 120, ff: 9 };
  const best = getAllPlayers().filter((p) => p.teamId).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name)), codes = ['snm', 'crf', 'void', 'edc', 'lsc'];
  const one = (p, i, season, more) => ({ ...p, status: 'retired', teamId: null, class: season, hall: { score: 9 - i, number: p.number, age: 27, peak: 5, teams: i % 3 ? [codes[i % 5], p.teamId].filter((t, k, l) => l.indexOf(t) === k) : [p.teamId], awards: [], rings: [], ...more } });
  const later = best.slice(10, 14).map((p, i) => one(p, i, 13, { seasons: 5 - i, games: 58 - i * 12, from: 8 + i, to: 12, stats: line[p.position] || def, top3: 4 - i, before: i === 3 ? 4 : 0, best: { season: 11, place: i + 1 }, awards: i < 2 ? [{ season: 10, award: 'mvp' }, { season: 11, award: p.position === 'QB' ? 'opoy' : 'dpoy' }].slice(i) : [], rings: i ? [] : [{ season: 9, team: p.teamId }, { season: 11, team: p.teamId }] }));
  return [...later, ...best.slice(0, 10).map((p, i) => one(p, i, 8, { founder: true, seasons: 0, before: 5 }))];
}

async function load() {
  if (DEMO) return /demohall=0/.test(window.location.search) ? [] : demo();
  const { data, error } = await db.from('league_events').select('season, player_id, data').eq('kind', 'hall_of_fame').order('season', { ascending: false }).order('id');
  if (error) throw error;
  const ids = data.map((r) => r.player_id).filter(Boolean); if (!ids.length) return [];
  const { data: rows, error: bad } = await db.from('players').select('*').in('id', ids); if (bad) throw bad;
  const by = Object.fromEntries(rows.map((p) => [p.id, toPlayer(p)]));
  return data.filter((r) => by[r.player_id]).map((r) => ({ ...by[r.player_id], class: r.season, hall: { awards: [], rings: [], teams: [], ...r.data } }));
}

// Returns null while loading, then the players (newest class first), or { error }. season: just that class.
export function useHall(season) {
  const [hall, setHall] = useState(null);
  useEffect(() => {
    let live = true;
    load().then((v) => (season ? v.filter((p) => p.class === season) : v)).catch((e) => ({ error: e.message })).then((v) => { if (live) setHall(v); });
    return () => { live = false; };
  }, [season]);
  return hall;
}
export const useHallClass = (season) => { const h = useHall(season); return Array.isArray(h) ? h : h ? [] : null; };   // for the birthday: an error is just an empty class

// The class this retired player went in with, or null.
export function useHallYear(player) {
  const [year, setYear] = useState(null), id = player.status === 'retired' ? player.id : null;
  useEffect(() => {
    let live = true; setYear(null);
    if (!id) return undefined;
    (DEMO ? load().then((v) => v.find((p) => p.id === id)?.class) : db.from('league_events').select('season').eq('kind', 'hall_of_fame').eq('player_id', id).limit(1).maybeSingle().then((r) => r.data?.season))
      .then((v) => { if (live) setYear(v || null); });
    return () => { live = false; };
  }, [id]);
  return year;
}
