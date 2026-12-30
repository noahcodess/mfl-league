// The commissioner's calendar (real dates for offseason events) and the draft/room numbers he can tune.
import { useEffect, useState } from 'react';
import { db } from './supabase.js';
import { DEMO } from './demo.js';

const clean = (msg = '') => (msg.includes('not allowed') ? 'Only the commissioner can do this.' : msg.replace(/^.*?ERROR:\s*/, '') || 'Could not reach the league server.');

// Every event the commissioner can put a date on, in calendar order.
export const SCHEDULE_EVENTS = [
  ['birthday', 'Birthday & Farewell'], ['resign', 'Re-signing opens'], ['resign_close', 'Re-signing closes'], ['fa_open', 'Trades & free agency open'],
  ['fa_round_1', 'Free agency round 1'], ['fa_round_2', 'Free agency round 2'], ['fa_round_3', 'Free agency round 3'],
  ['draft', 'Draft night'], ['camp', 'Training camp'], ['season_start', 'Season kickoff'], ['trade_deadline', 'Trade deadline (after Week 8)'], ['craft_bowl', 'Craft Bowl'],
];

// Test-only calendar (&sched=open puts draft night 8 minutes out, so the room is open).
const demoRows = () => {
  const open = new URLSearchParams(window.location.search).get('sched') === 'open';
  return [{ kind: 'fa_round_2', label: 'Free agency round 2', at: new Date(Date.now() + 3 * 3600e3).toISOString() },
    { kind: 'draft', label: 'Draft night', at: new Date(Date.now() + (open ? 8 * 60e3 : 2 * 86400e3 + 5 * 3600e3)).toISOString() }];
};

// Returns the season's dated events (soonest first), or null while loading.
export function useSchedule(season, version = 0) {
  const [rows, setRows] = useState(null);
  useEffect(() => {
    let live = true;
    if (DEMO) { setRows(demoRows()); return undefined; }
    db.from('league_schedule').select('kind, label, starts_at, auto, auto_ran_at, auto_error').eq('season', season).order('starts_at')
      .then(({ data }) => { if (live) setRows((data || []).map((r) => ({ kind: r.kind, label: r.label, at: r.starts_at, auto: r.auto, ranAt: r.auto_ran_at, autoError: r.auto_error }))); });
    return () => { live = false; };
  }, [season, version]);
  return rows;
}

// Dates must stay in calendar order, and next season's dates must come after this season ends (the server checks).
export async function setScheduleItem(season, kind, label, atIso) {
  if (DEMO) return {};
  const { data, error } = await db.rpc('set_schedule_for', { p_season: season, p_kind: kind, p_label: label, p_at: atIso });
  if (error) throw new Error(clean(error.message));
  return data;
}

// Which dates can run themselves when the countdown hits 0 (never Birthday & Farewell, the draft or games: the commissioner starts those).
export const AUTO_KINDS = ['resign', 'fa_open', 'fa_round_1', 'fa_round_2', 'fa_round_3', 'camp'];

// Commissioner: turn auto-run on or off for one date.
export async function setScheduleAuto(season, kind, auto) {
  if (DEMO) return;
  const { error } = await db.rpc('set_schedule_auto', { p_season: season, p_kind: kind, p_auto: auto });
  if (error) throw new Error(clean(error.message));
}

// League numbers (draft clocks, how early rooms open). Returns key -> number.
export function useLeagueNumbers(keys, version = 0) {
  const [map, setMap] = useState(null);
  const id = keys.join(',');
  useEffect(() => {
    let live = true;
    if (DEMO) { setMap({ draft_room_opens_minutes: 15, game_room_opens_minutes: 5, draft_pick_seconds_top5: 240, draft_pick_seconds_r1: 180, draft_pick_seconds: 120, draft_pick_seconds_r3: 90, draft_auto_reveal: 1, draft_auto_accept: 0, draft_auto_timeout: 0, draft_pause_rounds: 1, draft_bot_min_seconds: 6, draft_bot_max_seconds: 25 }); return undefined; }
    db.from('league_settings').select('key, value').in('key', keys)
      .then(({ data }) => { if (live) setMap(Object.fromEntries((data || []).map((r) => [r.key, Number(r.value)]))); });
    return () => { live = false; };
  }, [id, version]);
  return map;
}

export async function setLeagueNumber(key, value) {
  if (DEMO) return {};
  const { data, error } = await db.rpc('set_league_number', { p_key: key, p_value: value });
  if (error) throw new Error(clean(error.message));
  return data;
}

// Several league rules at once (LeagueRules): all of them save or none do. The league reloads after, so every screen and the Rulebook follow.
export async function setLeagueRules(rules) {
  if (DEMO) return rules;
  const { data, error } = await db.rpc('set_league_rules', { p_rules: rules });
  if (error) throw new Error(clean(error.message));
  window.dispatchEvent(new Event('mfl-week-changed'));
  return data;
}

// "2d 5h", "3h 12m", "14:05" (under an hour), "now".
export function untilText(ms) {
  if (ms <= 0) return 'now';
  const s = Math.floor(ms / 1000), d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d) return `${d}d ${h}h`;
  if (h) return `${h}h ${m}m`;
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

export const whenText = (iso) => new Date(iso).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

// An ISO time as a date-and-time box wants it (local time).
export const toInput = (iso) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
