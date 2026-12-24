// Test-only market for screenshots (?demo=coach&step=3&round=0..3): made-up bids on the best free agents. Never used on the real site.
import { store } from './store.js';
import { bidFeel } from '../lib/bidFeel.js';

const TEAMS = ['crf', 'void', 'pln', 'ocn', 'dst', 'wrf', 'edc', 'tga', 'lsc', 'ntw'];
export function demoMarket() {
  const round = Number(store.league.meta.faRound ?? 0), me = new URLSearchParams(window.location.search).get('demo') === 'coach' ? 'snm' : null;
  const all = store.league.players.filter((p) => p.status === 'free_agent').sort((a, b) => b.stars - a.stars || a.id.localeCompare(b.id)), ask = (p) => Math.round((p.stars ** 2 * 9000) / 5000) * 5000 + 10000, bids = {}, signed = [];
  all.forEach((p, i) => {
    if (i < round * 9) { signed.push({ id: p.id, team: i === 2 ? 'snm' : TEAMS[(i * 3) % 10], years: 1 + (i % 3), per_year: Math.round((ask(p) * 1.12) / 5000) * 5000, round: 1 + Math.floor(i / 9), pending: i === 2 }); return; }
    const k = i - round * 9, n = k < 14 && round < 3 ? [6, 5, 4, 5, 3, 3, 2, 4, 2, 1, 2, 1, 1, 1][k] : 0; if (!n) return;
    const list = Array.from({ length: n }, (_, j) => { const s = 1.24 - j * 0.07 - (i % 3) * 0.03; return { team: TEAMS[(i * 3 + j) % 10], years: 1 + ((i + j) % 3), per_year: Math.round((ask(p) * (s + (j % 2) * 0.1)) / 5000) * 5000, interest: Math.round(bidFeel(s)), mine: false }; });
    if (me && [0, 3, 6].includes(k)) list.push({ team: me, years: 2, per_year: Math.round((ask(p) * [1.12, 1.3, 0.92][k / 3]) / 5000) * 5000, interest: Math.round(bidFeel([1.12, 1.3, 0.92][k / 3])), mine: true });
    bids[p.id] = list.sort((a, b) => b.interest - a.interest);
  });
  const late = new URLSearchParams(window.location.search).has('late') ? { last_call: true, fresh: 1, ends_at: new Date(Date.now() - 120000).toISOString(), overtime: { [Object.keys(bids)[0]]: new Date(Date.now() + 492000).toISOString() } } : {};   // &late=1: the round is in overtime
  return { ...late, round, rounds: 3, drop: [0, 9, 18, 18][round], offers_max: me ? [3, 10, 14, 0][round] : null, cap_room: 1480000, asks: Object.fromEntries(all.map((p) => [p.id, ask(p)])), bids, waiting: round ? Object.keys(bids).slice(0, 2) : [], signed: signed.reverse() };
}
