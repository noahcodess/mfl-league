// Coaches: every team's coach (name, look, 5 ratings, potential, scheme), the coach's own outfit and scheme, the commissioner's
// full coach editor, and number change requests.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

const clean = (msg = '') => (msg.includes('not allowed') ? 'Only the commissioner can do this.' : msg.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.');

// The 5 coach ratings that make up his stars, and what each one does. Every effect is small: the players decide games.
export const COACH_RATINGS = [
  ['offense', 'Offense', 'His offense plays a little sharper on game day.'],
  ['defense', 'Defense', 'His defense plays a little sharper on game day.'],
  ['game_day', 'Game day', 'He figures out the other team faster, and makes better 4th down and clock decisions.'],
  ['development', 'Development', 'His veterans are a little less likely to get worse.'],
  ['recruiting', 'Recruiting', 'Players sign and stay with him for a little less.'],
];

// Stars from the 5 ratings, on the same scale as players (matches the database's coach_star).
export function coachStars(r = {}) {
  const avg = COACH_RATINGS.reduce((s, [k]) => s + (Number(r?.[k]) || 50), 0) / COACH_RATINGS.length;
  return Math.max(0.5, Math.min(5, Math.round(((avg - 28) / 13) * 2) / 2));
}
// What the team really gets: an assistant covers half the gap wherever he's better than the head coach (matches coach_rating).
export const withAssistant = (own = {}, helper) => (helper ? Object.fromEntries(COACH_RATINGS.map(([k]) => { const v = Number(own[k]) || 62; return [k, v + Math.max(0, (Number(helper[k]) || v) - v) / 2]; })) : own);

const DEMO_COACH = (teamId) => ({ team_id: teamId, coach_id: teamId === 'snm' ? 'p-snm' : `c-${teamId}`, name: teamId === 'snm' ? 'Noah' : 'Andre Irby', potential: teamId === 'snm' ? 5 : 3,
  ratings: teamId === 'snm' ? { offense: 78, defense: 63, game_day: 72, development: 66, recruiting: 75 } : { offense: 61, defense: 74, game_day: 66, development: 70, recruiting: 58 },
  stints: [{ t: 'ocn', from: 5, to: 6 }, { t: teamId, from: 7, to: null }],
  looks: teamId === 'snm' ? { skin: '#f3cfb3', hair: '#d9b871', style: 'messy', head: 'oval', eyes: '#4f7fa8', mouth: 'smirk', beard: 'none', glasses: 'sun', shirt: 'hoodie', shirtColor: '#2f6fd6', pants: 'sweats', pantsColor: '#1b1b1f' } : {} });

// Every coach, as teamId -> coach, with his assistant on him if he has one. Refreshes when `version` changes, or when somebody's hired or let go here.
export function useCoaches(version = 0) {
  const [map, setMap] = useState(null), [n, setN] = useState(0);
  useEffect(() => { const again = () => setN((v) => v + 1); window.addEventListener('mfl-coaches-changed', again); return () => window.removeEventListener('mfl-coaches-changed', again); }, []);
  useEffect(() => {
    let live = true;
    if (DEMO) { setMap(Object.fromEntries(['snm', 'crf', 'lsc', 'dst', 'ocn', 'ntw', 'wsl'].map((t) => [t, DEMO_COACH(t)]))); return undefined; }
    Promise.all([db.from('coaches').select('*'), db.from('coach_assistants').select('*')]).then(([{ data }, { data: help }]) => {
      const by = Object.fromEntries((help || []).map((a) => [a.team_id, a])); if (live) setMap(Object.fromEntries((data || []).map((c) => [c.team_id, { ...c, assistant: by[c.team_id] || null }])));
    });
    return () => { live = false; };
  }, [version, n]);
  return map;
}

// Every team's coach name, as teamId -> name (for Coach of the Year).
export async function coachNames() {
  if (DEMO) return Object.fromEntries(['snm', 'crf', 'lsc', 'dst', 'ocn', 'ntw', 'wsl'].map((t) => [t, DEMO_COACH(t).name]));
  const { data } = await db.from('coaches').select('team_id, name');
  return Object.fromEntries((data || []).map((c) => [c.team_id, c.name]));
}

export async function saveMyCoach(outfit) {
  if (DEMO) return {};
  const { data, error } = await db.rpc('set_my_coach', { p_name: null, p_outfit: outfit });
  if (error) throw new Error(clean(error.message));
  return data;
}

async function call(fn, args) {
  if (DEMO) return {};
  const { data, error } = await db.rpc(fn, args);
  if (error) throw new Error(clean(error.message));
  return data;
}
export const saveMyScheme = (offense, defense, auto) => call('set_my_scheme', { p_offense: offense, p_defense: defense, p_auto: auto });
// Commissioner: anything about any coach.
export const saveCoach = (teamId, name, looks, ratings, potential) => call('set_coach', { p_team: teamId, p_name: name, p_looks: looks, p_ratings: ratings, p_potential: potential });
export const requestNumber = (playerId, number) => call('request_number_change', { p_player: playerId, p_number: number });
export const decideNumber = (requestId, approve) => call('decide_number_change', { p_request: requestId, p_approve: approve });
// A player's number change still waiting on the commissioner (the requested number), or null.
export function usePendingNumber(playerId, version = 0) {
  const [n, setN] = useState(null);
  useEffect(() => {
    let live = true;
    if (DEMO || !playerId) return undefined;
    db.from('number_requests').select('to_number').eq('player_id', playerId).eq('status', 'pending').maybeSingle()
      .then(({ data }) => { if (live) setN(data?.to_number ?? null); });
    return () => { live = false; };
  }, [playerId, version]);
  return n;
}
