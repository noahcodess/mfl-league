// Dev only (?demokeys=1): a pretend key play server in this browser, so a broadcast tab and a coach's tab can play one out for real
// without the league's database. It follows the same rules as the real one (key_play_state and friends).
import { DEMO } from './demo.js';

export const KEY_DEMO = !!DEMO && new URLSearchParams(window.location.search).has('demokeys');
const SPOT = 'mfl-demo-keys', now = () => Date.now(), read = () => { try { return JSON.parse(localStorage.getItem(SPOT)) || { teams: {}, seen: {} }; } catch { return { teams: {}, seen: {} }; } };
const me = () => new URLSearchParams(window.location.search).get('team') || 'snm';

export async function demoRpc(fn, a) {
  const s = read(), save = () => localStorage.setItem(SPOT, JSON.stringify(s)), k = s.key, row = (id) => (s.teams[id] ||= { switch: 'auto', off: false, misses: 0 });
  if (fn === 'key_play_state') {
    s.game = a.p_game; s.beat = now(); s.since ??= now(); save();
    return { defense: true, pick: k && k.n === a.p_n ? k.pick : null, teams: Object.fromEntries(Object.keys(s.seen).map((id) => { const t = row(id), seen = s.seen[id]; return [id, { human: true, seen: new Date(seen).toISOString(), ...t, ask: t.switch === 'on' || (t.switch === 'auto' && !t.off && t.misses < 2 && seen >= s.since - 600000) }]; })) };
  }
  if (fn === 'key_play_open') s.key = { n: a.p_n, team: a.p_team, moment: a.p_moment, options: a.p_options, ends: now() + a.p_seconds * 1000, pick: null };
  if (fn === 'key_play_close') { if (k && !k.pick && k.moment.defense && k.ends <= now() + 1000) row(k.team).misses += 1; delete s.key; }
  if (fn === 'key_play_switch') Object.assign(row(a.p_team), { switch: a.p_mode, misses: 0 });
  if (fn === 'my_key_play') {
    s.seen[me()] = now(); save(); const t = row(me()); if (!(s.beat > now() - 45000)) return { live: false };
    return { live: true, game: s.game, off: t.off, misses: t.misses, key: k && k.team === me() && !k.pick && k.ends > now() ? { n: k.n, moment: k.moment, options: k.options, left: (k.ends - now()) / 1000 } : null };
  }
  if (fn === 'key_play_pick') { if (!k || k.n !== a.p_n || k.ends < now()) throw new Error('That key play is over'); k.pick = a.p_play; row(me()).misses = 0; }
  if (fn === 'key_play_opt') { Object.assign(row(me()), { off: a.p_off, misses: 0 }); if (a.p_off && k) k.pick = 'bot'; }
  save(); return { ok: true };
}
