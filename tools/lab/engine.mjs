// The engine check: plays a big batch of games between the real teams with the real engine and prints the numbers that say
// whether it plays like pro football. node tools/lab/engine.mjs [games] [json out]. Needs /tmp/lab/league.json (never commit it).
import { readFileSync } from 'node:fs';
const L = new URL('../../src/lib/', import.meta.url), at = (f) => import(new URL(f, L));
const { playGame } = await at('simGame.js'), { buildLineup } = await at('simLineup.js'), { buildKickTeams } = await at('simKickTeams.js');
export function league(file = '/tmp/lab/league.json') {
  const d = JSON.parse(readFileSync(file)), attrs = {}, inj = {}, by = {};
  for (const p of d.players) { attrs[p.id] = { ratings: p.r, style: p.style }; inj[p.id] = { durability: p.dur, recovery: p.rec }; if (p.teamId) (by[p.teamId] ||= []).push(p); }
  return Object.fromEntries(d.teams.map((t) => { const l = buildLineup(t, by[t.id], attrs, inj), c = d.coaches.find((x) => x.team_id === t.id) || {}; return [t.id, { ...l, name: t.name, kickTeams: buildKickTeams(l), coach: c }]; }));
}
const pct = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-'), n1 = (v) => v.toFixed(1), n2 = (v) => v.toFixed(2);
export function report(games) {
  const N = games.length, t = {}, add = (k, v = 1) => { t[k] = (t[k] || 0) + v; }, gains = [], depth = {};
  let plays = 0, margins = [];
  for (const g of games) {
    for (const r of Object.values(g.players)) for (const [k, v] of Object.entries(r)) add(k, v);
    margins.push(Math.abs(g.score.home - g.score.away)); add('pts', g.score.home + g.score.away); if (g.overtimes) add('ot'); add('strong', (g.score.home > g.score.away) === (g.str > 0) ? 1 : 0);
    for (const s of ['home', 'away']) { const T = g.teams[s]; add('third0', T.third[0]); add('third1', T.third[1]); }
    for (const p of g.plays) {
      if (!['run', 'pass', 'sack'].includes(p.kind) || p.noStats) continue; plays++;
      if (p.flagged) { add('flag'); continue; }
      if (p.kind === 'run' && !p.scramble) { gains.push(p.result.gain); add('rush'); add('rushy', p.result.gain); } if (p.scramble) add('scr');
      const th = p.events.find((e) => e.type === 'throw'), c = p.events.find((e) => e.type === 'catch'); if (th?.away) add('away');
      if (th && !th.away) { const b = th.air < 1 ? 'behind' : th.air < 10 ? '0-9' : th.air < 20 ? '10-19' : '20+', D = (depth[b] ||= { n: 0, c: 0, i: 0, y: 0 }); D.n++; if (c?.result === 'catch') { D.c++; D.y += p.result.gain; } if (c?.result === 'int') D.i++; }
      if (p.result.gain >= 20) add('big');
    }
  }
  gains.sort((a, b) => a - b); const T = 2 * N, q = (f) => gains[Math.floor(gains.length * f)];
  return { games: N, 'points/team': n1(t.pts / T), 'plays/team': n1(plays / T), 'comp%': pct(t.cmp, t.att), 'yds/att': n2(t.pyds / t.att), 'yds/comp': n1(t.pyds / t.cmp), 'YAC/comp': n1(t.yac / t.cmp), 'int%': pct(t.int, t.att), 'sack%': pct(t.sk, t.att + t.sk), 'passTD/team': n2(t.ptd / T), 'rushTD/team': n2((t.rtd || 0) / T),
    'att/team': n1(t.att / T), 'passyds/team': n1(t.pyds / T), 'rush/team': n1(t.rush / T), 'yds/rush': n2(t.rushy / t.rush), 'rush p10/50/90/98': [q(.1), q(.5), q(.9), q(.98)].join(' '), 'stuffed (<=0)': pct(gains.filter((g) => g <= 0).length, gains.length), 'rush 20+': pct(gains.filter((g) => g >= 20).length, gains.length),
    'drops%': pct(t.drops, t.att), 'pd/team': n1((t.pd || 0) / T), 'fum lost/team': n2((t.fuml || 0) / T), 'pressure%': pct(t.pres, t.att + t.sk), 'scr/team': n2((t.scr || 0) / T), 'away/team': n2((t.away || 0) / T), '3rd down': pct(t.third0, t.third1), 'big/team': n2(t.big / T), 'missed tkl/team': n1((t.miss || 0) / T), 'OT': pct(t.ot || 0, N), 'margin avg': n1(margins.reduce((a, b) => a + b, 0) / N), 'one score': pct(margins.filter((m) => m <= 8).length, N), 'better team wins': pct(t.strong, N),
    depth: Object.fromEntries(['behind', '0-9', '10-19', '20+'].map((k) => [k, depth[k] ? `share ${pct(depth[k].n, t.att)} comp ${pct(depth[k].c, depth[k].n)} int ${pct(depth[k].i, depth[k].n)} y/a ${n1(depth[k].y / depth[k].n)}` : '-'])) };
}
export function batch(L16, n, seed0 = 1, opts = {}) {
  const ids = Object.keys(L16).sort(), out = [], s = (l) => l.strength.off + l.strength.def;
  for (let i = 0; i < n; i++) { const h = ids[i % 16], a = ids[(i + 1 + Math.floor(i / 16) % 15) % 16]; const g = playGame(L16[h], L16[a], seed0 + i * 7919, opts); g.str = s(L16[h]) - s(L16[a]); out.push(g); }
  return out;
}
if (process.argv[1].endsWith('engine.mjs')) { const t0 = Date.now(), G = batch(league(), Number(process.argv[2]) || 240); console.log(report(G)); console.log('ms per game', ((Date.now() - t0) / G.length).toFixed(1)); }
