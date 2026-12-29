// The league's news as one timeline, newest first: trades, signings, injuries, the draft, retirements and the league's big moments. Everything comes from what
// the site already logs. Each story: { id, type, at, season, player, team, from, head, text, big (worth the front page) }.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';
import { getAllPlayers } from './players.js';
import { getTeam } from './teams.js';

export const NEWS_TYPES = [['trade', '🔁', 'Trades'], ['signing', '✍️', 'Signings'], ['injury', '🩹', 'Injuries'], ['draft', '🎓', 'Draft'], ['farewell', '👋', 'Retirements'], ['league', '📣', 'League']];
// log entry -> [type, headline]. Anything not here (morale checks, tests, edits) isn't news.
const LOG = { signed: ['signing', 'Signed'], resigned: ['signing', 'Staying put'], fa_holdout: ['signing', 'Holding out for more'], drafted: ['draft', 'Drafted'], retired: ['farewell', 'Retired'], hall_of_fame: ['farewell', 'Hall of Famer'],
  trade_request: ['trade', 'Wants out'], season_start: ['league', 'Kickoff'], schedule_out: ['league', 'The schedule is out'], fa_open: ['league', 'Free agency is open'], fa_closed: ['league', 'Free agency is over'], resign_open: ['league', 'Re-signing is open'],
  draft_start: ['league', 'Draft night'], draft_done: ['league', 'The draft is over'], birthday: ['league', 'Birthday & Farewell'], award: ['league', 'Award winner'], rivalry: ['league', 'A new rivalry'], record: ['league', 'New record'], number_given: ['league', 'Number swap'] };

const story = (by) => ({
  log: (e) => {
    const [type, head] = LOG[e.kind], player = by[e.player_id] || null, pick = +(/^Pick (\d+)/.exec(e.summary || '')?.[1] || 99), stars = player?.stars || 0;
    return { id: `l${e.id}`, type, head: e.kind === 'drafted' ? `Pick ${pick}` : head, at: e.created_at, season: e.season, player, team: e.team_id, text: e.summary, big: type === 'league' || e.kind === 'hall_of_fame' || e.kind === 'trade_request' || pick <= 3 || (type === 'signing' && stars >= 4) || (e.kind === 'retired' && stars >= 4.5) };
  },
  move: (m) => ({ id: `m${m.id}`, type: 'trade', head: 'Trade', at: m.happened_at, season: m.season, player: by[m.player_id], team: m.to_team, from: m.from_team, text: `${by[m.player_id].position} ${by[m.player_id].name} goes to the ${getTeam(m.to_team)?.name}. ${m.note || ''}`.trim(), big: true }),
  hurt: (r) => ({ id: `i${r.id}`, type: 'injury', head: 'Injured', at: r.created_at, season: r.season, player: by[r.player_id], team: r.team_id || by[r.player_id].teamId, text: `${by[r.player_id].position} ${by[r.player_id].name} (${(r.label || 'injury').toLowerCase()}) ${r.weeks >= 99 ? 'is out for the season' : `is out ${r.weeks} week${r.weeks === 1 ? '' : 's'}`}.`, big: r.weeks >= 3 || by[r.player_id].stars >= 4 }),
});

function demo() {
  const ps = getAllPlayers().filter((p) => p.teamId).sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name)), by = Object.fromEntries(ps.map((p) => [p.id, p])), S = story(by), at = (d) => new Date(Date.now() - d * 864e5).toISOString();
  const log = (id, kind, p, d, summary) => S.log({ id, kind, season: 8, created_at: at(d), player_id: p?.id, team_id: p?.teamId, summary });
  return [S.hurt({ id: 1, player_id: ps[3].id, label: 'Hamstring', weeks: 2, season: 8, created_at: at(0.2) }), S.move({ id: 1, player_id: ps[12].id, from_team: 'wrf', to_team: ps[12].teamId, season: 8, happened_at: at(1), note: 'Traded for a Season 9 2nd-round pick' }), log(2, 'trade_request', ps[60], 1.4, `${ps[60].position} ${ps[60].name} asked the ${getTeam(ps[60].teamId).name} for a trade`),
    ...[20, 33, 47, 58, 90, 120].map((k, i) => log(10 + i, 'signed', ps[k], 2 + i * 0.4, `${ps[k].name} signed with ${getTeam(ps[k].teamId).name}: 2 yr, $120K a year`)), log(30, 'season_start', null, 5, 'Season 8 regular season begins'), log(31, 'drafted', ps[70], 9, `Pick 1 (Round 1): ${getTeam(ps[70].teamId).name} took ${ps[70].name}`), log(40, 'retired', ps[80], 20, `${ps[80].name} retired at age 27`)];
}

async function load() {
  if (DEMO) return demo();
  const [log, moves, hurt] = await Promise.all([
    db.from('league_events').select('id, kind, season, created_at, player_id, team_id, summary').in('kind', Object.keys(LOG)).order('id', { ascending: false }).limit(600),
    db.from('player_moves').select('id, player_id, from_team, to_team, season, happened_at, note').eq('kind', 'trade').order('happened_at', { ascending: false }).limit(60),
    db.from('player_injuries').select('id, player_id, team_id, label, weeks, season, created_at, games!inner(status)').eq('games.status', 'final').gt('weeks', 0).order('id', { ascending: false }).limit(60),
  ]);
  const by = Object.fromEntries(getAllPlayers().map((p) => [p.id, p])), S = story(by);
  return [...(log.data || []).map(S.log), ...(moves.data || []).filter((m) => by[m.player_id]).map(S.move), ...(hurt.data || []).filter((r) => by[r.player_id]).map(S.hurt)].sort((a, b) => Date.parse(b.at) - Date.parse(a.at));
}

// null while loading.
export function useTimeline() {
  const [list, setList] = useState(null);
  useEffect(() => {
    let live = true; const go = () => load().then((x) => { if (live) setList(x); }).catch(() => { if (live) setList((was) => was || []); });
    go(); window.addEventListener('mfl-games-changed', go); return () => { live = false; window.removeEventListener('mfl-games-changed', go); };
  }, []);
  return list;
}
