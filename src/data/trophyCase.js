// Team history (the trophy case): each team's Craft Bowl titles, Commissioner's Cups, conference titles, playoff and Craft
// Bowl trips and all-time record (Sergio's totals through Season 7 plus every season since, live: it reloads after every
// saved game), what the latest official season added, coach records and the official seasons (both saved in History
// week). Also ends the season after the Craft Bowl.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { currentPhase, currentSeason, offseasonStep } from './teams.js';

const BASE = { snm: [1, 3, 2, 7, 3, 71, 19], void: [3, 4, 2, 7, 4, 67, 15], edc: [2, 2, 1, 5, 1, 53, 32], lsc: [1, 2, 1, 6, 2, 53, 31],
  crf: [0, 1, 0, 6, 1, 52, 31], ddc: [0, 1, 1, 4, 1, 47, 35], ocm: [0, 0, 0, 1, 0, 26, 31], ocn: [0, 0, 0, 1, 0, 17, 40], dst: [0, 0, 0, 0, 0, 2, 22],
  drf: [0, 0, 0, 0, 0, 8, 41], wrf: [0, 0, 0, 1, 0, 17, 59], wsl: [0, 0, 0, 2, 0, 34, 51], tga: [0, 1, 0, 3, 1, 37, 35], pln: [0, 0, 0, 1, 0, 23, 43],
  flf: [0, 0, 0, 5, 0, 34, 44], ntw: [0, 0, 0, 6, 1, 45, 36] };

// demo: Season 8 just ended (the Creepers beat the Vexes in the Craft Bowl, the Vexes had the best record)
function demoCase() {
  const gain = { snm: { titles: 1, conf: 1, bowls: 1, playoffs: 1, w: 14, l: 2 }, void: { cups: 1, conf: 1, bowls: 1, playoffs: 1, w: 13, l: 2 } };
  const teams = Object.entries(BASE).map(([t, [cups, conf, titles, playoffs, bowls, w, l]]) => {
    const n = gain[t] || { w: 6, l: 6 };
    return { t, cups: cups + (n.cups || 0), conf: conf + (n.conf || 0), titles: titles + (n.titles || 0), playoffs: playoffs + (n.playoffs || 0),
      bowls: bowls + (n.bowls || 0), w: w + n.w, l: l + n.l, new: { cups: 0, conf: 0, titles: 0, playoffs: 0, bowls: 0, ...n } };
  });
  const latest_teams = Object.keys(BASE).map((t, i) => ({ t, w: gain[t]?.w ?? 6, l: gain[t]?.l ?? 6, pf: 260 + ((i * 37) % 120), pa: 240 + ((i * 53) % 110) }));
  return { latest: 8, base_thru: 7, teams, latest_teams,
    coaches: [{ coach: 'Coach Frost', w: 14, l: 2, seasons: 1, titles: 1, cups: 0, playoffs: 1, teams: ['snm'] }, { coach: 'Coach Vex', w: 13, l: 2, seasons: 1, titles: 0, cups: 1, playoffs: 1, teams: ['void'] }],
    seasons: [{ season: 8, champion: 'snm', runner_up: 'void', score: '27-20', cup: 'void', conf: { Overworld: 'snm', Nether: 'void' }, playoffs: ['snm', 'void'] }] };
}

// Returns null while loading, then { latest, base_thru, teams: [...], coaches: [...], seasons: [...] } (or { error }).
export function useTrophyCase() {
  const [data, setData] = useState(null);
  useEffect(() => {
    let live = true;
    if (DEMO) { setData(demoCase()); return undefined; }
    const load = () => db.rpc('team_history').then(({ data: d, error }) => { if (live) setData(error ? { error: error.message } : d); });
    load();
    window.addEventListener('mfl-games-changed', load);
    return () => { live = false; window.removeEventListener('mfl-games-changed', load); };
  }, []);
  return data;
}

// The +1 marks: only what the season that just ended added, and only through History updates (step -1), Birthday & Farewell
// (0 and 1) and Re-signing (2). From free agency on they're gone. Returns that season's number, or null.
export function freshSeason(data) {
  const step = offseasonStep(), just = step === -1 ? currentSeason() : currentSeason() - 1;
  return currentPhase() === 'offseason' && step <= 2 && data?.latest === just ? just : null;
}

// After the Craft Bowl: the season becomes official and the offseason opens with History updates.
export async function endSeason() {
  if (DEMO) return { season: 8, champion: 'snm' };
  const { data, error } = await db.rpc('end_season');
  if (error) throw new Error(error.message.includes('not allowed') ? 'Only the commissioner can do this.' : error.message.replace(/^.*?ERROR:\s*/, ''));
  return data;
}
